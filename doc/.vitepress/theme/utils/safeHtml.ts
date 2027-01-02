/**
 * 把一段 HTML 收成节点树，只留下白名单里的标签和属性。
 * 渲染走 Vue 的文本和元素节点，不把 HTML 字符串直接插进页面。
 */

export type SafeText = { kind: 'text', text: string }
export type SafeElement = {
    kind: 'el'
    tag: string
    attrs: Record<string, string>
    children: SafeNode[]
}
export type SafeNode = SafeText | SafeElement
export type SafeHtmlProfile = 'html' | 'svg'

const HTML_TAGS = new Set([
    'p', 'br', 'strong', 'b', 'em', 'i', 'del', 's', 'code', 'pre', 'blockquote',
    'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'img', 'hr',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span',
])

const SVG_TAGS: Record<string, string> = {
    svg: 'svg',
    g: 'g',
    path: 'path',
    circle: 'circle',
    rect: 'rect',
    line: 'line',
    polyline: 'polyline',
    polygon: 'polygon',
    ellipse: 'ellipse',
    title: 'title',
    defs: 'defs',
    lineargradient: 'linearGradient',
    radialgradient: 'radialGradient',
    stop: 'stop',
    clippath: 'clipPath',
}

const VOID_TAGS = new Set(['br', 'hr', 'img'])

const DROP_WITH_CHILDREN = new Set([
    'script', 'style', 'iframe', 'object', 'embed', 'foreignobject',
    'link', 'meta', 'base', 'textarea', 'noscript', 'template', 'math',
])

const HTML_ATTRS = new Set(['href', 'target', 'rel', 'style', 'src', 'alt', 'title', 'class', 'align'])

const SVG_ATTRS: Record<string, string> = {
    viewbox: 'viewBox',
    preserveaspectratio: 'preserveAspectRatio',
    xmlns: 'xmlns',
    fill: 'fill',
    stroke: 'stroke',
    'stroke-width': 'stroke-width',
    'stroke-linecap': 'stroke-linecap',
    'stroke-linejoin': 'stroke-linejoin',
    'stroke-miterlimit': 'stroke-miterlimit',
    'stroke-dasharray': 'stroke-dasharray',
    'stroke-dashoffset': 'stroke-dashoffset',
    'fill-rule': 'fill-rule',
    'clip-rule': 'clip-rule',
    'fill-opacity': 'fill-opacity',
    'stroke-opacity': 'stroke-opacity',
    opacity: 'opacity',
    d: 'd',
    cx: 'cx',
    cy: 'cy',
    r: 'r',
    rx: 'rx',
    ry: 'ry',
    x: 'x',
    y: 'y',
    x1: 'x1',
    y1: 'y1',
    x2: 'x2',
    y2: 'y2',
    width: 'width',
    height: 'height',
    points: 'points',
    transform: 'transform',
    class: 'class',
    id: 'id',
    offset: 'offset',
    'stop-color': 'stop-color',
    'stop-opacity': 'stop-opacity',
    gradientunits: 'gradientUnits',
    gradienttransform: 'gradientTransform',
    fx: 'fx',
    fy: 'fy',
    'clip-path': 'clip-path',
    role: 'role',
    'aria-hidden': 'aria-hidden',
    'aria-label': 'aria-label',
    focusable: 'focusable',
}

const NAMED_ENTITIES: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: '\u00a0',
}

type Frame = { tag: string, children: SafeNode[], flatten: boolean }

const decodeEntities = (value: string) => value.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (all, body: string) => {
    if (body[0] !== '#') return NAMED_ENTITIES[body] ?? all
    const code = body[1] === 'x' || body[1] === 'X'
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10)
    if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) return ''
    if (code <= 0x1f && code !== 0x09 && code !== 0x0a && code !== 0x0d) return ''
    return String.fromCodePoint(code)
})

