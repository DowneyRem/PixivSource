import { buildGithubReleaseCandidates, type ReleaseCandidate } from './githubRelease.ts'
import { buildGiteeReleaseCandidates } from './giteeRelease.ts'

export type { ReleaseCandidate }
export type ReleasePlatform = 'github' | 'gitee'

export const RELEASE_PER_PAGE = 100
// 三路各 4 秒，总时限 15 秒，最后一路仍能跑完。
export const TOTAL_FETCH_TIMEOUT_MS = 15000

export const buildReleaseCandidates = (
    platform: ReleasePlatform,
    repoPath: string,
    page: number,
    perPage: number,
): ReleaseCandidate[] => platform === 'gitee'
    ? buildGiteeReleaseCandidates(repoPath, page, perPage)
    : buildGithubReleaseCandidates(repoPath, page, perPage)

export type ReleaseAttemptDeps = {
    fetchImpl: typeof fetch
    now: () => number
    totalTimeoutMs: number
    timeoutSignal: (ms: number) => AbortSignal
}

/**
 * 按顺序请求。上一路非 200、超时或响应不是数组时才试下一路。
 * 总时限用尽后不再往下试。
 */
export const takeFirstJsonArray = async (
    candidates: readonly ReleaseCandidate[],
    platform: string,
    deps: ReleaseAttemptDeps,
): Promise<{ ok: true, data: unknown[] } | { ok: false, error: unknown }> => {
    const deadline = deps.now() + deps.totalTimeoutMs
    let lastError: unknown = null

    for (const candidate of candidates) {
        const remaining = deadline - deps.now()
        if (remaining <= 0) break

        try {
            const res = await deps.fetchImpl(candidate.url, {
                headers: {
                    'User-Agent': 'Legado-Download-Page',
                    'Accept': 'application/json'
                },
                cache: 'no-store',
                signal: deps.timeoutSignal(Math.min(candidate.timeoutMs, remaining))
            })

            if (!res.ok) {
                lastError = new Error(`HTTP ${res.status}`)
                console.warn(`[失败 ${platform}]`, candidate.url.substring(0, 60), `HTTP ${res.status}`)
                continue
            }

            const data = await res.json()
            if (Array.isArray(data)) return { ok: true, data }

            lastError = new Error('响应不是数组')
            console.warn(`[失败 ${platform}]`, candidate.url.substring(0, 60), '响应不是数组')
        } catch (error) {
            lastError = error
            console.warn(`[失败 ${platform}]`, candidate.url.substring(0, 60), (error as Error)?.message)
        }
    }

    return { ok: false, error: lastError }
}

export const fetchReleasePage = async (
    platform: ReleasePlatform,
    repoPath: string,
    page: number
): Promise<unknown[]> => {
    const attempts = buildReleaseCandidates(platform, repoPath, page, RELEASE_PER_PAGE)
    const result = await takeFirstJsonArray(attempts, platform, {
        // 必须直接调用 fetch。赋给对象再调用会丢掉 Window，浏览器抛 Illegal invocation。
        fetchImpl: (input, init) => fetch(input, init),
        now: () => Date.now(),
        totalTimeoutMs: TOTAL_FETCH_TIMEOUT_MS,
        timeoutSignal: (ms) => AbortSignal.timeout(ms),
    })
    if (result.ok) return result.data

    const reason = result.error instanceof Error ? `: ${result.error.message}` : ''
    throw new Error(`所有通道均失败: ${platform}/${repoPath} (page=${page})${reason}`)
}
