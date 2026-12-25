import type { SiteConfig } from 'vitepress'
import { execFile } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import { join, relative, posix } from 'path'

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

// 单次构建内缓存文件内容（提取 @include 和判断 lastUpdated: false 时复用）
const fileContentCache = new Map<string, string | null>()

// 单次构建内缓存有效更新时间（避免同一文件被多次作为顶层或 include 时重复递归）
const effectiveTimestampCache = new Map<string, number | null>()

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
                const { stdout } = await execFileAsync(
                    'git',
                    ['rev-parse', '--show-toplevel'],
                    { windowsHide: true, timeout: 5000 }
                )
                repoRoot = normalizePath(stdout.trim())
            } catch {
                return { repoRoot: null, timestamps }
            }

            if (!repoRoot) return { repoRoot: null, timestamps }

            try {
                const { stdout } = await execFileAsync(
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

            return { repoRoot, timestamps }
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

/** 单次构建内缓存读取文件内容 */
const readFileCached = (repoRoot: string | null, relativePath: string): string | null => {
    const key = normalizePath(relativePath)
    if (fileContentCache.has(key)) {
        return fileContentCache.get(key)!
    }

    if (!repoRoot) {
        fileContentCache.set(key, null)
        return null
    }

    try {
        const filePath = `${normalizePath(repoRoot)}/doc/${key}`
        const content = fs.readFileSync(filePath, 'utf8')
        fileContentCache.set(key, content)
        return content
    } catch {
        fileContentCache.set(key, null)
        return null
    }
}

const isLastUpdatedDisabled = (repoRoot: string | null, relativePath: string): boolean => {
    if (lastUpdatedDisabledCache.has(relativePath)) {
        return lastUpdatedDisabledCache.get(relativePath)!
    }

    let disabled = false
    const content = readFileCached(repoRoot, relativePath)
    if (content) {
        const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)?.[1] ?? ''
        disabled = /^lastUpdated\s*:\s*['"]?false['"]?\s*(?:#.*)?$/m.test(frontmatter)
    }

    lastUpdatedDisabledCache.set(relativePath, disabled)
    return disabled
}

// ─────────────────────────────────────────────
// 解析 <!--@include: ... --> 并递归计算有效更新时间
// ─────────────────────────────────────────────

/** 从 Markdown 内容中提取所有 @include 的路径（去掉可选的行范围 {start,end}） */
const INCLUDE_RE = /<!--@include:\s*([^>\s{]+)(?:\{[^}]*\})?\s*-->/g

const extractIncludePaths = (content: string): string[] => {
    const paths: string[] = []
    let match: RegExpExecArray | null
    // 重置 lastIndex，避免多次调用时状态污染
    INCLUDE_RE.lastIndex = 0
    while ((match = INCLUDE_RE.exec(content)) !== null) {
        const spec = match[1].trim()
        if (spec) paths.push(spec)
    }
    return paths
}

/**
 * 把 @include 路径解析为相对于 doc/ 的路径。
 * 支持：file.md、./file.md、../other/file.md、../../foo/bar.md
 * 如果解析后跳出 doc/ 目录，则返回 null（调用方应忽略）。
 */
const resolveIncludeToDocRelative = (
    pageRelativePath: string,
    includeSpec: string
): string | null => {
    if (!includeSpec) return null

    // 去掉可能的行范围 {1,10} 等（调用方已处理，这里再防御一次）
    const spec = includeSpec.replace(/\{[^}]*\}$/, '').trim()
    if (!spec || spec.startsWith('#') || /^[a-z]+:/i.test(spec)) return null

    const dir = posix.dirname(pageRelativePath)
    let resolved = posix.normalize(posix.join(dir, spec))

    // 去掉开头的 ./
    if (resolved.startsWith('./')) {
        resolved = resolved.slice(2)
    }

    // 防止跳出 doc/ 根目录
    if (resolved.startsWith('../') || resolved === '..' || resolved.startsWith('/')) {
        return null
    }

    return resolved || null
}

/**
 * 递归收集页面自身 + 所有被 @include 文件（含嵌套）的最新 Git 时间
 * @param visited 已访问路径集合，防止循环引用
 */
const collectMaxTimestamp = (
    timestamps: Map<string, number>,
    relativePath: string,
    repoRoot: string | null,
    visited: Set<string> = new Set()
): number | null => {
    const normalized = normalizePath(relativePath)
    if (visited.has(normalized)) return null
    visited.add(normalized)

    const ownTime = getTimestampForRelativePath(timestamps, normalized)
    let maxTime = ownTime ?? 0

    if (!repoRoot) return ownTime

    const content = readFileCached(repoRoot, normalized)
    if (content) {
        const includeSpecs = extractIncludePaths(content)
        for (const spec of includeSpecs) {
            const includedRel = resolveIncludeToDocRelative(normalized, spec)
            if (!includedRel) continue
            const nestedTime = collectMaxTimestamp(timestamps, includedRel, repoRoot, visited)
            if (nestedTime && nestedTime > maxTime) {
                maxTime = nestedTime
            }
        }
    }

    return maxTime > 0 ? maxTime : null
}

/**
 * 对外接口：获取页面的有效更新时间（自身 + 所有递归被包含文件中的最大值）
 * 带缓存，单次构建内相同路径只计算一次
 */
const getEffectiveTimestamp = (
    timestamps: Map<string, number>,
    relativePath: string,
    repoRoot: string | null
): number | null => {
    const key = normalizePath(relativePath)
    if (effectiveTimestampCache.has(key)) {
        return effectiveTimestampCache.get(key)!
    }
    const result = collectMaxTimestamp(timestamps, relativePath, repoRoot)
    effectiveTimestampCache.set(key, result)
    return result
}

// 页面 Git 修改时间补丁（zh-TW 无自身 Git 历史时使用对应 zh-CN 页面时间）
// 同时考虑页面中所有递归 @include 文件的修改时间，取最大值
export async function transformPageData(pageData: any) {
    if (!pageData.frontmatter) pageData.frontmatter = {}

    const { relativePath } = pageData
    if (typeof relativePath === 'string') {
        if (pageData.frontmatter.lastUpdated !== false) {
            if (pageData.frontmatter.lastUpdated instanceof Date) {
                pageData.lastUpdated = +pageData.frontmatter.lastUpdated
            } else {
                const { repoRoot, timestamps } = await loadGitInfo()
                const time = getEffectiveTimestamp(timestamps, relativePath, repoRoot)

                if (time) {
                    pageData.lastUpdated = time
                    pageData.frontmatter = { ...pageData.frontmatter, lastUpdated: time }
                } else if (Number.isNaN(pageData.lastUpdated)) {
                    pageData.lastUpdated = undefined
                }
            }
        }
    }
}

// 站点地图优先使用批量 Git 时间，移除 xhtml:link 以保留 Chrome 默认 XML 树视图
export async function transformSitemapItems<
    T extends { url: string; lastmod?: string | number | Date; links?: unknown }
>(items: T[]): Promise<T[]> {
    const { repoRoot, timestamps } = await loadGitInfo()

    return items.map(item => {
        const { links: _links, ...rest } = item
        const relativePath = resolvePageRelativePath(rest.url)

        if (!relativePath || isLastUpdatedDisabled(repoRoot, relativePath)) {
            return rest as T
        }

        const time = getEffectiveTimestamp(timestamps, relativePath, repoRoot)
        return (time ? { ...rest, lastmod: time } : rest) as T
    })
}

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

    return `# 1. 网页 HTML 路由：禁止缓存，确保每次访问都是最新版本
${pageRules}

# 直接访问 .html 文件时同样禁止缓存
/*.html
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
        const pageUrls = collectHtmlRoutes(outDir)
        const htmlPageCount = pageUrls.filter(url => url !== '/404').length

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