import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
    PROXY_TIMEOUT_MS,
    RELEASE_PER_PAGE,
    WORKER_TIMEOUT_MS,
    REQUEST_TIMEOUT_MS,
    TOTAL_FETCH_TIMEOUT_MS,
    buildReleaseCandidateUrls,
    fetchReleasePage,
    takeFirstJsonArray,
    type ReleaseAttemptDeps,
} from '../.vitepress/theme/utils/releaseAttempts.ts'

const githubUrls = buildReleaseCandidateUrls('github', 'Foo/Bar Baz', 2, 100)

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
    workerTimeoutMs: WORKER_TIMEOUT_MS,
    proxyTimeoutMs: PROXY_TIMEOUT_MS,
    requestTimeoutMs: REQUEST_TIMEOUT_MS,
    totalTimeoutMs: TOTAL_FETCH_TIMEOUT_MS,
    timeoutSignal: () => new AbortController().signal,
    ...extra,
})

describe('buildReleaseCandidateUrls', () => {
    it('GitHub 按 Worker、furry.pub、官方 API 的顺序，Gitee 只有一路', () => {
        assert.equal(WORKER_TIMEOUT_MS, 2000)
        assert.equal(PROXY_TIMEOUT_MS, 4000)
        assert.equal(REQUEST_TIMEOUT_MS, 8000)
        assert.equal(TOTAL_FETCH_TIMEOUT_MS, 15000)
        assert.equal(RELEASE_PER_PAGE, 100)
        assert.deepEqual(githubUrls, [
            'https://legado-repo.tnt-wwxs-tz.workers.dev/?platform=github&repo=Foo%2FBar%20Baz&per_page=100&page=2',
            'https://githubdl.furry.pub/https://api.github.com/repos/Foo/Bar%20Baz/releases?per_page=100&page=2',
            'https://api.github.com/repos/Foo/Bar%20Baz/releases?per_page=100&page=2',
        ])
        assert.deepEqual(buildReleaseCandidateUrls('gitee', 'Foo/Bar', 1, 100), [
            'https://gitee.com/api/v5/repos/Foo/Bar/releases?per_page=100&page=1',
        ])
    })
})

describe('takeFirstJsonArray', () => {
    it('超时和非 200 换下一路，成功就停，失败响应不读正文', async () => {
        await silenceWarn(async () => {
            const seen: string[] = []
            let jsonReads = 0
            const urls = buildReleaseCandidateUrls('github', 'Foo/Bar', 1, RELEASE_PER_PAGE)
            const result = await takeFirstJsonArray(urls, 'github', deps(async (url) => {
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
            assert.deepEqual(seen, urls)
            assert.equal(jsonReads, 0)
        })
    })

    it('200 但不是数组时继续，下一路的数组会返回', async () => {
        await silenceWarn(async () => {
            const seen: string[] = []
            const urls = buildReleaseCandidateUrls('github', 'Foo/Bar', 1, RELEASE_PER_PAGE)
            const result = await takeFirstJsonArray(urls, 'github', deps(async (url) => {
                seen.push(String(url))
                if (seen.length === 1) {
                    return new Response(JSON.stringify({ message: 'rate limit' }), { status: 200 })
                }
                return new Response(JSON.stringify([{ tag_name: '295' }]), { status: 200 })
            }))

            assert.equal(result.ok, true)
            if (!result.ok) return
            assert.deepEqual(result.data, [{ tag_name: '295' }])
            assert.deepEqual(seen, urls.slice(0, 2))
        })
    })

    it('前两路超时后，剩下的时间仍会试官方 API', async () => {
        await silenceWarn(async () => {
            let now = 0
            const seen: string[] = []
            const signals: number[] = []
            const urls = buildReleaseCandidateUrls('github', 'Foo/Bar', 1, RELEASE_PER_PAGE)
            const result = await takeFirstJsonArray(urls, 'github', deps(async (url) => {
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
            assert.deepEqual(seen, urls)
            assert.deepEqual(signals, [WORKER_TIMEOUT_MS, PROXY_TIMEOUT_MS, REQUEST_TIMEOUT_MS])
        })
    })

    it('只有一路时用官方 API 的单次上限', async () => {
        const signals: number[] = []
        const result = await takeFirstJsonArray(
            buildReleaseCandidateUrls('gitee', 'Foo/Bar', 1, RELEASE_PER_PAGE),
            'gitee',
            deps(async () => new Response(JSON.stringify([]), { status: 200 }), {
                timeoutSignal: (ms) => {
                    signals.push(ms)
                    return new AbortController().signal
                },
            }),
        )

        assert.equal(result.ok, true)
        assert.deepEqual(signals, [REQUEST_TIMEOUT_MS])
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
            assert.deepEqual(timeouts, [WORKER_TIMEOUT_MS, PROXY_TIMEOUT_MS, REQUEST_TIMEOUT_MS])
        } finally {
            globalThis.fetch = originalFetch
            AbortSignal.timeout = originalTimeout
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
