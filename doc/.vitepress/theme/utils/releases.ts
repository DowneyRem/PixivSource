import {
    GITHUB_API_BASE,
    GITHUB_CACHE_TTL,
    GITHUB_WEB_BASE,
    parseGithubRepoPath,
    transformGithubRelease,
} from './githubRelease.ts'
import {
    GITEE_API_BASE,
    GITEE_CACHE_TTL,
    GITEE_WEB_BASE,
    parseGiteeRepoPath,
    transformGiteeRelease,
} from './giteeRelease.ts'
import { RELEASE_PER_PAGE, fetchReleasePage } from './releaseAttempts.ts'
import { renderMarkdown } from './renderMarkdown.ts'
import {
    isRawRelease,
    parseReleaseCacheEntry,
    type NormalizedRelease,
    type RawRelease,
    type ReleaseCacheEntry,
} from './releaseModel.ts'

export type { NormalizedRelease, RawRelease } from './releaseModel.ts'

// ── 类型定义 ──
export type Platform = 'github' | 'gitee';

interface PlatformConfig {
    apiBase: string;
    webBase: string;
    cacheTTL: number;

    // 仓库路径解析
    normalizeRepoPath: (url: string) => string | null;

    // 转换单个 release（各平台字段差异在这里处理）
    transformRelease: (item: RawRelease, repoWebUrl: string) => NormalizedRelease;

    // 是否需要反转数组（gitee 历史数据是倒序）
    shouldReverse?: boolean;
}

export interface RepoMeta {
    platform: Platform;
    repoPath: string;
    apiUrl: string;
    webUrl: string;
}

const MAX_RELEASE_PAGES = 5

// ── 平台配置表 ──
const PLATFORM_CONFIGS: Record<Platform, PlatformConfig> = {
    github: {
        apiBase: GITHUB_API_BASE,
        webBase: GITHUB_WEB_BASE,
        cacheTTL: GITHUB_CACHE_TTL,
        normalizeRepoPath: parseGithubRepoPath,
        transformRelease: (item, repoWebUrl) => transformGithubRelease(item, repoWebUrl, renderMarkdown),
    },

    gitee: {
        apiBase: GITEE_API_BASE,
        webBase: GITEE_WEB_BASE,
        cacheTTL: GITEE_CACHE_TTL,
        shouldReverse: true,
        normalizeRepoPath: parseGiteeRepoPath,
        transformRelease: (item, repoWebUrl) => transformGiteeRelease(item, repoWebUrl, renderMarkdown),
    },
};

// ── 缓存工具 ──
// v2：缓存内容改为 markdown-it + DOMPurify 清洗后的安全 HTML，避免读取旧缓存
const CACHE_PREFIX = 'release-cache:v2:';

const hasStorage = () => typeof localStorage !== 'undefined';

const readEntry = (key: string): ReleaseCacheEntry | null => {
    if (!hasStorage()) return null;
    try {
        const raw = localStorage.getItem(CACHE_PREFIX + key);
        if (!raw) return null;
        return parseReleaseCacheEntry(raw);
    } catch {
        return null;
    }
};

export const readCache = (key: string): NormalizedRelease[] | null => {
    const entry = readEntry(key);
    if (!entry) return null;
    return Date.now() - entry.time < entry.ttl ? entry.data : null;
};

export const readStaleCache = (key: string): NormalizedRelease[] | null => {
    const entry = readEntry(key);
    return entry ? entry.data : null;
};

export const writeCache = (key: string, data: readonly NormalizedRelease[], ttl: number) => {
    if (!hasStorage()) return;
    try {
        localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ time: Date.now(), ttl, data }));
    } catch {
        // localStorage 满了或被禁用时静默忽略，不影响正常展示
    }
};

export const fetchAllReleases = async (repoUrlOrApiUrl: string): Promise<RawRelease[]> => {
    if (!repoUrlOrApiUrl) throw new Error('仓库路径解析失败')

    const meta = resolveRepoMeta(repoUrlOrApiUrl)
    if (!meta) throw new Error('仓库路径解析失败')

    const config = PLATFORM_CONFIGS[meta.platform]
    const releases: RawRelease[] = []

    for (let page = 1; page <= MAX_RELEASE_PAGES; page++) {
        let pageData: unknown[]

        try {
            pageData = await fetchReleasePage(meta.platform, meta.repoPath, page)
        } catch (error) {
            if (page === 1) throw error
            console.warn(`[分页失败 ${meta.platform}]`, `page=${page}`, (error as Error)?.message)
            break
        }

        releases.push(...pageData.filter(isRawRelease))
        if (pageData.length < RELEASE_PER_PAGE) break
    }

    return config.shouldReverse ? releases.reverse() : releases
}

export { getTargetRelease } from './releaseSelection.ts'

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
export const transformReleases = (
    rawData: unknown,
    platform: Platform,
    repoWebUrl?: string,
): NormalizedRelease[] => {
    const config = PLATFORM_CONFIGS[platform];
    if (!config) {
        console.warn(`[transformReleases] Unsupported platform: ${platform}`);
        return [];
    }
    if (!Array.isArray(rawData)) return [];
    return rawData
        .filter(isRawRelease)
        .map((item) => config.transformRelease(item, repoWebUrl || ''));
};