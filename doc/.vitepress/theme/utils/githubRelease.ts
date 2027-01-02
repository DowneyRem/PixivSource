import type { NormalizedRelease, RawRelease } from './releaseModel.ts'

/** 国内先走 furry.pub，再走 Worker，最后才是 api.github.com。每一路等 4 秒。 */
export const GITHUB_ATTEMPT_TIMEOUT_MS = 4000
export const GITHUB_API_BASE = 'https://api.github.com/repos/'
export const GITHUB_WEB_BASE = 'https://github.com/'
export const GITHUB_CACHE_TTL = 60 * 60 * 1000

export type ReleaseCandidate = {
    url: string
    timeoutMs: number
}

const repoUrlParts = (urlField: string) => {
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
        return { host, segments }
    } catch {
        return null
    }
}

/** 解析 owner/repo，保留大小写并去掉 .git。网页地址和 API 地址都可以。 */
export const parseGithubRepoPath = (urlField: string): string | null => {
    const parts = repoUrlParts(urlField)
    if (!parts) return null

    let owner: string | undefined
    let repo: string | undefined

    if (parts.host === 'api.github.com') {
        if (parts.segments[0] !== 'repos') return null
        owner = parts.segments[1]
        repo = parts.segments[2]
    } else if (parts.host === 'github.com') {
        owner = parts.segments[0]
        repo = parts.segments[1]
    } else {
        return null
    }

    if (!owner || !repo) return null
    repo = repo.replace(/\.git$/i, '')
    if (!repo) return null
    return `${owner}/${repo}`
}

const encodeRepoPath = (repoPath: string) =>
    repoPath.split('/').map((part) => encodeURIComponent(part)).join('/')

export const buildGithubReleaseCandidates = (
    repoPath: string,
    page: number,
    perPage: number,
): ReleaseCandidate[] => {
    const encodedRepoPath = encodeRepoPath(repoPath)
    const query = `per_page=${perPage}&page=${page}`
    const timeoutMs = GITHUB_ATTEMPT_TIMEOUT_MS

    return [
        {
            url: `https://githubdl.furry.pub/https://api.github.com/repos/${encodedRepoPath}/releases?${query}`,
            timeoutMs,
        },
        {
            url: `https://legado-repo.tnt-wwxs-tz.workers.dev/?platform=github&repo=${encodeURIComponent(repoPath)}&per_page=${perPage}&page=${page}`,
            timeoutMs,
        },
        {
            url: `https://api.github.com/repos/${encodedRepoPath}/releases?${query}`,
            timeoutMs,
        },
    ]
}

const isSourceArchiveAsset = (name: unknown) => {
    const lower = String(name || '').trim().toLowerCase()
    return /^source\s*code(?:\s*\([^)]*\))?$/.test(lower) || /^source\.(?:zip|tar\.gz)$/.test(lower)
}

export const transformGithubRelease = (
    item: RawRelease,
    _repoWebUrl: string,
    renderMarkdown: (source: string) => string,
): NormalizedRelease => ({
    tag_name: item.tag_name ?? '',
    prerelease: Boolean(item.prerelease),
    published_at: item.published_at ?? null,
    body: renderMarkdown(item.body || ''),
    html_url: item.html_url ?? '',
    assets: (Array.isArray(item.assets) ? item.assets : [])
        .filter((asset) => !isSourceArchiveAsset(asset.name))
        .map((asset) => ({
            id: asset.id ?? asset.browser_download_url ?? '',
            name: asset.name ?? '',
            browser_download_url: asset.browser_download_url ?? '',
            size: typeof asset.size === 'number' ? asset.size : null,
        })),
})
