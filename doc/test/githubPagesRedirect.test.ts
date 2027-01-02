import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const pagesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.github/pages')
const html = fs.readFileSync(path.join(pagesDir, 'redirect.html'), 'utf8')
const robots = fs.readFileSync(path.join(pagesDir, 'robots.txt'), 'utf8')

const redirectTarget = (pathname: string, search = '', hash = '') => {
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
    assert.ok(script)
    const link = { href: '' }
    let replaced = ''
    vm.runInNewContext(script, {
        location: {
            pathname,
            search,
            hash,
            replace(url: string) {
                replaced = url
            },
        },
        document: {
            getElementById(id: string) {
                assert.equal(id, 'redirect')
                return link
            },
        },
    })
    assert.equal(link.href, replaced)
    return replaced
}

describe('githubPagesRedirect', () => {
    it('不使用 meta refresh，也不加载 Google', () => {
        assert.equal(html.includes('http-equiv'), false)
        assert.equal(html.includes('refresh'), false)
        assert.equal(html.includes('googletagmanager'), false)
        assert.equal(html.includes('preconnect'), false)
        assert.match(html, /noindex/)
        assert.match(robots, /Disallow:\s*\//)
    })

    it('把 /PixivSource 之后的路径转到 pixivsource.pages.dev', () => {
        assert.equal(redirectTarget('/PixivSource'), 'https://pixivsource.pages.dev/')
        assert.equal(redirectTarget('/PixivSource/'), 'https://pixivsource.pages.dev/')
        assert.equal(
            redirectTarget('/PixivSource/Download', '?src=1', '#Download'),
            'https://pixivsource.pages.dev/Download?src=1#Download',
        )
        assert.equal(
            redirectTarget('/PixivSource/zh-TW/Pixiv'),
            'https://pixivsource.pages.dev/zh-TW/Pixiv',
        )
        assert.equal(
            redirectTarget('/PixivSource/Summary/'),
            'https://pixivsource.pages.dev/Summary/',
        )
        assert.equal(
            redirectTarget('/PixivSource/Summary/index.html'),
            'https://pixivsource.pages.dev/Summary/',
        )
        assert.equal(
            redirectTarget('/PixivSource/Download.html'),
            'https://pixivsource.pages.dev/Download',
        )
    })
})