const isDangerous = (value: string) => /[\u0000]/.test(value)
    || /javascript\s*:/i.test(value)
    || /expression\s*\(/i.test(value)
    || /-moz-binding/i.test(value)
    || /behavior\s*:/i.test(value)
    || /@import/i.test(value)
    || /url\s*\(\s*(?!#[A-Za-z0-9_.:-]+\s*\))/i.test(value)

const safeHref = (value: string) => {
    const trimmed = value.trim()
    if (!trimmed || trimmed.startsWith('//') || isDangerous(trimmed)) return null
    if (trimmed.startsWith('#') || trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
        return trimmed
    }
    try {
        const url = new URL(trimmed)
        if (url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:') return trimmed
    } catch {
        return null
    }
    return null
}

const safeImageSrc = (value: string) => {
    const href = safeHref(value)
    if (href) return href
    const trimmed = value.trim()
    if (/^data:image\/(?:png|jpe?g|gif|webp);/i.test(trimmed) && !isDangerous(trimmed)) return trimmed
    return null
}

const cleanAttr = (name: string, raw: string, profile: SafeHtmlProfile, tag: string): [string, string] | null => {
    const value = decodeEntities(raw).replace(/\u0000/g, '')
    if (isDangerous(value)) return null

    if (profile === 'svg') {
        const canonical = SVG_ATTRS[name.toLowerCase()]
        if (!canonical) return null
        if (canonical === 'xmlns' && value !== 'http://www.w3.org/2000/svg') return null
        if (canonical === 'class' && !/^[A-Za-z0-9 _:-]+$/.test(value)) return null
        return [canonical, value]
    }

    const lower = name.toLowerCase()
    if (!HTML_ATTRS.has(lower)) return null
    if (lower === 'href') {
        const href = safeHref(value)
        return href ? ['href', href] : null
    }
    if (lower === 'src') {
        const src = safeImageSrc(value)
        return src ? ['src', src] : null
    }
    if (lower === 'target') return /^_(?:blank|self|parent|top)$/.test(value) ? ['target', value] : null
    if (lower === 'rel') {
        const tokens = value.split(/\s+/).filter(Boolean)
        if (tokens.length === 0 || tokens.some((token) => !/^(?:noopener|noreferrer|nofollow|external)$/.test(token))) return null
        return ['rel', tokens.join(' ')]
    }
    if (lower === 'align') return /^(?:left|right|center|justify)$/i.test(value) ? ['align', value.toLowerCase()] : null
    if (lower === 'class') return /^[A-Za-z0-9 _:-]+$/.test(value) ? ['class', value] : null
    if ((lower === 'alt' || lower === 'title') && tag !== 'img' && tag !== 'a' && lower === 'alt') return null
    return [lower, value]
}

const parseAttrs = (source: string, profile: SafeHtmlProfile, tag: string) => {
    const attrs: Record<string, string> = {}
    const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
    for (const match of source.matchAll(pattern)) {
        const cleaned = cleanAttr(match[1], match[2] ?? match[3] ?? match[4] ?? '', profile, tag)
        if (cleaned) attrs[cleaned[0]] = cleaned[1]
    }
    return attrs
}

const findTagEnd = (html: string, from: number) => {
    let quote: '"' | "'" | null = null
    for (let i = from; i < html.length; i++) {
        const ch = html[i]
        if (quote) {
            if (ch === quote) quote = null
            continue
        }
        if (ch === '"' || ch === "'") {
            quote = ch
            continue
        }
        if (ch === '>') return i
    }
    return -1
}

const skipDropped = (html: string, from: number, tag: string) => {
    const lower = html.toLowerCase()
    const open = `<${tag}`
    const close = `</${tag}`
    let depth = 1
    let pos = from
    while (depth > 0 && pos < html.length) {
        const nextOpen = lower.indexOf(open, pos)
        const nextClose = lower.indexOf(close, pos)
        if (nextClose === -1) return html.length
        if (nextOpen !== -1 && nextOpen < nextClose) {
            depth += 1
            pos = nextOpen + open.length
            continue
        }
        depth -= 1
        const end = findTagEnd(html, nextClose)
        pos = end === -1 ? html.length : end + 1
    }
    return pos
}

const pushText = (frame: Frame, text: string) => {
    if (!text) return
    const last = frame.children[frame.children.length - 1]
    if (last?.kind === 'text') last.text += text
    else frame.children.push({ kind: 'text', text })
}

const resolveTag = (raw: string, profile: SafeHtmlProfile) => {
    const lower = raw.toLowerCase()
    if (profile === 'svg') {
        const tag = SVG_TAGS[lower]
        return tag ? { tag, keep: true } : { tag: lower, keep: false }
    }
    return { tag: lower, keep: HTML_TAGS.has(lower) }
}

export const parseSafeHtml = (html: string, profile: SafeHtmlProfile = 'html'): SafeNode[] => {
    const root: SafeNode[] = []
    const stack: Frame[] = [{ tag: '', children: root, flatten: false }]
    let i = 0

    while (i < html.length) {
        if (html[i] !== '<') {
            const next = html.indexOf('<', i)
            const end = next === -1 ? html.length : next
            pushText(stack[stack.length - 1], decodeEntities(html.slice(i, end)))
            i = end
            continue
        }

        if (html.startsWith('<!--', i)) {
            const end = html.indexOf('-->', i + 4)
            i = end === -1 ? html.length : end + 3
            continue
        }
        if (html.startsWith('<!', i) || html.startsWith('<?', i)) {
            const end = findTagEnd(html, i + 2)
            i = end === -1 ? html.length : end + 1
            continue
        }

        const closing = html.startsWith('</', i)
        const tagEnd = findTagEnd(html, i + 1)
        if (tagEnd === -1) {
            pushText(stack[stack.length - 1], decodeEntities(html.slice(i)))
            break
        }

        const rawBody = html.slice(i + (closing ? 2 : 1), tagEnd).trim()
        const selfClosing = !closing && /\/\s*$/.test(rawBody)
        const body = selfClosing ? rawBody.replace(/\/\s*$/, '').trim() : rawBody
        const nameEnd = body.search(/\s/)
        const rawName = nameEnd === -1 ? body : body.slice(0, nameEnd)
        const attrSrc = nameEnd === -1 ? '' : body.slice(nameEnd)
        i = tagEnd + 1
        if (!rawName) continue

        const resolved = resolveTag(rawName, profile)
        if (closing) {
            const wanted = resolved.tag.toLowerCase()
            let index = -1
            for (let frameIndex = stack.length - 1; frameIndex >= 1; frameIndex--) {
                if (stack[frameIndex].tag.toLowerCase() === wanted) {
                    index = frameIndex
                    break
                }
            }
            if (index <= 0) continue
            while (stack.length - 1 > index) {
                const frame = stack.pop()
                if (frame?.flatten) stack[stack.length - 1].children.push(...frame.children)
            }
            const frame = stack.pop()
            if (frame?.flatten) stack[stack.length - 1].children.push(...frame.children)
            continue
        }

        if (DROP_WITH_CHILDREN.has(resolved.tag)) {
            i = skipDropped(html, i, resolved.tag)
            continue
        }

        if (!resolved.keep) {
            if (!VOID_TAGS.has(resolved.tag) && !selfClosing) {
                stack.push({ tag: resolved.tag, children: [], flatten: true })
            }
            continue
        }

        const element: SafeElement = {
            kind: 'el',
            tag: resolved.tag,
            attrs: parseAttrs(attrSrc, profile, resolved.tag),
            children: [],
        }
        stack[stack.length - 1].children.push(element)
        if (!VOID_TAGS.has(resolved.tag) && !selfClosing) {
            stack.push({ tag: resolved.tag, children: element.children, flatten: false })
        }
    }

    while (stack.length > 1) {
        const frame = stack.pop()
        if (frame?.flatten) stack[stack.length - 1].children.push(...frame.children)
    }

    return root
}
