export type ReleasePlatform = 'github' | 'gitee'

export const RELEASE_PER_PAGE = 100
export const REQUEST_TIMEOUT_MS = 8000
export const TOTAL_FETCH_TIMEOUT_MS = 15000

const encodeRepoPath = (repoPath: string) =>
    repoPath.split('/').map((part) => encodeURIComponent(part)).join('/')

export const buildReleaseCandidateUrls = (
    platform: ReleasePlatform,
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

export type ReleaseAttemptDeps = {
    fetchImpl: typeof fetch
    now: () => number
    requestTimeoutMs: number
    totalTimeoutMs: number
    timeoutSignal: (ms: number) => AbortSignal
}

/**
 * 按顺序请求。上一路非 200、超时或响应不是数组时才试下一路。
 * 总时限用尽后不再往下试。
 */
export const takeFirstJsonArray = async (
    urls: readonly string[],
    platform: string,
    deps: ReleaseAttemptDeps,
): Promise<{ ok: true, data: any[] } | { ok: false, error: unknown }> => {
    const deadline = deps.now() + deps.totalTimeoutMs
    let lastError: unknown = null

    for (const url of urls) {
        const remaining = deadline - deps.now()
        if (remaining <= 0) break

        try {
            const res = await deps.fetchImpl(url, {
                headers: {
                    'User-Agent': 'Legado-Download-Page',
                    'Accept': 'application/json'
                },
                cache: 'no-store',
                signal: deps.timeoutSignal(Math.min(deps.requestTimeoutMs, remaining))
            })

            if (!res.ok) {
                lastError = new Error(`HTTP ${res.status}`)
                console.warn(`[失败 ${platform}]`, url.substring(0, 60), `HTTP ${res.status}`)
                continue
            }

            const data = await res.json()
            if (Array.isArray(data)) return { ok: true, data }

            lastError = new Error('响应不是数组')
            console.warn(`[失败 ${platform}]`, url.substring(0, 60), '响应不是数组')
        } catch (error) {
            lastError = error
            console.warn(`[失败 ${platform}]`, url.substring(0, 60), (error as Error)?.message)
        }
    }

    return { ok: false, error: lastError }
}

export const fetchReleasePage = async (
    platform: ReleasePlatform,
    repoPath: string,
    page: number
): Promise<any[]> => {
    const attempts = buildReleaseCandidateUrls(platform, repoPath, page, RELEASE_PER_PAGE)
    const result = await takeFirstJsonArray(attempts, platform, {
        fetchImpl: fetch,
        now: () => Date.now(),
        requestTimeoutMs: REQUEST_TIMEOUT_MS,
        totalTimeoutMs: TOTAL_FETCH_TIMEOUT_MS,
        timeoutSignal: (ms) => AbortSignal.timeout(ms),
    })
    if (result.ok) return result.data

    const reason = result.error instanceof Error ? `: ${result.error.message}` : ''
    throw new Error(`所有通道均失败: ${platform}/${repoPath} (page=${page})${reason}`)
}
