import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
    collectDevPageRoutes,
    isPageRoutesRequest,
} from '../.vitepress/pageRoutesDevPlugin.ts'
import { pageSourceExclude, pageSourceRewrites } from '../.vitepress/pageSource.ts'

const docDir = fileURLToPath(new URL('..', import.meta.url))

describe('isPageRoutesRequest', () => {
    it('认根路径，也认还没剥掉的 base', () => {
        assert.equal(isPageRoutesRequest('/page-routes.json'), true)
        assert.equal(isPageRoutesRequest('/page-routes.json?t=1'), true)
        assert.equal(isPageRoutesRequest('/PixivSource/page-routes.json', '/PixivSource/'), true)
        assert.equal(isPageRoutesRequest('/page-routes.json', '/PixivSource/'), true)
        assert.equal(isPageRoutesRequest('/Download'), false)
        assert.equal(isPageRoutesRequest('/foo/page-routes.json'), false)
        assert.equal(isPageRoutesRequest(undefined), false)
    })
})

describe('collectDevPageRoutes', () => {
    const srcDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixiv-dev-routes-'))

    after(() => {
        fs.rmSync(srcDir, { recursive: true, force: true })
    })

    it('按 rewrite 展开页面，并丢掉 Common 片段', async () => {
        fs.mkdirSync(path.join(srcDir, 'zh-CN', 'Summary'), { recursive: true })
        fs.mkdirSync(path.join(srcDir, 'en'), { recursive: true })
        fs.writeFileSync(path.join(srcDir, 'zh-CN', 'index.md'), '')
        fs.writeFileSync(path.join(srcDir, 'zh-CN', 'Download.md'), '')
        fs.writeFileSync(path.join(srcDir, 'zh-CN', 'Summary', 'index.md'), '')
        fs.writeFileSync(path.join(srcDir, 'zh-CN', 'CommonDownload.md'), '')
        fs.writeFileSync(path.join(srcDir, 'en', 'Download.md'), '')

        const routes = await collectDevPageRoutes(srcDir, {
            srcExclude: pageSourceExclude,
            rewrites: pageSourceRewrites,
        })

        assert.deepEqual(routes, ['/', '/Download', '/Summary', '/en/Download'])
    })

    it('当前文档树能扫出简体页，供 404 判断翻译中', async () => {
        const routes = await collectDevPageRoutes(docDir)
        const routeSet = new Set(routes)

        assert.equal(routeSet.has('/Download'), true)
        assert.equal(routeSet.has('/Pixiv'), true)
        assert.equal(routeSet.has('/Summary'), true)
        assert.equal(routeSet.has('/zh-TW/Download'), true)
        assert.equal(routeSet.has('/en/Download'), true)
        assert.equal(routeSet.has('/zh-CN/Download'), false)
        assert.equal(routeSet.has('/404'), false)
        assert.equal(routes.some(route => route.includes('Common')), false)
    })
})
