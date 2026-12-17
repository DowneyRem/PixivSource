import type { LocaleKey, NavItem, SidebarItem, SidebarMulti } from './types'

export const BLOG = 'https://downeyrem.pages.dev/'

const collapseSlashes = (path: string) => path.replace(/\/{2,}/g, '/')

const isExternalOrAnchor = (path: string) =>
    /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path) || path.startsWith('#')

/**
 * 生成带语言前缀的站内链接，避免各语言手写前缀漏掉或拼错。
 * root -> /Download；zh-TW -> /zh-TW/Download；en -> /en/Download
 */
export const localeLink = (locale: LocaleKey) => {
    const prefix = locale === 'root' ? '' : `/${locale}`

    return (path: string) => {
        if (!path) return prefix || '/'
        if (isExternalOrAnchor(path)) return path

        const normalized = path.startsWith('/') ? path : `/${path}`
        if (normalized === '/') return prefix ? `${prefix}/` : '/'

        return collapseSlashes(`${prefix}${normalized}`)
    }
}

export const cloneSidebarItems = (items: SidebarItem[]): SidebarItem[] =>
    items.map((item) => ({
        ...item,
        ...(item.items ? { items: cloneSidebarItems(item.items) } : {}),
    }))

/**
 * 只去掉顶层分组标题开头的 Emoji，保持与其他语言/导航不同的原有展示效果。
 */
export const stripTopLevelEmoji = (items: SidebarItem[]): SidebarItem[] =>
    cloneSidebarItems(items).map((item) => ({
        ...item,
        text: item.text.replace(/^\p{Extended_Pictographic}\s*/u, ''),
    }))

export const mergeItemsByLink = (items: NavItem[]): NavItem[] => {
    const map = new Map<string, NavItem>()
    for (const item of items) {
        map.set(item.link ?? `text:${item.text}`, item)
    }
    return Array.from(map.values())
}

/**
 * 构建多路径 sidebar：
 * - 不修改传入对象，所有菜单项深拷贝，避免不同语言/不同路径间共享可变引用；
 * - 按 key 长度降序插入，配合 VitePress 的 stable sort，保证更具体的路径
 *   （如 /LegadoTips）优先于前缀路径（如 /Legado）被匹配。
 */
export const createSidebar = (
    defaultMenu: SidebarItem[],
    overrides: SidebarMulti = {}
): SidebarMulti => {
    const entries = Object.entries({ '/': defaultMenu, ...overrides })
        .sort(([a], [b]) => b.length - a.length)
        .map(([key, entry]) => {
            if (Array.isArray(entry)) {
                return [key, cloneSidebarItems(entry)] as const
            }
            return [
                key,
                {
                    ...entry,
                    items: cloneSidebarItems(entry.items),
                },
            ] as const
        })

    return Object.fromEntries(entries)
}
