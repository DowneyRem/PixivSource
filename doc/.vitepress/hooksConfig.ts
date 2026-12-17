import type {SiteConfig} from 'vitepress'
import {execFile} from 'child_process'
import {promisify} from 'util'
import fs from 'fs'
import {join, relative} from 'path'

const execFileAsync = promisify(execFile)

type GitInfo = {
    repoRoot: string | null
    timestamps: Map<string, number>
}

const GIT_TIMESTAMP_PREFIX = '__VITEPRESS_GIT_TIMESTAMP__'
const zhTwPrefix = 'zh-TW/'
const zhCnPrefix = 'zh-CN/'

let gitInfoPromise: Promise<GitInfo> | null = null
const lastUpdatedDisabledCache = new Map<string, boolean>()

const normalizePath = (filePath: string) => filePath.replace(/\\/g, '/').replace(/^\/+/, '')

const resolvePageRelativePath = (url: string): string | null => {
    let route = url
    try {
        route = decodeURIComponent(url)
    } catch {}

    route = route.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+/, '')
    if (!route) return `${zhCnPrefix}index.md`

    const candidate = route.endsWith('/') ? `${route}index.md` : `${route}.md`
    if (
        candidate.startsWith(zhTwPrefix) ||
        candidate.startsWith(zhCnPrefix) ||
        candidate.startsWith('en/')
    ) {
        return candidate
    }

    // 默认语言 zh-CN 通过 rewrites 去掉前缀，需要还原到 zh-CN/ 源文件
    return `${zhCnPrefix}${candidate}`
}

/**
 * 一次 `git log` 批量读取 doc/ 下每个文件的最近提交时间（毫秒）。
 * 返回的路径均为仓库根目录相对路径，统一使用 `/`。
 */
const loadGitInfo = (): Promise<GitInfo> => {
    if (!gitInfoPromise) {
        gitInfoPromise = (async () => {
            const timestamps = new Map<string, number>()
            let repoRoot: string | null = null

            try {
                const {stdout} = await execFileAsync(
                    'git',
                    ['rev-parse', '--show-toplevel'],
                    {windowsHide: true, timeout: 5000}
                )
                repoRoot = normalizePath(stdout.trim())
            } catch {
                return {repoRoot: null, timestamps}
            }

            if (!repoRoot) return {repoRoot: null, timestamps}

            try {
                const {stdout} = await execFileAsync(
                    'git',
                    [
                        '-c',
                        'core.quotepath=false',
                        'log',
                        `--format=${GIT_TIMESTAMP_PREFIX}%ct`,
                        '--name-only',
                        '--',
                        'doc'
                    ],
                    {
                        cwd: repoRoot,
                        windowsHide: true,
                        timeout: 30000,
                        maxBuffer: 32 * 1024 * 1024
                    }
                )

                let currentTimestamp: number | null = null
                for (const rawLine of stdout.split(/\r?\n/)) {
                    const line = normalizePath(rawLine.trim())
                    if (!line) continue

                    if (line.startsWith(GIT_TIMESTAMP_PREFIX)) {
                        const seconds = Number(line.slice(GIT_TIMESTAMP_PREFIX.length))
                        currentTimestamp = Number.isFinite(seconds) && seconds > 0
                            ? seconds * 1000
                            : null
                    } else if (currentTimestamp && !timestamps.has(line)) {
                        timestamps.set(line, currentTimestamp)
                    }
                }
            } catch (error) {
                console.warn('⚠️  批量读取 Git 提交时间失败，将跳过 Git 更新时间:', (error as Error).message)
            }

            return {repoRoot, timestamps}
        })()
    }

    return gitInfoPromise
}

const getTimestampForRelativePath = (timestamps: Map<string, number>, relativePath: string): number | null => {
    const normalized = normalizePath(relativePath)
    const ownTimestamp = timestamps.get(`doc/${normalized}`)
    if (ownTimestamp) return ownTimestamp

    if (normalized.startsWith(zhTwPrefix)) {
        const zhCnPath = `${zhCnPrefix}${normalized.slice(zhTwPrefix.length)}`
        return timestamps.get(`doc/${zhCnPath}`) ?? null
    }

    return null
}

const isLastUpdatedDisabled = (repoRoot: string | null, relativePath: string): boolean => {
    if (lastUpdatedDisabledCache.has(relativePath)) {
        return lastUpdatedDisabledCache.get(relativePath)!
    }

    let disabled = false
    if (repoRoot) {
        try {
            const filePath = `${normalizePath(repoRoot)}/doc/${normalizePath(relativePath)}`
            const content = fs.readFileSync(filePath, 'utf8')
            const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)?.[1] ?? ''
            disabled = /^lastUpdated\s*:\s*['"]?false['"]?\s*(?:#.*)?$/m.test(frontmatter)
        } catch {}
    }

    lastUpdatedDisabledCache.set(relativePath, disabled)
    return disabled
}

// 页面 Git 修改时间补丁（zh-TW 无自身 Git 历史时使用对应 zh-CN 页面时间）
export async function transformPageData(pageData: any) {
    if (!pageData.frontmatter) pageData.frontmatter = {}

    const {relativePath} = pageData
    if (typeof relativePath === 'string') {
        if (pageData.frontmatter.lastUpdated !== false) {
            if (pageData.frontmatter.lastUpdated instanceof Date) {
                pageData.lastUpdated = +pageData.frontmatter.lastUpdated
            } else {
                const {timestamps} = await loadGitInfo()
                const time = getTimestampForRelativePath(timestamps, relativePath)

                if (time) {
                    pageData.lastUpdated = time
                    pageData.frontmatter = {...pageData.frontmatter, lastUpdated: time}
                } else if (Number.isNaN(pageData.lastUpdated)) {
                    pageData.lastUpdated = undefined
                }
            }
        }
    }

    // 暴露所有页面路径
    pageData.frontmatter.allPages = true
}

// 站点地图优先使用批量 Git 时间，移除 xhtml:link 以保留 Chrome 默认 XML 树视图
export async function transformSitemapItems<
    T extends {url: string; lastmod?: string | number | Date; links?: unknown}
>(items: T[]): Promise<T[]> {
    const {repoRoot, timestamps} = await loadGitInfo()

    return items.map(item => {
        const {links: _links, ...rest} = item
        const relativePath = resolvePageRelativePath(rest.url)

        if (!relativePath || isLastUpdatedDisabled(repoRoot, relativePath)) {
            return rest as T
        }

        const time = getTimestampForRelativePath(timestamps, relativePath)
        return (time ? {...rest, lastmod: time} : rest) as T
    })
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