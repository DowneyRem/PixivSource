import { renderMarkdown } from './renderMarkdown'

// ── 类型定义 ──
export type Platform = 'github' | 'gitee';

interface PlatformConfig {
    apiBase: string;
    webBase: string;
    cacheTTL: number;

    // 仓库路径解析
    normalizeRepoPath: (url: string) => string | null;

    // 转换单个 release（各平台字段差异在这里处理）
    transformRelease: (item: any, repoWebUrl: string) => any;

    // 是否需要反转数组（gitee 历史数据是倒序）
    shouldReverse?: boolean;
}

export interface RepoMeta {
    platform: Platform;
    repoPath: string;
    apiUrl: string;
    webUrl: string;
}

const RELEASE_PER_PAGE = 100
const MAX_RELEASE_PAGES = 5
const REQUEST_TIMEOUT_MS = 8000
const TOTAL_FETCH_TIMEOUT_MS = 15000

/**
 * 解析仓库路径（owner/repo），保留大小写并移除 .git 后缀。
 * 同时支持网页地址与 API 地址。
 */
const parseRepoPath = (urlField: string, platform: Platform): string | null => {
    const raw = urlField?.trim()
    if (!raw) return null

    const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`

    try {
        const parsed = new URL(withProtocol)
        const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
        const segments = parsed.pathname.split('/').filter(Boolean).map((segment) => {
            try {
                return decodeURIComponent(segment)
            } catch {
                return segment
            }
        })

        let owner: string | undefined
        let repo: string | undefined

        if (platform === 'github') {
            if (host === 'api.github.com') {
                if (segments[0] !== 'repos') return null
                owner = segments[1]
                repo = segments[2]
            } else if (host === 'github.com') {
                owner = segments[0]
                repo = segments[1]
            } else {
                return null
            }
        } else {
            if (host !== 'gitee.com') return null
            if (segments[0] === 'api' && segments[1] === 'v5' && segments[2] === 'repos') {
                owner = segments[3]
                repo = segments[4]
            } else {
                owner = segments[0]
                repo = segments[1]
            }
        }

        if (!owner || !repo) return null
        repo = repo.replace(/\.git$/i, '')
        if (!repo) return null

        return `${owner}/${repo}`
    } catch {
        return null
    }
}

/**
 * 仅过滤源码归档类资源，避免误隐藏真实的 zip / tar.gz 安装包。
 */
const isSourceArchiveAsset = (name: unknown) => {
    const lower = String(name || '').trim().toLowerCase()
    return /^source\s*code(?:\s*\([^)]*\))?$/.test(lower) || /^source\.(?:zip|tar\.gz)$/.test(lower)
}

// ── 平台配置表 ──
const PLATFORM_CONFIGS: Record<Platform, PlatformConfig> = {
    github: {
        apiBase: 'https://api.github.com/repos/',
        webBase: 'https://github.com/',
        cacheTTL: 60 * 60 * 1000,

        normalizeRepoPath: (url) => parseRepoPath(url, 'github'),

        transformRelease: (item, repoWebUrl) => ({
            tag_name: item.tag_name,
            prerelease: item.prerelease,
            published_at: item.published_at,
            body: renderMarkdown(item.body || ''),
            html_url: item.html_url,
            assets: (item.assets || [])
                .filter((a: any) => !isSourceArchiveAsset(a.name))
                .map((a: any) => ({
                    id: a.id,
                    name: a.name,
                    browser_download_url: a.browser_download_url,
                    size: a.size,
                })),
        }),
    },

    gitee: {
        apiBase: 'https://gitee.com/api/v5/repos/',
        webBase: 'https://gitee.com/',
        cacheTTL: 30 * 60 * 1000,
        shouldReverse: true,

        normalizeRepoPath: (url) => parseRepoPath(url, 'gitee'),

        transformRelease: (item, repoWebUrl) => {
            const rawAssets = item.assets || [];
            const filteredAssets = rawAssets.filter((asset: any) => !isSourceArchiveAsset(asset.name));

            const isPrerelease = item.prerelease ||
                ['beta', 'alpha', 'pre'].some(k => String(item.tag_name).toLowerCase().includes(k));

            const tagName = String(item.tag_name).toLowerCase() === 'beta' && item.name
                ? item.name.replace(/^legado_app_/, '')
                : item.tag_name;

            const latestAssetDate = rawAssets.length
                ? rawAssets.reduce((latest: string, a: any) => a.updated_at > latest ? a.updated_at : latest, rawAssets[0].updated_at)
                : null;

            return {
                tag_name: tagName,
                prerelease: isPrerelease,
                published_at: latestAssetDate || item.created_at,
                body: renderMarkdown(item.body || ''),
                html_url: `${repoWebUrl}/releases/tag/${encodeURIComponent(tagName)}`,
                assets: filteredAssets.map((asset: any) => ({
                    id: asset.browser_download_url,
                    name: asset.name,
                    browser_download_url: asset.browser_download_url,
                    size: null,
                })),
            };
        },
    },
};

// ── 缓存工具 ──
// v2：缓存内容改为 markdown-it + DOMPurify 清洗后的安全 HTML，避免读取旧缓存
const CACHE_PREFIX = 'release-cache:v2:';

const hasStorage = () => typeof localStorage !== 'undefined';

const readEntry = (key: string): { time: number; ttl: number; data: any } | null => {
    if (!hasStorage()) return null;
    try {
        const raw = localStorage.getItem(CACHE_PREFIX + key);
        if (!raw) return null;
        const entry = JSON.parse(raw);
        if (!entry || !Array.isArray(entry.data)) return null;
        return entry;
    } catch {
        return null;
    }
};

export const readCache = (key: string) => {
    const entry = readEntry(key);
    if (!entry) return null;
    return Date.now() - entry.time < entry.ttl ? entry.data : null;
};

export const readStaleCache = (key: string) => {
    const entry = readEntry(key);
    return entry ? entry.data : null;
};

export const writeCache = (key: string, data: any, ttl: number) => {
    if (!hasStorage()) return;
    try {
        localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ time: Date.now(), ttl, data }));
    } catch {
        // localStorage 满了或被禁用时静默忽略，不影响正常展示
    }
};

// ── Release 请求 ──
const encodeRepoPath = (repoPath: string) =>
    repoPath.split('/').map((part) => encodeURIComponent(part)).join('/')

const buildReleaseCandidateUrls = (
    platform: Platform,
    repoPath: string,
    page: number,
    perPage: number
): string[] => {
    const encodedRepoPath = encodeRepoPath(repoPath)
    const query = `per_page=${perPage}&page=${page}`

    if (platform === 'gitee') {
        return [
            `https://gitee.com/api/v5/repos/${encodedRepoPath}/releases?${query}`,
        ]
    }

    return [
        `https://githubdl.furry.pub/https://api.github.com/repos/${encodedRepoPath}/releases?${query}`,
        `https://legado-repo.tnt-wwxs-tz.workers.dev/?platform=github&repo=${encodeURIComponent(repoPath)}&per_page=${perPage}&page=${page}`,
        `https://api.github.com/repos/${encodedRepoPath}/releases?${query}`,
    ]
}

