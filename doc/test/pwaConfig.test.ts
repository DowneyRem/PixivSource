import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getPwaConfig } from '../.vitepress/pwaConfig.ts'

const matchContext = (destination: Request['destination']) => ({
    request: { destination } as Request,
    url: new URL('https://pixivsource.pages.dev/Download'),
    sameOrigin: true,
})

describe('PWA document cache', () => {
    const { generateSW } = getPwaConfig('/')
    const documentRoute = generateSW.runtimeCaching.find(
        (route) => route.options?.cacheName === 'html-offline',
    )
    const staticRoute = generateSW.runtimeCaching.find(
        (route) => route.options?.cacheName === 'static-resources',
    )

    it('在线文档只等网络，请求失败才用离线副本', () => {
        assert.ok(documentRoute)
        assert.equal(documentRoute.handler, 'NetworkFirst')
        assert.equal('networkTimeoutSeconds' in (documentRoute.options ?? {}), false)
        assert.equal(typeof documentRoute.urlPattern, 'function')
        if (typeof documentRoute.urlPattern !== 'function') return

        assert.equal(documentRoute.urlPattern(matchContext('document')), true)
        assert.equal(documentRoute.urlPattern(matchContext('script')), false)
        assert.deepEqual(documentRoute.options?.cacheableResponse, { statuses: [200] })
        assert.deepEqual(documentRoute.options?.expiration, {
            maxEntries: 10,
            maxAgeSeconds: 60 * 60 * 24,
        })
    })

    it('不把 HTML 放进预缓存', () => {
        assert.equal(generateSW.globPatterns.some((pattern) => pattern.includes('html')), false)
    })

    it('样式、脚本和图片仍走 StaleWhileRevalidate，且不匹配文档', () => {
        assert.ok(staticRoute)
        assert.equal(staticRoute.handler, 'StaleWhileRevalidate')
        assert.equal(typeof staticRoute.urlPattern, 'function')
        if (typeof staticRoute.urlPattern !== 'function') return

        assert.equal(staticRoute.urlPattern(matchContext('document')), false)
        assert.equal(staticRoute.urlPattern(matchContext('script')), true)
        assert.equal(staticRoute.urlPattern(matchContext('image')), true)
    })
})
