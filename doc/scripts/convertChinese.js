/**
 * convertChinese.js
 * 将 doc/zh-CN/ 目录下的简体中文 .md 文件转换为繁体中文输出到 doc/zh-TW/ 目录
 *
 * 用法：
 * node doc/scripts/convertChinese.js
 * （已在 package.json 中配置为 docs:convert / predocs:build / predocs:dev 脚本）
 */

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync, unlinkSync, rmdirSync, realpathSync } from 'fs'
import { relative, dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { Converter } from 'opencc-js'

const isDirectRun = (() => {
    const entry = process.argv[1]
    if (!entry) return false
    try {
        return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url))
    } catch {
        return false
    }
})()

if (isDirectRun) {
    console.log('🔄 开始执行简转繁...')
}

// ─── 配置 ─────────────────────────────────────────────────────────────────
const SOURCE_DIR = 'doc/zh-CN'   // 简体中文文档根目录
const OUTPUT_DIR = 'doc/zh-TW'   // 繁体中文输出目录

// 不需要转换的目录（这些目录下的内容会被跳过）
const SKIP_DIRS = new Set([
    'node_modules',
    '.vitepress',
    'en',       // 英文目录
    'zh-TW',    // 输出目录本身
])

// 不需要转换的源文件（相对于 doc/zh-CN 的路径）
const SKIP_FILES = new Set([
    'index.md',
])

// 输出目录中需保留、不参与过期清理的手工维护文件
const MANUAL_OUTPUT_FILES = new Set([
    'index.md',
])

const toPosix = (p) => p.replace(/\\/g, '/')

// ─── 初始化转换器 ─────────────────────────────────────────────────────────────
const converter = Converter({ from: 'cn', to: 'twp' })
// ─── 转换逻辑 ─────────────────────────────────────────────────────────────────

/**
 * 转换 Markdown 文本
 * 规则：
 * - 跳过 fenced code（``` / ~~~，支持多反引号与列表内 2 空格缩进）
 * - 跳过缩进代码块
 * - 跳过行内代码（支持多个反引号）
 * - 跳过链接 URL 和图片路径（不转换括号内的 URL 部分）
 * - 跳过 HTML 标签属性值（src= href= content= 等）
 * - 跳过 YAML frontmatter 的 key，并支持 BOM / 前置空行
 * - 正常转换所有中文文字内容
 */
