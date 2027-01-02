import assert from 'node:assert/strict'
import vm from 'node:vm'
import { describe, it } from 'node:test'
import { GA_MEASUREMENT_ID, getHeadConfig, getTransformHead, googleAnalyticsSnippet } from '../.vitepress/headConfig.ts'

const snippet = () => {
    const script = getHeadConfig('/').find((entry) => entry[0] === 'script' && typeof entry[2] === 'string')
    assert.ok(script)
    return script[2] as string
}

const runSnippet = (readyState: Document['readyState']) => {
    const state: {
        appended: { async?: boolean, src?: string }[]
        idle?: () => void
        onLoad?: () => void
    } = { appended: [] }
    const sandbox = {
        document: {
            readyState,
            createElement() {
                return {}
            },
            head: {
                appendChild(node: { async?: boolean, src?: string }) {
                    state.appended.push(node)
                },
            },
        },
        window: {
            dataLayer: undefined as unknown[] | undefined,
            gtag: undefined as ((...args: unknown[]) => void) | undefined,
            requestIdleCallback(callback: () => void) {
                state.idle = callback
            },
            addEventListener(type: string, callback: () => void) {
                if (type === 'load') state.onLoad = callback
            },
        },
    }
    vm.runInNewContext(snippet(), sandbox)
    return { sandbox, state }
}

describe('googleAnalyticsSnippet', () => {
    it('保留 G-MJW9QDKTDH，且不预连接 Google', () => {
        assert.equal(GA_MEASUREMENT_ID, 'G-MJW9QDKTDH')
        const head = getHeadConfig('/')
        const serialized = JSON.stringify(head)
        assert.match(serialized, /G-MJW9QDKTDH/)
        assert.equal(serialized.includes('preconnect'), false)
        assert.equal(serialized.includes('google-analytics.com'), false)
        for (const entry of head) {
            if (entry[0] !== 'script' && entry[0] !== 'link') continue
            const attrs = entry[1] as { rel?: string, src?: string }
            assert.notEqual(attrs.rel, 'preconnect')
            assert.equal(attrs.src, undefined)
        }
        assert.equal(snippet(), googleAnalyticsSnippet(GA_MEASUREMENT_ID))
    })

    it('document 还没 load 时不请求 gtag.js', () => {
        const { sandbox, state } = runSnippet('interactive')
        assert.equal(state.appended.length, 0)
        const queued = sandbox.window.dataLayer as { [index: number]: unknown }[]
        assert.equal(queued?.[0]?.[0], 'js')
        assert.equal(queued?.[1]?.[0], 'config')
        assert.equal(queued?.[1]?.[1], 'G-MJW9QDKTDH')
        assert.equal(typeof state.onLoad, 'function')
        state.onLoad?.()
        assert.equal(state.appended.length, 0)
    })

    it('load 之后在空闲时插入 gtag.js', () => {
        const pending = runSnippet('interactive')
        pending.state.onLoad?.()
        pending.state.idle?.()
        assert.equal(pending.state.appended.length, 1)
        assert.equal(pending.state.appended[0].async, true)
        assert.equal(
            pending.state.appended[0].src,
            'https://www.googletagmanager.com/gtag/js?id=G-MJW9QDKTDH',
        )

        const done = runSnippet('complete')
        assert.equal(done.state.appended.length, 0)
        done.state.idle?.()
        assert.equal(done.state.appended[0].src, pending.state.appended[0].src)
    })
})

describe('getTransformHead', () => {
    it('只写 canonical 和 Open Graph，不写 meta refresh', () => {
        const heads = getTransformHead('https://pixivsource.pages.dev/')({
            pageData: {
                relativePath: 'Download.md',
                frontmatter: { title: '下载', description: '下载阅读' },
            },
        })
        const serialized = JSON.stringify(heads)
        assert.match(serialized, /https:\/\/pixivsource\.pages\.dev\/Download/)
        assert.match(serialized, /下载阅读/)
        assert.equal(serialized.includes('refresh'), false)
        assert.equal(serialized.includes('http-equiv'), false)
        assert.equal(serialized.includes('location.replace'), false)
    })
})
