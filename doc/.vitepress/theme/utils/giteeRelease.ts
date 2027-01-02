/** 滚动测试标签叫 beta。页面显示发行名里的版本号，链接仍指向原来的 tag。 */
export const giteeReleaseTag = (tagName: unknown, releaseName: unknown) => {
    const rawTag = String(tagName ?? '')
    const displayTag = rawTag.toLowerCase() === 'beta' && releaseName
        ? String(releaseName).replace(/^legado_app_/, '')
        : rawTag
    return { rawTag, displayTag }
}

/** Gitee 只有官方接口这一路，单次等 8 秒。 */
export const GITEE_ATTEMPT_TIMEOUT_MS = 8000
export const GITEE_API_BASE = 'https://gitee.com/api/v5/repos/'
export const GITEE_WEB_BASE = 'https://gitee.com/'
export const GITEE_CACHE_TTL = 30 * 60 * 1000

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
export const parseGiteeRepoPath = (urlField: string): string | null => {
    const parts = repoUrlParts(urlField)
    if (!parts) return null
    if (parts.host !== 'gitee.com') return null

    let owner: string | undefined
    let repo: string | undefined

    if (parts.segments[0] === 'api' && parts.segments[1] === 'v5' && parts.segments[2] === 'repos') {
        owner = parts.segments[3]
        repo = parts.segments[4]
    } else {
        owner = parts.segments[0]
        repo = parts.segments[1]
    }

    if (!owner || !repo) return null
    repo = repo.replace(/\.git$/i, '')
    if (!repo) return null
    return `${owner}/${repo}`
}

const encodeRepoPath = (repoPath: string) =>
    repoPath.split('/').map((part) => encodeURIComponent(part)).join('/')

export const buildGiteeReleaseCandidates = (
    repoPath: string,
    page: number,
    perPage: number,
): ReleaseCandidate[] => {
    const encodedRepoPath = encodeRepoPath(repoPath)
    return [
        {
            url: `https://gitee.com/api/v5/repos/${encodedRepoPath}/releases?per_page=${perPage}&page=${page}`,
            timeoutMs: GITEE_ATTEMPT_TIMEOUT_MS,
        },
    ]
}

const isSourceArchiveAsset = (name: unknown) => {
    const lower = String(name || '').trim().toLowerCase()
    return /^source\s*code(?:\s*\([^)]*\))?$/.test(lower) || /^source\.(?:zip|tar\.gz)$/.test(lower)
}

export const transformGiteeRelease = (
    item: any,
    repoWebUrl: string,
    renderMarkdown: (source: string) => string,
) => {
    const rawAssets = item.assets || []
    const filteredAssets = rawAssets.filter((asset: any) => !isSourceArchiveAsset(asset.name))
    const isPrerelease = item.prerelease ||
        ['beta', 'alpha', 'pre'].some((keyword: string) => String(item.tag_name).toLowerCase().includes(keyword))
    const { rawTag, displayTag } = giteeReleaseTag(item.tag_name, item.name)
    const latestAssetDate = rawAssets.length
        ? rawAssets.reduce((latest: string, asset: any) => asset.updated_at > latest ? asset.updated_at : latest, rawAssets[0].updated_at)
        : null

    return {
        tag_name: displayTag,
        prerelease: isPrerelease,
        published_at: latestAssetDate || item.created_at,
        body: renderMarkdown(item.body || ''),
        html_url: `${repoWebUrl}/releases/tag/${encodeURIComponent(rawTag)}`,
        assets: filteredAssets.map((asset: any) => ({
            id: asset.browser_download_url,
            name: asset.name,
            browser_download_url: asset.browser_download_url,
            size: null,
        })),
    }
}
