import type { SiteConfig } from 'vitepress'
import fs from 'fs'
import { join, relative } from 'path'
import { linkSplitStyles } from './cssChunks.ts'
import { pageRoutesFile } from './routesPlugin.ts'

const HTML_CACHE_HEADERS = [
    '  Cache-Control: no-cache, no-store, must-revalidate',
    '  Pragma: no-cache',
    '  Expires: 0'
].join('\n')

const STATIC_HEADERS = `# 静态资源：仅 /assets/ 下的文件名带哈希，可长期缓存；public 目录下的图片文件名固定，不能设 immutable
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/*.png
  Cache-Control: public, max-age=86400
/*.jpg
  Cache-Control: public, max-age=86400
/*.svg
  Cache-Control: public, max-age=86400
/img/*
  Cache-Control: public, max-age=86400

# 特殊资源（如 sitemap）
/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: no-cache, no-store, must-revalidate`.trim()

const buildHeaders = (pageUrls: string[]) => {
    // Cloudflare Pages 按请求 URL 匹配 _headers；cleanUrls 下需为每个页面路由单独声明
    const pageRules = pageUrls
        .filter(url => url !== '/404')
        .map(url => `${url}\n${HTML_CACHE_HEADERS}`)
        .join('\n\n')

    return `# 1. 网页 HTML：不进 CDN 和浏览器 HTTP 缓存，在线访问始终向源站要最新文档。
# Service Worker 另存短时离线副本，只在请求失败时使用，慢网不能拿它顶上。
${pageRules}

# 直接访问 .html 文件时同样禁止缓存
/*.html
${HTML_CACHE_HEADERS}

# 404 页读取的页面路由表，和 HTML 一样不缓存
/${pageRoutesFile}
${HTML_CACHE_HEADERS}

${STATIC_HEADERS}`
}

const githubRobots = `
User-agent: *
Disallow: /
`.trim()

const cfRobots = `
User-agent: *
Allow: /

# 禁止爬虫访问以 Common 开头的页面（包括各语言版本）
Disallow: /Common
Disallow: /en/Common
Disallow: /zh-TW/Common

# 屏蔽 Anthropic / Claude 爬虫
User-agent: ClaudeBot
Disallow: /

User-agent: Claude-SearchBot
Disallow: /

User-agent: Claude-User
Disallow: /

# Sitemap
Sitemap: https://pixivsource.pages.dev/sitemap.xml
`.trim()

const getRobotsTxt = (isCF: boolean) => {
    if (isCF) return cfRobots
    else return githubRobots
}

const collectHtmlRoutes = (outDir: string) => {
    const routes = new Set<string>()

    const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const fullPath = join(dir, entry.name)
            if (entry.isDirectory()) {
                walk(fullPath)
            } else if (entry.name.endsWith('.html')) {
                const route = '/' + relative(outDir, fullPath)
                    .replace(/\\/g, '/')
                    .replace(/(?:index)?\.html$/, '')
                routes.add(route)
            }
        }
    }

    walk(outDir)
    return [...routes].sort()
}

const buildRedirects = (pageUrls: string[]) => {
    const rules = [
        '/sitemap.xml  /sitemap.xml  200',
        '/robots.txt  /robots.txt  200'
    ]
    const sources = new Set(['/sitemap.xml', '/robots.txt'])
    let redirectCount = 0

    const addRedirect = (source: string, target: string) => {
        if (source === target || sources.has(source)) return
        sources.add(source)
        rules.push(`${source}  ${target}  301`)
        redirectCount++
    }

    for (const url of pageUrls) {
        const lower = url.toLowerCase()

        if (lower !== url) {
            addRedirect(lower, url)
            if (lower.length > 1 && lower.endsWith('/')) {
                addRedirect(lower.slice(0, -1), url)
            }
        }

        // 目录页的 canonical / sitemap 地址带尾斜杠，同时规范无尾斜杠入口
        if (url.length > 1 && url.endsWith('/')) {
            addRedirect(url.slice(0, -1), url)
        }
    }

    return { content: rules.join('\n'), redirectCount }
}

export function getBuildEndHook(isCF: boolean) {
    return (siteConfig: SiteConfig) => {
        const outDir = siteConfig.outDir
        const linkedStyles = linkSplitStyles(outDir)
        if (linkedStyles > 0) {
            console.log(`✅  已为页面补上 ${linkedStyles} 条异步组件样式`)
        }

        const pageUrls = collectHtmlRoutes(outDir)
        const htmlPageCount = pageUrls.filter(url => url !== '/404').length

        // 404 页读取这份列表；_headers 和 _redirects 用的是同一个 pageUrls
        fs.writeFileSync(join(outDir, pageRoutesFile), `${JSON.stringify(pageUrls)}\n`, 'utf8')
        console.log(`✅  已生成 ${pageRoutesFile}（${pageUrls.length} 条路由）`)

        // 生成 _headers：按实际页面路由匹配 cleanUrls 请求
        fs.writeFileSync(join(outDir, '_headers'), buildHeaders(pageUrls), 'utf8')
        console.log(`✅  已生成 _headers（覆盖 ${htmlPageCount} 个 HTML 路由）`)

        // 生成 robots.txt
        const robotsContent = getRobotsTxt(isCF)
        fs.writeFileSync(join(outDir, 'robots.txt'), robotsContent, 'utf8')
        console.log('✅  已生成 robots.txt')

        // 生成 _redirects：统一小写路径和目录页尾斜杠到 canonical / sitemap 地址
        const { content, redirectCount } = buildRedirects(pageUrls)
        fs.writeFileSync(join(outDir, '_redirects'), content, 'utf8')
        console.log(`✅  已生成 _redirects 文件，包含 ${redirectCount} 条规范重定向规则`)
    }
}