const fetchReleasePage = async (
    platform: Platform,
    repoPath: string,
    page: number
): Promise<any[]> => {
    const attempts = buildReleaseCandidateUrls(platform, repoPath, page, RELEASE_PER_PAGE)
    const deadline = Date.now() + TOTAL_FETCH_TIMEOUT_MS
    let lastError: unknown = null

    for (const url of attempts) {
        const remaining = deadline - Date.now()
        if (remaining <= 0) break

        try {
            const res = await fetch(url, {
                headers: {
                    'User-Agent': 'Legado-Download-Page',
                    'Accept': 'application/json'
                },
                cache: 'no-store',
                signal: AbortSignal.timeout(Math.min(REQUEST_TIMEOUT_MS, remaining))
            })

            if (!res.ok) {
                lastError = new Error(`HTTP ${res.status}`)
                console.warn(`[失败 ${platform}]`, url.substring(0, 60), `HTTP ${res.status}`)
                continue
            }

            const data = await res.json()
            if (Array.isArray(data)) return data

            lastError = new Error('响应不是数组')
            console.warn(`[失败 ${platform}]`, url.substring(0, 60), '响应不是数组')
        } catch (e) {
            lastError = e
            console.warn(`[失败 ${platform}]`, url.substring(0, 60), (e as Error)?.message)
        }
    }

    const reason = lastError instanceof Error ? `: ${lastError.message}` : ''
    throw new Error(`所有通道均失败: ${platform}/${repoPath} (page=${page})${reason}`)
}

export const fetchAllReleases = async (repoUrlOrApiUrl: string): Promise<any[]> => {
    if (!repoUrlOrApiUrl) throw new Error('仓库路径解析失败')

    const meta = resolveRepoMeta(repoUrlOrApiUrl)
    if (!meta) throw new Error('仓库路径解析失败')

    const config = PLATFORM_CONFIGS[meta.platform]
    const releases: any[] = []

    for (let page = 1; page <= MAX_RELEASE_PAGES; page++) {
        let pageData: any[]

        try {
            pageData = await fetchReleasePage(meta.platform, meta.repoPath, page)
        } catch (error) {
            if (page === 1) throw error
            console.warn(`[分页失败 ${meta.platform}]`, `page=${page}`, (error as Error)?.message)
            break
        }

        releases.push(...pageData)
        if (pageData.length < RELEASE_PER_PAGE) break
    }

    return config.shouldReverse ? releases.reverse() : releases
}

// ── 目标 Release 选择 ──
export const getTargetRelease = (releases: any[], item: { prerelease?: boolean }) => {
    if (!releases?.length) return null;
    return item.prerelease ? releases[0] : releases.find(r => !r.prerelease) || releases[0];
};

export const resolveRepoMeta = (urlField?: string | null): RepoMeta | null => {
    if (!urlField) return null

    for (const platform of Object.keys(PLATFORM_CONFIGS) as Platform[]) {
        const config = PLATFORM_CONFIGS[platform]
        const repoPath = config.normalizeRepoPath(urlField)
        if (repoPath) {
            return {
                platform,
                repoPath,
                apiUrl: `${config.apiBase}${repoPath}/releases`,
                webUrl: `${config.webBase}${repoPath}`,
            }
        }
    }
    return null
};

// ==================== 兼容旧代码导出 ====================

// 保留 CACHE_TTL 导出，供 DownloadCard.vue 等旧代码使用
export const CACHE_TTL = {
    github: PLATFORM_CONFIGS.github.cacheTTL,
    gitee: PLATFORM_CONFIGS.gitee.cacheTTL,
} as const;

// 兼容 transformReleases（很多地方可能还在使用）
export const transformReleases = (rawData: any, platform: Platform, repoWebUrl?: string) => {
    const config = PLATFORM_CONFIGS[platform];
    if (!config) {
        console.warn(`[transformReleases] Unsupported platform: ${platform}`);
        return [];
    }
    return (Array.isArray(rawData) ? rawData : []).map((item: any) => config.transformRelease(item, repoWebUrl || ''));
};