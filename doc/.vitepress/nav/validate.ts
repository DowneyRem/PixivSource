import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { LocaleKey, NavItem, Sidebar, SidebarItem } from './types'

const EXCLUDED_SOURCE_FILE = /^(?:Common.*\.md|ReadMe\.md)$/

const toPosix = (path: string) => path.replace(/\\/g, '/')
const collapseSlashes = (path: string) => path.replace(/\/{2,}/g, '/')

const isExternalOrAnchor = (link: string) =>
    /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(link) || link.startsWith('#')

const collectPagePaths = (locale: LocaleKey, sourceDir: string): Set<string> => {
    const srcRoot = join(process.cwd(), 'doc')
    const root = join(srcRoot, sourceDir)
    const pages = new Set<string>()

    if (!existsSync(root)) return pages

    const prefix = locale === 'root' ? '' : `/${locale}`

    const addPage = (url: string) => {
        const normalized = collapseSlashes(url)
        pages.add(normalized)
        if (normalized.length > 1 && normalized.endsWith('/')) {
            pages.add(normalized.slice(0, -1))
        } else if (normalized.length > 1) {
            pages.add(`${normalized}/`)
        }
    }

    const walk = (dir: string) => {
        for (const entry of readdirSync(dir).sort()) {
            const fullPath = join(dir, entry)
            if (statSync(fullPath).isDirectory()) {
                walk(fullPath)
                continue
            }
            if (!entry.endsWith('.md') || EXCLUDED_SOURCE_FILE.test(entry)) continue

            const rel = toPosix(relative(root, fullPath)).replace(/\.md$/, '')
            if (rel === 'index') {
                addPage(prefix ? `${prefix}/` : '/')
            } else if (rel.endsWith('/index')) {
                addPage(`${prefix}/${rel.slice(0, -'/index'.length)}/`)
            } else {
                addPage(`${prefix}/${rel}`)
            }
        }
    }

    walk(root)
    return pages
}

const normalizeLink = (rawLink: string, base?: string): string | null => {
    let link = rawLink.trim()
    if (!link || isExternalOrAnchor(link)) return null

    if (base) {
        link = `${base}${link}`
    } else if (!link.startsWith('/')) {
        throw new Error(`站内链接必须以 / 开头: ${rawLink}`)
    }

    link = link.replace(/[?#].*$/, '')
    return collapseSlashes(link.startsWith('/') ? link : `/${link}`)
}

const validateItems = (
    items: SidebarItem[],
    context: string,
    locale: LocaleKey,
    pages: Set<string>,
    base?: string,
    seenLinks = new Set<string>()
) => {
    if (!Array.isArray(items) || items.length === 0) {
        throw new Error(`[${locale}] ${context} 不能为空`)
    }

    for (const item of items) {
        if (!item || typeof item.text !== 'string') {
            throw new Error(`[${locale}] ${context} 存在无效菜单项`)
        }

        if (Array.isArray(item.items)) {
            if (item.items.length === 0) {
                throw new Error(`[${locale}] ${context} 存在空分组: ${item.text}`)
            }
            validateItems(item.items, `${context} > ${item.text}`, locale, pages, item.base ?? base, seenLinks)
            continue
        }

        if (!item.link) {
            throw new Error(`[${locale}] ${context} 菜单项缺少 link 或 items: ${item.text}`)
        }

        const normalized = normalizeLink(item.link, item.base ?? base)
        if (!normalized) continue

        if (seenLinks.has(normalized)) {
            throw new Error(`[${locale}] ${context} 存在重复链接: ${item.link}`)
        }
        seenLinks.add(normalized)

        if (locale !== 'root') {
            const prefix = `/${locale}`
            if (normalized !== prefix && normalized !== `${prefix}/` && !normalized.startsWith(`${prefix}/`)) {
                throw new Error(`[${locale}] ${context} 链接缺少语言前缀 ${prefix}: ${item.link}`)
            }
        }

        if (!pages.has(normalized)) {
            throw new Error(`[${locale}] ${context} 链接页面不存在: ${item.link} -> ${normalized}`)
        }
    }
}

const hasMatchingSidebarPage = (pages: Set<string>, key: string) => {
    if (pages.has(key)) return true
    const prefix = key.endsWith('/') ? key : `${key}/`
    for (const page of pages) {
        if (page.startsWith(prefix)) return true
    }
    return false
}

const validateSidebar = (sidebar: Sidebar, locale: LocaleKey, pages: Set<string>) => {
    if (Array.isArray(sidebar)) {
        validateItems(sidebar, 'sidebar', locale, pages)
        return
    }

    const entries = Object.entries(sidebar)
    if (entries.length === 0) {
        throw new Error(`[${locale}] sidebar 不能为空`)
    }

    for (const [key, entry] of entries) {
        if (!key.startsWith('/')) {
            throw new Error(`[${locale}] sidebar 路径必须以 / 开头: ${key}`)
        }

        const normalizedKey = collapseSlashes(key)
        if (normalizedKey !== '/' && !hasMatchingSidebarPage(pages, normalizedKey)) {
            throw new Error(`[${locale}] sidebar 路径没有对应页面: ${key}`)
        }

        const context = `sidebar[${key}]`
        if (Array.isArray(entry)) {
            validateItems(entry, context, locale, pages)
        } else {
            if (!entry || !Array.isArray(entry.items)) {
                throw new Error(`[${locale}] ${context} 缺少 items`)
            }
            validateItems(entry.items, context, locale, pages, entry.base)
        }
    }
}

/**
 * 校验指定语言的导航与侧边栏：
 * - 禁止空分组/空菜单；
 * - 禁止同一菜单内重复链接；
 * - 非默认语言链接必须带对应语言前缀；
 * - 站内链接必须指向该语言实际存在的页面。
 */
export const validateLocaleNavigation = (
    locale: LocaleKey,
    sourceDir: string,
    nav: NavItem[],
    sidebar: Sidebar
) => {
    const pages = collectPagePaths(locale, sourceDir)
    if (pages.size === 0) {
        throw new Error(`[${locale}] 未找到可校验页面（doc/${sourceDir}），请先执行简繁转换或检查目录`)
    }

    validateItems(nav, 'nav', locale, pages)
    validateSidebar(sidebar, locale, pages)
}
