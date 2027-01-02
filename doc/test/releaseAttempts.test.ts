import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { GITHUB_ATTEMPT_TIMEOUT_MS, buildGithubReleaseCandidates } from '../.vitepress/theme/utils/githubRelease.ts'
import { GITEE_ATTEMPT_TIMEOUT_MS } from '../.vitepress/theme/utils/giteeRelease.ts'
import {
    RELEASE_PER_PAGE,
    TOTAL_FETCH_TIMEOUT_MS,
    buildReleaseCandidates,
    fetchReleasePage,
    takeFirstJsonArray,
    type ReleaseAttemptDeps,
} from '../.vitepress/theme/utils/releaseAttempts.ts'

const githubAttempts = buildGithubReleaseCandidates('Foo/Bar Baz', 2, 100)
const githubUrls = githubAttempts.map((candidate) => candidate.url)

const silenceWarn = async <T>(run: () => Promise<T>) => {
    const warn = console.warn
    console.warn = () => {}
    try {
        return await run()
    } finally {
        console.warn = warn
    }
}

const deps = (
    fetchImpl: ReleaseAttemptDeps['fetchImpl'],
    extra: Partial<ReleaseAttemptDeps> = {},
): ReleaseAttemptDeps => ({
    fetchImpl,
    now: () => 0,
    totalTimeoutMs: TOTAL_FETCH_TIMEOUT_MS,
    timeoutSignal: () => new AbortController().signal,
    ...extra,
})

describe('buildReleaseCandidates', () => {
    it('GitHub 按 furry.pub、Worker、官方 API 的顺序，每一路 4 秒', () => {
        assert.equal(GITHUB_ATTEMPT_TIMEOUT_MS, 4000)
        assert.equal(TOTAL_FETCH_TIMEOUT_MS, 15000)
        assert.equal(RELEASE_PER_PAGE, 100)
        assert.deepEqual(githubAttempts.map((candidate) => candidate.timeoutMs), [4000, 4000, 4000])
        assert.deepEqual(githubUrls, [
            'https://githubdl.furry.pub/https://api.github.com/repos/Foo/Bar%20Baz/releases?per_page=100&page=2',
            'https://legado-repo.tnt-wwxs-tz.workers.dev/?platform=github&repo=Foo%2FBar%20Baz&per_page=100&page=2',
            'https://api.github.com/repos/Foo/Bar%20Baz/releases?per_page=100&page=2',
        ])
        assert.deepEqual(buildReleaseCandidates('github', 'Foo/Bar Baz', 2, 100), githubAttempts)
    })

    it('Gitee 只有一路，单次 8 秒', () => {
        assert.equal(GITEE_ATTEMPT_TIMEOUT_MS, 8000)
        assert.deepEqual(buildReleaseCandidates('gitee', 'Foo/Bar', 1, 100), [
            {
                url: 'https://gitee.com/api/v5/repos/Foo/Bar/releases?per_page=100&page=1',
                timeoutMs: 8000,
            },
        ])
    })
})