export function convertMarkdown(text, relPath = '') {
    const source = text.replace(/^\uFEFF/, '')
    const eol = source.includes('\r\n') ? '\r\n' : '\n'
    const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
    const result = []
    let index = 0

    // 允许 BOM / 前置空行后再出现 frontmatter
    while (index < lines.length && lines[index].trim() === '') {
        result.push(lines[index])
        index++
    }

    if (index < lines.length && lines[index].trim() === '---') {
        result.push(lines[index])
        index++
        let closed = false
        while (index < lines.length) {
            const line = lines[index++]
            if (line.trim() === '---') {
                result.push(line)
                closed = true
                break
            }
            result.push(convertFrontmatterValue(line))
        }
        if (!closed) {
            throw new Error(`frontmatter 未闭合: ${relPath}`)
        }
    }

    let fence = null
    let inIndentedCode = false
    let prevBlank = true

    for (; index < lines.length; index++) {
        const line = lines[index]
        const trimmed = line.trim()

        if (fence) {
            result.push(line)
            const closeMatch = line.match(/^ {0,3}(`{3,}|~{3,})[ \t]*$/)
            if (
                closeMatch &&
                closeMatch[1][0] === fence.char &&
                closeMatch[1].length >= fence.length
            ) {
                fence = null
                // fenced code 结束后的下一行允许开始缩进代码块
                prevBlank = true
            } else {
                prevBlank = trimmed === ''
            }
            continue
        }

        const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
        if (
            fenceMatch &&
            (fenceMatch[1][0] === '~' || !fenceMatch[2].includes('`'))
        ) {
            fence = { char: fenceMatch[1][0], length: fenceMatch[1].length }
            result.push(line)
            prevBlank = false
            continue
        }

        const isBlank = trimmed === ''
        const isIndented = /^(?: {4}|\t)/.test(line)

        if (inIndentedCode) {
            if (isBlank || isIndented) {
                result.push(line)
                prevBlank = isBlank
                continue
            }
            inIndentedCode = false
        }

        // 缩进代码块：空行后以 4 空格/Tab 开头，且不是常见列表项，避免误伤 Tab 缩进列表
        if (
            isIndented &&
            prevBlank &&
            !/^(?:[-*+]|\d+[.)])\s+/.test(line.trimStart())
        ) {
            inIndentedCode = true
            result.push(line)
            prevBlank = false
            continue
        }

        if (isBlank) {
            result.push(line)
            prevBlank = true
            continue
        }

        result.push(convertLine(line, relPath))
        prevBlank = false
    }

    return result.join(eol)
}

/**
 * 转换 frontmatter 的 value（冒号后面的部分）
 * key: value  →  key 不变，value 转换
 * 自动修正 Frontmatter 中的站内路由链接
 */
function convertFrontmatterValue(line) {
    // 1. 判断这一行是否包含冒号 ":"
    const colonIndex = line.indexOf(':')
    if (colonIndex === -1) return converter(line)

    const keyPart = line.slice(0, colonIndex + 1) // 包含冒号的部分，例如 "   link:" 或 "  - link:"
    const valuePart = line.slice(colonIndex + 1)  // 冒号后面的值

    const cleanKey = keyPart.trim().replace(/^-\s*/, '').toLowerCase()

    // 2. 只要这行的 key 干净检查后是 "link:"，就100%切入路由修正
    if (cleanKey === 'link:') {
        let value = valuePart.trim()
        if (!value) return line // 空值不处理

        // 检查并提取引号内部路径
        const quoteMatch = value.match(/^['"](.*)['"]$/)
        let rawPath = quoteMatch ? quoteMatch[1] : value

        // 排除外部链接、客户端协议、以及已经处理过的路径
        if (
            !rawPath.startsWith('http') &&
            !rawPath.startsWith('legado:') &&
            !rawPath.startsWith('zh-TW/') &&
            !rawPath.startsWith('/zh-TW/')
        ) {
            if (rawPath === '/') {
                rawPath = '/zh-TW/';
            } else {
                // 统一加上 /zh-TW/ 前缀
                rawPath = `/zh-TW/${rawPath.replace(/^\//, '')}`;
            }

            // 还原引号
            value = quoteMatch ? `${value[0]}${rawPath}${value[value.length - 1]}` : rawPath;
        }

        // 获取冒号前面的原始缩进与空格，并拼接回复（链接不翻译）
        const matchSpacing = keyPart.match(/^(\s*(?:-\s*)?)/)
        const spacing = matchSpacing ? matchSpacing[1] : ''
        return `${spacing}link: ${value}`
    }

    // 3. 普通属性，交给 keyPart + 翻译后的 valuePart
    // 保持原本的 key 缩进不被破坏
    return keyPart + converter(valuePart)
}

const makePlaceholder = (type, value, protectedSegments) => {
    const id = `\x00${type}${protectedSegments.length}\x00`
    protectedSegments.push(value)
    return id
}

/**
 * 保护行内代码，支持 `code`、``code with ` tick`` 等多反引号写法
 */
function protectInlineCode(line, protectedSegments) {
    let result = ''
    let index = 0

    while (index < line.length) {
        if (line[index] !== '`') {
            result += line[index++]
            continue
        }

        let end = index
        while (line[end] === '`') end++
        const marker = line.slice(index, end)

        let close = line.indexOf(marker, end)
        while (
            close !== -1 &&
            (line[close - 1] === '`' || line[close + marker.length] === '`')
        ) {
            close = line.indexOf(marker, close + 1)
        }

        if (close === -1) {
            result += marker
            index = end
            continue
        }

        const segment = line.slice(index, close + marker.length)
        result += makePlaceholder('CODE', segment, protectedSegments)
        index = close + marker.length
    }

    return result
}

function getPathDepth(relPath) {
    const dir = toPosix(dirname(relPath))
    if (!dir || dir === '.' || dir === '/') return 0
    return dir.split('/').filter(Boolean).length
}

/**
 * 修正图片路径：
 * - Markdown 图片统一引用 doc/zh-CN/pic 下的共享图片（按输出文件层级计算相对路径）
 * - HTML <img> 保留使用 doc/zh-TW/pic 下的繁体本地化图片（按输出文件层级计算相对路径）
 */
function fixLinePaths(text, relPath) {
    const depth = getPathDepth(relPath)
    const sharedPicPrefix = `${'../'.repeat(depth + 1)}zh-CN/`
    const localizedPicPrefix = depth === 0 ? './' : '../'.repeat(depth)

    let result = text.replace(/\]\(\.\/(pic[^)]*)\)/g, (match, picPath) => {
        return `](${sharedPicPrefix}${picPath})`
    })

    result = result.replace(
        /(<img\b[^>]*?\bsrc=)(["'])\.\/(pic[^"']*)\2/gi,
        (match, prefix, quote, picPath) => {
            return `${prefix}${quote}${localizedPicPrefix}${picPath}${quote}`
        }
    )

    return result
}

/**
 * 转换单行内容，保护以下部分不被转换：
 * - 行内代码 `...`
 * - Markdown 链接/图片的 URL 部分 [...](URL)
 * - HTML 标签
 */
function convertLine(line, relPath = '') {
    // 用占位符保护不需要转换的片段
    const protected_segments = []

    let result = protectInlineCode(line, protected_segments)

    // 路径修正在保护 URL/HTML 之前进行，但不会触碰已保护的行内代码
    result = fixLinePaths(result, relPath)

    // 保护 Markdown 链接/图片的 URL 部分
    result = result.replace(/(\]\()([^)]+)(\))/g, (match) => {
        return makePlaceholder('URL', match, protected_segments)
    })

    // 保护 HTML 标签
    result = result.replace(/<[^>]+>/g, (match) => {
        return makePlaceholder('HTML', match, protected_segments)
    })

    // 转换剩余文字
    result = converter(result)

    // 还原占位符
    result = result.replace(/\x00(CODE|URL|HTML)(\d+)\x00/g, (match, type, idx) => {
        return protected_segments[parseInt(idx)]
    })

    if (result.includes('\x00')) {
        throw new Error('转换结果存在未还原的占位符')
    }

    return result
}

// ─── 文件遍历 ─────────────────────────────────────────────────────────────────
function toRelativePosix(baseDir, fullPath) {
    return toPosix(relative(baseDir, fullPath))
}

function getAllMdFiles(dir, baseDir = dir) {
    const files = []
    const entries = readdirSync(dir).sort()

    for (const entry of entries) {
        const fullPath = join(dir, entry)
        const stat = statSync(fullPath)

        if (stat.isDirectory()) {
            if (SKIP_DIRS.has(entry)) continue
            files.push(...getAllMdFiles(fullPath, baseDir))
        } else if (entry.endsWith('.md')) {
            const relPath = toRelativePosix(baseDir, fullPath)
            if (!SKIP_FILES.has(relPath)) {
                files.push(fullPath)
            }
        }
    }

    return files
}

function removeEmptyDirs(dir) {
    if (!existsSync(dir)) return

    for (const entry of readdirSync(dir)) {
        const fullPath = join(dir, entry)
        if (statSync(fullPath).isDirectory()) {
            removeEmptyDirs(fullPath)
        }
    }

    if (dir !== OUTPUT_DIR && readdirSync(dir).length === 0) {
        rmdirSync(dir)
    }
}

/**
 * 清理 zh-TW 中已不在 zh-CN 源目录里的过期输出（保留手工维护文件和非 md 资源）
 */
function cleanupStaleOutput(expectedRelPaths) {
    if (!existsSync(OUTPUT_DIR)) return []

    const removed = []
    const walk = (dir) => {
        for (const entry of readdirSync(dir).sort()) {
            const fullPath = join(dir, entry)
            const stat = statSync(fullPath)

            if (stat.isDirectory()) {
                walk(fullPath)
                continue
            }

            if (!entry.endsWith('.md')) continue

            const relPath = toRelativePosix(OUTPUT_DIR, fullPath)
            if (MANUAL_OUTPUT_FILES.has(relPath)) continue

            if (!expectedRelPaths.has(relPath)) {
                unlinkSync(fullPath)
                removed.push(relPath)
            }
        }
    }

    walk(OUTPUT_DIR)
    removeEmptyDirs(OUTPUT_DIR)
    return removed
}

// ─── 主流程 ───────────────────────────────────────────────────────────────────
// 处理 Markdown 文件的转换
function convertMarkdownFile() {
    if (!existsSync(SOURCE_DIR)) {
        throw new Error(`源目录不存在: ${SOURCE_DIR}`)
    }

    const files = getAllMdFiles(SOURCE_DIR)
    if (files.length === 0) {
        throw new Error('没有找到可转换的 .md 文件')
    }

    console.log(`找到 ${files.length} 个文件，开始转换...\n`)

    let successCount = 0
    let errorCount = 0
    const expectedRelPaths = new Set()

    for (const filePath of files) {
        const relPath = toRelativePosix(SOURCE_DIR, filePath)
        expectedRelPaths.add(relPath)

        try {
            const outputPath = join(OUTPUT_DIR, relPath)
            const outputDirPath = dirname(outputPath)

            // 确保输出目录存在
            mkdirSync(outputDirPath, { recursive: true })

            // 读取、转换、写入
            const source = readFileSync(filePath, 'utf-8')
            const converted = convertMarkdown(source, relPath)

            writeFileSync(outputPath, converted, 'utf-8')
            console.log(`  ✅  ${relPath}`)
            successCount++
        } catch (err) {
            console.error(`  ❌  ${filePath}: ${err.message}`)
            errorCount++
        }
    }

    if (errorCount > 0) {
        throw new Error(
            `转换完成但有 ${errorCount} 个文件失败（成功 ${successCount} 个），已跳过过期输出清理`
        )
    }

    const removed = cleanupStaleOutput(expectedRelPaths)
    for (const relPath of removed) {
        console.log(`  🗑️  清理过期输出: ${relPath}`)
    }

    console.log(`\n✅ 转换完成：成功 ${successCount} 个，清理过期文件 ${removed.length} 个`)
}

function main() {
    try {
        convertMarkdownFile()
    } catch (err) {
        console.error(`❌ 简转繁失败: ${err.message}`)
        process.exitCode = 1
    }
}

if (isDirectRun) {
    main()
}