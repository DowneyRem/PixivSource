import timeline from "vitepress-markdown-timeline"
import type { MarkdownOption } from 'vitepress'
import type MarkdownIt from 'markdown-it'

// 匹配定义的 Emoji 范围
const EMOJI_REGEX = /([\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}])/gu

/** 少于这么多行不编号。lineNumbers: true 会给每一块代码都包行号。 */
export const LINE_NUMBERS_MIN_LINES = 6

const LINE_NUMBERS_ON = /:line-numbers(?:$| |=)/
const LINE_NUMBERS_OFF = /:no-line-numbers(?:$| )/

export function codeBlockLineCount(content: string): number {
    if (content === '') return 0
    const body = content.endsWith('\n') ? content.slice(0, -1) : content
    if (body === '') return 0
    return body.split('\n').length
}

/** 显式 :line-numbers / :no-line-numbers 优先，否则只给够长的代码块编号。 */
export function shouldNumberCodeBlock(content: string, info = ''): boolean {
    if (LINE_NUMBERS_OFF.test(info)) return false
    if (LINE_NUMBERS_ON.test(info)) return true
    return codeBlockLineCount(content) >= LINE_NUMBERS_MIN_LINES
}

/**
 * 在 VitePress 行号插件之前给够长的代码块补上 :line-numbers。
 * markdown.lineNumbers 保持 false，短代码块不会进 line-numbers-mode。
 */
function enableLongCodeBlockLineNumbers(md: MarkdownIt) {
    const fence = md.renderer.rules.fence
    md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const token = tokens[idx]
        const info = token.info ?? ''
        if (shouldNumberCodeBlock(token.content, info) && !LINE_NUMBERS_ON.test(info)) {
            token.info = `${info}:line-numbers`
        }
        return fence?.(tokens, idx, options, env, self) ?? ''
    }
}

export const markdownConfig: MarkdownOption = {
    lineNumbers: false,
    preConfig: enableLongCodeBlockLineNumbers,
    anchor: { slugify: (s: string) => s, permalink: false },
    config: (md) => {
        md.use(timeline)

        // 安全替换文本中的 Emoji：仅拦截 text token，绝不污染属性和标签
        const defaultTextRender = md.renderer.rules.text || ((tokens, idx) => tokens[idx].content)
        md.renderer.rules.text = (tokens, idx, options, env, self) => {
            const content = defaultTextRender(tokens, idx, options, env, self)
            const replaced = content.replace(EMOJI_REGEX, '<span class="emoji-box" v-pre>$1</span>')
            return replaced !== content ? replaced : content
        }

        // 图片渲染：懒加载 & 异步解码
        md.renderer.rules.image = (tokens, idx, options, env, self) => {
            const token = tokens[idx]
            token.attrSet('loading', 'lazy')
            token.attrSet('decoding', 'async')
            return self.renderToken(tokens, idx, options)
        }
    }
}