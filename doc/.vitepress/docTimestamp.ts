import { posix } from 'path'

const zhTwPrefix = 'zh-TW/'
const zhCnPrefix = 'zh-CN/'

export const normalizePath = (filePath: string) => filePath.replace(/\\/g, '/').replace(/^\/+/, '')

/**
 * 把 sitemap / 页面 URL 还原成 doc/ 下的源文件。
 * 默认语言 zh-CN 通过 rewrites 去掉前缀，需要补回 zh-CN/。
 */
export const resolvePageRelativePath = (url: string): string | null => {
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

    return `${zhCnPrefix}${candidate}`
}

/**
 * zh-TW 页面由简转繁生成，通常没有自己的 Git 历史，回退到对应 zh-CN 文件。
 */
export const getTimestampForRelativePath = (
    timestamps: Map<string, number>,
    relativePath: string
): number | null => {
    const normalized = normalizePath(relativePath)
    const ownTimestamp = timestamps.get(`doc/${normalized}`)
    if (ownTimestamp) return ownTimestamp

    if (normalized.startsWith(zhTwPrefix)) {
        const zhCnPath = `${zhCnPrefix}${normalized.slice(zhTwPrefix.length)}`
        return timestamps.get(`doc/${zhCnPath}`) ?? null
    }

    return null
}

/** 从 Markdown 内容中提取所有 @include 的路径（去掉可选的行范围 {start,end}） */
const INCLUDE_RE = /<!--@include:\s*([^>\s{]+)(?:\{[^}]*\})?\s*-->/g

export const extractIncludePaths = (content: string): string[] => {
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
export const resolveIncludeToDocRelative = (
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
 * 递归收集页面自身 + 所有被 @include 文件（含嵌套）的最新时间。
 * readContent 由调用方注入：构建时读磁盘，测试时传入内存文件表。
 * @param visited 已访问路径集合，防止循环引用
 */
export const collectMaxTimestamp = (
    timestamps: Map<string, number>,
    relativePath: string,
    readContent: (relativePath: string) => string | null,
    visited: Set<string> = new Set()
): number | null => {
    const normalized = normalizePath(relativePath)
    if (visited.has(normalized)) return null
    visited.add(normalized)

    const ownTime = getTimestampForRelativePath(timestamps, normalized)
    let maxTime = ownTime ?? 0

    const content = readContent(normalized)
    if (content) {
        const includeSpecs = extractIncludePaths(content)
        for (const spec of includeSpecs) {
            const includedRel = resolveIncludeToDocRelative(normalized, spec)
            if (!includedRel) continue
            const nestedTime = collectMaxTimestamp(timestamps, includedRel, readContent, visited)
            if (nestedTime && nestedTime > maxTime) {
                maxTime = nestedTime
            }
        }
    }

    return maxTime > 0 ? maxTime : null
}