describe('takeFirstJsonArray', () => {
    it('超时和非 200 换下一路，成功就停，失败响应不读正文', async () => {
        await silenceWarn(async () => {
            const seen: string[] = []
            let jsonReads = 0
            const candidates = buildReleaseCandidates('github', 'Foo/Bar', 1, RELEASE_PER_PAGE)
            const result = await takeFirstJsonArray(candidates, 'github', deps(async (url) => {
                seen.push(String(url))
                if (seen.length === 1) {
                    throw new DOMException('The operation was aborted due to timeout', 'TimeoutError')
                }
                if (seen.length === 2) {
                    return {
                        ok: false,
                        status: 502,
                        json: async () => {
                            jsonReads += 1
                            return []
                        },
                    } as Response
                }
                return new Response(JSON.stringify([{ tag_name: '295' }]), { status: 200 })
            }))

            assert.equal(result.ok, true)
            if (!result.ok) return
            assert.deepEqual(result.data, [{ tag_name: '295' }])
            assert.deepEqual(seen, candidates.map((candidate) => candidate.url))
            assert.equal(jsonReads, 0)
        })
    })

    it('200 但不是数组时继续，下一路的数组会返回', async () => {
        await silenceWarn(async () => {
            const seen: string[] = []
            const candidates = buildReleaseCandidates('github', 'Foo/Bar', 1, RELEASE_PER_PAGE)
            const result = await takeFirstJsonArray(candidates, 'github', deps(async (url) => {
                seen.push(String(url))
                if (seen.length === 1) {
                    return new Response(JSON.stringify({ message: 'rate limit' }), { status: 200 })
                }
                return new Response(JSON.stringify([{ tag_name: '295' }]), { status: 200 })
            }))

            assert.equal(result.ok, true)
            if (!result.ok) return
            assert.deepEqual(result.data, [{ tag_name: '295' }])
            assert.deepEqual(seen, candidates.slice(0, 2).map((candidate) => candidate.url))
        })
    })

    it('前两路超时后，剩下的时间仍会试官方 API', async () => {
        await silenceWarn(async () => {
            let now = 0
            const seen: string[] = []
            const signals: number[] = []
            const candidates = buildReleaseCandidates('github', 'Foo/Bar', 1, RELEASE_PER_PAGE)
            const result = await takeFirstJsonArray(candidates, 'github', deps(async (url) => {
                seen.push(String(url))
                now += signals.at(-1) ?? 0
                return new Response('no', { status: 504 })
            }, {
                now: () => now,
                timeoutSignal: (ms) => {
                    signals.push(ms)
                    return new AbortController().signal
                },
            }))

            assert.equal(result.ok, false)
            if (result.ok) return
            assert.equal((result.error as Error).message, 'HTTP 504')
            assert.deepEqual(seen, candidates.map((candidate) => candidate.url))
            assert.deepEqual(signals, [4000, 4000, 4000])
        })
    })

    it('只有一路时用这一路自己的时限', async () => {
        const signals: number[] = []
        const result = await takeFirstJsonArray(
            buildReleaseCandidates('gitee', 'Foo/Bar', 1, RELEASE_PER_PAGE),
            'gitee',
            deps(async () => new Response(JSON.stringify([]), { status: 200 }), {
                timeoutSignal: (ms) => {
                    signals.push(ms)
                    return new AbortController().signal
                },
            }),
        )

        assert.equal(result.ok, true)
        assert.deepEqual(signals, [GITEE_ATTEMPT_TIMEOUT_MS])
    })
})

describe('fetchReleasePage', () => {
    it('用生产时限走完三路，非数组和失败都会换下一路', async () => {
        const seen: string[] = []
        const timeouts: number[] = []
        const originalFetch = globalThis.fetch
        const originalTimeout = AbortSignal.timeout
        const warn = console.warn
        console.warn = () => {}
        AbortSignal.timeout = ((ms: number) => {
            timeouts.push(ms)
            return originalTimeout.call(AbortSignal, 30_000)
        }) as typeof AbortSignal.timeout
        globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
            seen.push(String(input))
            const headers = new Headers(init?.headers)
            assert.equal(headers.get('User-Agent'), 'Legado-Download-Page')
            assert.equal(headers.get('Accept'), 'application/json')
            assert.equal(init?.cache, 'no-store')
            if (seen.length === 1) {
                return new Response(JSON.stringify({ message: 'no' }), { status: 200 })
            }
            if (seen.length === 2) return new Response('no', { status: 502 })
            return new Response(JSON.stringify([{ tag_name: '295' }]), { status: 200 })
        }) as typeof fetch

        try {
            const data = await fetchReleasePage('github', 'Foo/Bar Baz', 2)
            assert.deepEqual(data, [{ tag_name: '295' }])
            assert.deepEqual(seen, githubUrls)
            assert.deepEqual(timeouts, [4000, 4000, 4000])
        } finally {
            globalThis.fetch = originalFetch
            AbortSignal.timeout = originalTimeout
            console.warn = warn
        }
    })

    it('浏览器里不能把 fetch 拆开调用', async () => {
        const originalFetch = globalThis.fetch
        const warn = console.warn
        console.warn = () => {}
        globalThis.fetch = function (this: unknown) {
            if (this != null && this !== globalThis) {
                throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation")
            }
            return Promise.resolve(new Response(JSON.stringify([{ tag_name: '9.9.9' }]), { status: 200 }))
        } as typeof fetch

        try {
            assert.deepEqual(await fetchReleasePage('gitee', 'Foo/Bar', 1), [{ tag_name: '9.9.9' }])
        } finally {
            globalThis.fetch = originalFetch
            console.warn = warn
        }
    })

    it('全部失败时带上最后一次原因', async () => {
        const originalFetch = globalThis.fetch
        const warn = console.warn
        console.warn = () => {}
        globalThis.fetch = (async () => new Response('no', { status: 503 })) as typeof fetch

        try {
            await assert.rejects(
                () => fetchReleasePage('gitee', 'Foo/Bar', 1),
                (error: unknown) => {
                    assert.equal(
                        (error as Error).message,
                        '所有通道均失败: gitee/Foo/Bar (page=1): HTTP 503'
                    )
                    return true
                }
            )
        } finally {
            globalThis.fetch = originalFetch
            console.warn = warn
        }
    })
})
