import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getPageRoutes, normalizePageRoute } from '../.vitepress/routesPlugin.ts'

const zhCnRewrites: Record<string, string> = {
    'zh-CN/index.md': 'index.md',
    'zh-CN/Download.md': 'Download.md',
    'zh-CN/Summary/index.md': 'Summary/index.md',
    'zh-CN/Summary/2026.md': 'Summary/2026.md',
}

describe('normalizePageRoute', () => {
    it('按 zh-CN rewrite 去掉语言前缀，并把 index 收成目录', () => {
        assert.equal(normalizePageRoute('zh-CN/index.md', zhCnRewrites), '/')
        assert.equal(normalizePageRoute('zh-CN/Download.md', zhCnRewrites), '/Download')
        assert.equal(normalizePageRoute('zh-CN/Summary/index.md', zhCnRewrites), '/Summary')
        assert.equal(normalizePageRoute('zh-CN/Summary/2026.md', zhCnRewrites), '/Summary/2026')
    })

    it('没有 rewrite 时保留源路径里的语言目录', () => {
        assert.equal(normalizePageRoute('en/Download.md'), '/en/Download')
        assert.equal(normalizePageRoute('zh-TW/index.md'), '/zh-TW')
        assert.equal(normalizePageRoute('zh-CN/index.md'), '/zh-CN')
    })

    it('去掉扩展名、多余斜杠和尾斜杠，大小写不敏感', () => {
        assert.equal(normalizePageRoute('//foo//bar.md'), '/foo/bar')
        assert.equal(normalizePageRoute('Foo/INDEX.MD'), '/Foo')
        assert.equal(normalizePageRoute('foo.md.md'), '/foo.md')
    })

    it('rewrite 缺值时退回页面自身路径', () => {
        assert.equal(
            normalizePageRoute('zh-CN/Download.md', { 'zh-CN/Download.md': undefined }),
            '/zh-CN/Download'
        )
    })
})

describe('getPageRoutes', () => {
    it('展开 rewrite 并去掉重复路由', () => {
        assert.deepEqual(
            getPageRoutes({
                pages: [
                    'zh-CN/index.md',
                    'zh-CN/Download.md',
                    'en/Download.md',
                    'zh-CN/index.md',
                ],
                rewrites: { map: zhCnRewrites },
            }),
            ['/', '/Download', '/en/Download']
        )
    })

    it('没有页面时返回空数组', () => {
        assert.deepEqual(getPageRoutes(), [])
        assert.deepEqual(getPageRoutes({}), [])
    })
})
