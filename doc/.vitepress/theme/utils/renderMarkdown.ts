/**
 * 将 Release 更新说明等 Markdown 文本安全地转换为 HTML。
 *
 * 使用 markdown-it 解析（禁用原始 HTML），并通过 DOMPurify 做白名单清洗。
 * 支持真实换行与字面量转义换行（`\\r\\n`、`\\r`、`\\n`）。
 */
import MarkdownIt, { type StateBlock } from 'markdown-it'
import DOMPurify from 'dompurify'

const md = MarkdownIt({
    html: false,
    breaks: true,
    linkify: false,
    typographer: false,
})

const STRONG_STYLE = 'font-weight:700;color:var(--vp-c-text-1);'
const CODE_STYLE = 'background:var(--vp-c-bg-alt);padding:2px 6px;border-radius:4px;font-family:var(--vp-font-family-mono);font-size:0.85em;color:var(--vp-c-brand-1);border:1px solid var(--vp-c-divider)'
const LINK_STYLE = 'color:var(--vp-c-brand-1);text-decoration:underline;'
const BRACKET_BLOCK_RE = /^\[.+\]$/

// 旧实现会把独占一行的 `[xxx]` 渲染为块级加粗提示，这里用块级规则保持同样效果
md.block.ruler.before('paragraph', 'bracket_block', (state: StateBlock, startLine: number, _endLine: number, silent: boolean) => {
    const start = state.bMarks[startLine] + state.tShift[startLine]
    const end = state.eMarks[startLine]
    const content = state.src.slice(start, end).trim()
    if (!BRACKET_BLOCK_RE.test(content)) return false
    if (silent) return true

    state.line = startLine + 1
    const token = state.push('bracket_block', 'strong', 0)
    token.block = true
    token.content = content
    token.map = [startLine, state.line]
    return true
}, { alt: ['paragraph', 'reference', 'blockquote', 'list'] })

// 保持与旧实现一致的渲染结构和内联样式，避免升级后视觉变化
md.renderer.rules.bracket_block = (tokens, idx) => {
    return `<strong style="display:block;margin:10px 0 4px;color:var(--vp-c-text-1);">${md.renderInline(tokens[idx].content)}</strong>`
}

md.renderer.rules.paragraph_open = () => ''

md.renderer.rules.paragraph_close = (tokens, idx) => {
    const token = tokens[idx]
    if (token.level === 0) return '<br>'
    const next = tokens[idx + 1]
    return next?.type === 'paragraph_open' ? '<br>' : ''
}

md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const level = Number(token.tag.slice(1))
    token.attrSet('style', `margin:12px 0 8px 0;font-weight:700;font-size:${1.4 - level * 0.1}rem;color:var(--vp-c-text-1);`)
    return self.renderToken(tokens, idx, options)
}

md.renderer.rules.strong_open = (tokens, idx, options, env, self) => {
    tokens[idx].attrSet('style', STRONG_STYLE)
    return self.renderToken(tokens, idx, options)
}

md.renderer.rules.code_inline = (tokens, idx) => {
    const token = tokens[idx]
    return `<code style="${CODE_STYLE}">${md.utils.escapeHtml(token.content)}</code>`
}

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    token.attrSet('target', '_blank')
    token.attrSet('rel', 'noopener noreferrer')
    token.attrSet('style', LINK_STYLE)
    return self.renderToken(tokens, idx, options)
}

md.renderer.rules.bullet_list_open = (tokens, idx, options, env, self) => {
    tokens[idx].attrSet('style', 'padding-left:20px;margin:8px 0;display:block !important;list-style-type:disc !important;')
    return self.renderToken(tokens, idx, options)
}

md.renderer.rules.ordered_list_open = (tokens, idx, options, env, self) => {
    tokens[idx].attrSet('style', 'padding-left:20px;margin:8px 0;display:block !important;list-style-type:decimal !important;')
    return self.renderToken(tokens, idx, options)
}

md.renderer.rules.list_item_open = (tokens, idx, options, env, self) => {
    tokens[idx].attrSet('style', 'margin:4px 0;list-style-type:inherit !important;display:list-item !important;')
    return self.renderToken(tokens, idx, options)
}

type Sanitizer = {
    sanitize?: (html: string, config?: Record<string, unknown>) => string
}

const purifier = DOMPurify as unknown as Sanitizer

const SANITIZE_CONFIG = {
    ALLOWED_TAGS: [
        'p', 'br', 'strong', 'b', 'em', 'i', 'del', 's', 'code', 'pre', 'blockquote',
        'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'img', 'hr',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'style', 'src', 'alt', 'title', 'class', 'align'],
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
}

export const sanitizeHtml = (html?: string | null): string => {
    if (!html) return ''
    if (typeof window === 'undefined' || typeof purifier.sanitize !== 'function') {
        // SSR 环境没有 DOM；markdown-it 已禁用原始 HTML 并校验链接协议
        return html
    }
    return purifier.sanitize(html, SANITIZE_CONFIG)
}

export const renderMarkdown = (mdText?: string | null) => {
    if (!mdText) return ''

    // 0. 预处理 Markdown 原文，避免包含字面量 \r\n 的更新日志被当成单行解析。
    const normalizedText = normalizeMarkdownText(mdText)
    const html = md.render(normalizedText)

    // 防御性清洗：即使 Markdown 中出现链接/图片等外部内容，也做白名单过滤。
    return sanitizeHtml(html)
}

const normalizeMarkdownText = (mdText: string) => {
    let normalizedText = mdText.replace(/\r\n/g, '\n').replace(/\r/g, '\n')

    // 整段均为字面量转义换行（API 二次转义场景）时全部还原；
    // 混合场景中只还原明确的字面量 \r\n，避免误改代码示例里的 \n。
    if (!normalizedText.includes('\n') && /\\[rn]/.test(normalizedText)) {
        normalizedText = normalizedText
            .replace(/\\r\\n/g, '\n')
            .replace(/\\n/g, '\n')
            .replace(/\\r/g, '\n')
    } else if (/\\r\\n/.test(normalizedText)) {
        normalizedText = normalizedText.replace(/\\r\\n/g, '\n')
    }

    return stripSingleMarkdownFence(normalizedText)
}

const stripSingleMarkdownFence = (mdText: string) => {
    const trimmed = mdText.trim()
    const fenceMatch = trimmed.match(/^```[\w-]*\n([\s\S]*?)\n```$/)

    return fenceMatch ? fenceMatch[1] : mdText
}

export default renderMarkdown