import type {SiteConfig} from 'vitepress'
import {execFile} from 'child_process'
import {promisify} from 'util'
import fs from 'fs'
import {join, relative} from 'path'

const execFileAsync = promisify(execFile)

// 繁体页 Git 时间缓存（同一会话中每个源文件只查询一次）
const gitTimestampCache = new Map<string, number | null>()

const getGitTimestamp = async (filePath: string): Promise<number | null> => {
    if (gitTimestampCache.has(filePath)) return gitTimestampCache.get(filePath)!

    let time: number | null = null
    try {
        const {stdout} = await execFileAsync(
            'git',
            ['log', '-1', '--format=%ct', '--', filePath],
            {windowsHide: true, timeout: 5000}
        )
        const timestamp = parseInt(stdout.trim(), 10)
        if (timestamp) time = timestamp * 1000
    } catch {}

    gitTimestampCache.set(filePath, time)
    return time
}

// 繁体版 Git 时间穿透补丁
export async function transformPageData(pageData: any) {
    const { relativePath } = pageData
    if (relativePath?.startsWith('zh-TW/')) {
        const cnPath = join('doc', 'zh-CN', relativePath.replace(/^zh-TW\//, ''))
        let time = await getGitTimestamp(cnPath)

        if (!time) {
            try { time = fs.statSync(join('doc', relativePath)).mtimeMs } catch {}
        }

        if (time && pageData.frontmatter.lastUpdated !== false) {
            pageData.frontmatter = {...pageData.frontmatter, lastUpdated: time}
        }
    }

    // 暴露所有页面路径
    if (!pageData.frontmatter) pageData.frontmatter = {}
    pageData.frontmatter.allPages = true
}

const _headers = `
# 1. 网页 HTML 文件：禁止缓存，确保每次访问都是最新版本
/*.html
  Cache-Control: no-cache, no-store, must-revalidate
  Pragma: no-cache
  Expires: 0

# 2. 静态资源：仅 /assets/ 下的文件名带哈希，可长期缓存；public 目录下的图片文件名固定，不能设 immutable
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

# 3. 特殊资源（如 sitemap）
/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: no-cache, no-store, must-revalidate
`.trim()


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

# Sitemap
Sitemap: https://pixivsource.pages.dev/sitemap.xml
`.trim()

const getRobotsTxt = (isCF: boolean) => {
    if (isCF) return cfRobots
    else return githubRobots
}


export function getBuildEndHook(isCF: boolean, isGitHub: boolean) {
    return async (siteConfig: SiteConfig) => {
        const outDir = siteConfig.outDir

        // 生成 _headers
        fs.writeFileSync(join(outDir, '_headers'), _headers, 'utf8')
        console.log('✅  已生成 headers.txt ')

        // 生成 robots.txt
        const robotsContent = getRobotsTxt(isCF)
        fs.writeFileSync(join(outDir, 'robots.txt'), robotsContent, 'utf8')
        console.log('✅  已生成 robots.txt ')

        // 网址重定向
        const rules = [
            '/sitemap.xml  /sitemap.xml  200',
            '/robots.txt  /robots.txt  200',

            // 旧路径迁移
            `/DownloadLegado  /Download  301`,
            `/downloadlegado  /Download  301`,
            `/zh-TW/DownloadLegado  /zh-TW/Download  301`,
            `/zh-TW/downloadlegado  /zh-TW/Download  301`,
            `/en/DownloadLegado  /en/Download  301`,
            `/en/downloadlegado  /en/Download  301`,

            '/ReadMe  /  301',
            '/readme  /  301'
        ]

        const scan = (dir: string) => {
            for (const file of fs.readdirSync(dir)) {
                const fullPath = join(dir, file)
                const stat = fs.statSync(fullPath)

                if (stat.isDirectory()) {
                    scan(fullPath)
                } else if (file.endsWith('.html')) {
                    let url = '/' + relative(outDir, fullPath).replace(/\\/g, '/').replace(/(index)?\.html$/, '')
                    if (url.length > 1 && url.endsWith('/')) url = url.slice(0, -1)

                    const lower = url.toLowerCase()
                    if (url !== lower) {
                        // 检查是否已有手动规则覆盖这个小写路径，避免冲突
                        const alreadyHandled = rules.some(r => r.startsWith(`${lower}  `))
                        if (!alreadyHandled) {
                            rules.push(`${lower}  ${url}  301`)
                        }
                    }
                }
            }
        }

        scan(outDir)
        fs.writeFileSync(join(outDir, '_redirects'), rules.join('\n'))
        console.log(`✅  已生成 redirects 文件，包含 ${rules.length} 条大小写重定向规则。`)

        // ==================== 优化 sitemap.xml ====================
        await formatSitemap(outDir)
    }
}

const waitForSitemapReady = async (sitemapPath: string, timeoutMs = 5000): Promise<string | null> => {
    const start = Date.now()
    let lastSize = -1

    while (Date.now() - start < timeoutMs) {
        if (fs.existsSync(sitemapPath)) {
            const size = fs.statSync(sitemapPath).size
            if (size > 0 && size === lastSize) {
                const content = fs.readFileSync(sitemapPath, 'utf8')
                if (content.includes('</urlset>')) return content
            }
            lastSize = size
        }
        await new Promise(resolve => setTimeout(resolve, 50))
    }
    return null
}

const formatSitemap = async (outDir: string) => {
    const sitemapPath = join(outDir, 'sitemap.xml')
    const raw = await waitForSitemapReady(sitemapPath)

    if (!raw) {
        console.error('❌ 等待 sitemap.xml 生成超时，跳过格式化')
        return
    }

    try {
        let xml = raw

        xml = xml
            .replace(/></g, '>\n<')
            .replace(/(<url>)/g, '\n  $1')
            .replace(/(<\/url>)/g, '\n  $1')
            .replace(/(<xhtml:link)/g, '    $1')
            .replace(/<loc>/g, '\n    <loc>')
            .replace(/<lastmod>/g, '\n    <lastmod>')
            .replace(/\n+/g, '\n')
            .trim()

        xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
            xml.substring(xml.indexOf('<urlset'))

        fs.writeFileSync(sitemapPath, xml, 'utf8')
        console.log('✅  已优化 sitemap.xml')
    } catch (e) {
        console.error('❌ 格式化失败:', e)
    }
}