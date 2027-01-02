import fs from 'fs'
import { join } from 'path'

const DATA_V = /data-v-([a-z0-9]+)/g
const THEME_LINK = /<link rel="preload stylesheet" href="([^"]*\/assets\/theme\.[^"]+\.css)" as="style">/

export type StyleChunk = {
    file: string
    markers: string[]
}

/** 读出异步组件 CSS 里的 data-v 标记。主题 CSS 留给 VitePress 原来的那条 link。 */
export function collectStyleChunks(assetDir: string): StyleChunk[] {
    let names: string[]
    try {
        names = fs.readdirSync(assetDir)
    } catch {
        return []
    }

    const chunks: StyleChunk[] = []
    for (const file of names) {
        if (!file.endsWith('.css') || file.startsWith('theme.')) continue
        const css = fs.readFileSync(join(assetDir, file), 'utf8')
        const markers = [...new Set([...css.matchAll(DATA_V)].map(match => `data-v-${match[1]}`))]
        if (markers.length === 0) continue
        chunks.push({ file, markers })
    }
    return chunks
}

/** 页面 HTML 里出现了哪个组件，就返回那份 CSS 的地址。已经写进 head 的跳过。 */
export function pageStyleHrefs(html: string, chunks: StyleChunk[], assetPrefix: string): string[] {
    const hrefs: string[] = []
    for (const chunk of chunks) {
        const href = `${assetPrefix}${chunk.file}`
        if (html.includes(href)) continue
        if (chunk.markers.some(marker => html.includes(marker))) hrefs.push(href)
    }
    return hrefs
}

export function injectPageStyles(html: string, hrefs: string[]): string {
    if (hrefs.length === 0) return html
    const tags = hrefs
        .map(href => `<link rel="preload stylesheet" href="${href}" as="style">`)
        .join('')
    if (!THEME_LINK.test(html)) return html
    return html.replace(THEME_LINK, match => `${match}${tags}`)
}

/**
 * VitePress 只把主题那一份 CSS 写进 HTML。异步组件的样式在各自的 chunk 里，
 * 首屏会先画出没有这些样式的 markup。按页面里实际出现的 data-v 补上 link。
 */
export function linkSplitStyles(outDir: string) {
    const chunks = collectStyleChunks(join(outDir, 'assets'))
    if (chunks.length === 0) return 0

    let linked = 0
    const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const fullPath = join(dir, entry.name)
            if (entry.isDirectory()) {
                walk(fullPath)
                continue
            }
            if (!entry.name.endsWith('.html')) continue

            const html = fs.readFileSync(fullPath, 'utf8')
            const themeHref = html.match(THEME_LINK)?.[1]
            if (!themeHref) continue
            const assetPrefix = themeHref.slice(0, themeHref.lastIndexOf('/') + 1)
            const hrefs = pageStyleHrefs(html, chunks, assetPrefix)
            if (hrefs.length === 0) continue
            fs.writeFileSync(fullPath, injectPageStyles(html, hrefs))
            linked += hrefs.length
        }
    }

    walk(outDir)
    return linked
}
