import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { createSSRApp, h, type VNodeChild } from 'vue'
import { renderToString } from 'vue/server-renderer'
import renderMarkdown from '../.vitepress/theme/utils/renderMarkdown.ts'
import { parseSafeHtml, type SafeNode } from '../.vitepress/theme/utils/safeHtml.ts'

const renderSafe = (html: string, profile: 'html' | 'svg' = 'html') => {
    const toChild = (node: SafeNode): VNodeChild => {
        if (node.kind === 'text') return node.text
        const children = node.children.length ? node.children.map(toChild) : undefined
        return h(node.tag, node.attrs, children)
    }
    return renderToString(createSSRApp({
        render: () => h('div', parseSafeHtml(html, profile).map(toChild)),
    }))
}

const textOf = (nodes: SafeNode[]): string => nodes.map((node) =>
    node.kind === 'text' ? node.text : textOf(node.children),
).join('')

const tagsOf = (nodes: SafeNode[]): string[] => nodes.flatMap((node) =>
    node.kind === 'text' ? [] : [node.tag, ...tagsOf(node.children)],
)

describe('parseSafeHtml', () => {
    it('保留更新日志里的加粗和链接，丢掉脚本', () => {
        const nodes = parseSafeHtml(
            '<strong style="color:var(--vp-c-text-1)">标题</strong>正文<br>'
            + '<a href="https://example.com/a" target="_blank" rel="noopener noreferrer">链接</a>'
            + '<script>alert(1)</script>'
            + '<a href="javascript:alert(1)">坏链接</a>'
            + '<img src="https://example.com/a.png" onerror="alert(1)" alt="图">',
        )

        assert.equal(textOf(nodes).includes('alert'), false)
        assert.equal(textOf(nodes).includes('标题正文'), true)
        assert.deepEqual(tagsOf(nodes), ['strong', 'br', 'a', 'a', 'img'])
        const good = nodes.filter((node) => node.kind === 'el' && node.tag === 'a')
        assert.equal(good[0]?.kind === 'el' && good[0].attrs.href, 'https://example.com/a')
        assert.equal(good[0]?.kind === 'el' && good[0].attrs.target, '_blank')
        assert.equal(good[1]?.kind === 'el' && good[1].attrs.href, undefined)
        const image = nodes.find((node) => node.kind === 'el' && node.tag === 'img')
        assert.equal(image?.kind === 'el' && image.attrs.src, 'https://example.com/a.png')
        assert.equal(image?.kind === 'el' && image.attrs.onerror, undefined)
    })

    it('发行说明从 Markdown 进来后仍能读到正文', () => {
        const html = renderMarkdown('[提示]\n\n**修复** [详情](https://example.com/note)\n- 一条')
        const nodes = parseSafeHtml(html)
        const text = textOf(nodes)
        assert.match(text, /提示/)
        assert.match(text, /修复/)
        assert.match(text, /详情/)
        assert.match(text, /一条/)
        assert.equal(tagsOf(nodes).includes('script'), false)
        const link = nodes.flatMap(function walk(node: SafeNode): SafeNode[] {
            return node.kind === 'text' ? [] : [node, ...node.children.flatMap(walk)]
        }).find((node) => node.kind === 'el' && node.tag === 'a')
        assert.equal(link?.kind === 'el' && link.attrs.href, 'https://example.com/note')
    })

    it('团队图标只留 svg 图形，不留事件和脚本', () => {
        const nodes = parseSafeHtml(
            '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" onload="alert(1)">'
            + '<script>alert(1)</script><path d="M1 1h2v2H1z"></path></svg>',
            'svg',
        )
        assert.deepEqual(tagsOf(nodes), ['svg', 'path'])
        const svg = nodes[0]
        assert.equal(svg?.kind === 'el' && svg.attrs.viewBox, '0 0 24 24')
        assert.equal(svg?.kind === 'el' && svg.attrs.onload, undefined)
        assert.equal(textOf(nodes).includes('alert'), false)
        const path = svg?.kind === 'el' ? svg.children[0] : undefined
        assert.equal(path?.kind === 'el' && path.attrs.d, 'M1 1h2v2H1z')
    })

    it('渲染成元素，不把脚本和事件写进 HTML', async () => {
        const html = await renderSafe(
            '<strong style="color:var(--vp-c-text-1)">标题</strong>'
            + '<script>alert(1)</script>'
            + '<img src="https://example.com/a.png" onerror="alert(1)" alt="图">'
            + '<a href="javascript:alert(1)">坏链接</a>',
        )
        assert.match(html, /<strong[^>]*style="color:var\(--vp-c-text-1\)"/)
        assert.match(html, /标题/)
        assert.equal(html.includes('<script'), false)
        assert.equal(html.includes('onerror'), false)
        assert.equal(html.includes('javascript:'), false)
        assert.match(html, /src="https:\/\/example.com\/a.png"/)

        const svg = await renderSafe(
            '<svg viewBox="0 0 24 24"><path d="M1 1h2"></path></svg>',
            'svg',
        )
        assert.match(svg, /viewBox="0 0 24 24"/)
        assert.match(svg, /<path[^>]*d="M1 1h2"/)
    })

    it('三个原来用 v-html 的组件不再写 v-html', () => {
        for (const file of [
            '../.vitepress/theme/components/DownloadCard.vue',
            '../.vitepress/theme/components/NotFound.vue',
            '../.vitepress/theme/components/TeamGroups.vue',
            '../.vitepress/theme/components/SafeHtml.vue',
        ]) {
            const source = readFileSync(new URL(file, import.meta.url), 'utf8')
            assert.equal(source.includes('v-html'), false, file)
        }
    })
})

