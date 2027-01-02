type LocaleLike = { link?: unknown }

export const localePrefixesFromLocales = (locales: unknown) => {
    if (!locales || typeof locales !== 'object') return []

    const prefixes = new Set<string>()
    for (const locale of Object.values(locales as Record<string, LocaleLike>)) {
        const link = typeof locale.link === 'string' ? locale.link : ''
        const prefix = link.replace(/^\/+|\/+$/g, '')
        if (prefix) prefixes.add(prefix)
    }
    return [...prefixes].sort((a, b) => b.length - a.length)
}

export const stripLocalePrefix = (path: string, prefixes: readonly string[]) => {
    for (const prefix of prefixes) {
        if (path === `/${prefix}` || path.startsWith(`/${prefix}/`)) {
            return path.slice(prefix.length + 1) || '/'
        }
    }
    return path
}

export const toSimplifiedPath = (path: string, prefixes: readonly string[]) => {
    let simplified = stripLocalePrefix(path, prefixes)
    if (!simplified || simplified === '/') return '/'
    if (!simplified.startsWith('/')) simplified = '/' + simplified
    return simplified.replace(/\/+$/, '') || '/'
}

export const normalizeRoutePath = (path: string) => {
    let raw = path.split(/[?#]/)[0] || '/'
    try {
        raw = decodeURI(raw)
    } catch {
        // 非法百分号编码保持原样
    }
    const clean = raw
        .replace(/\/{2,}/g, '/')
        .replace(/(^|\/)index$/i, '$1')
        .replace(/\/+$/, '')
    return clean ? (clean.startsWith('/') ? clean : `/${clean}`) : '/'
}

/** 当前地址带语言前缀，且去掉前缀后的简体路由存在时，显示翻译中。 */
export const isTranslatingPage = (
    routePath: string,
    prefixes: readonly string[],
    routes: readonly string[],
) => {
    const translated = prefixes.some(prefix =>
        routePath === `/${prefix}` || routePath.startsWith(`/${prefix}/`)
    )
    if (!translated) return false

    const known = new Set(
        routes.map(normalizeRoutePath).filter(path => path !== '/404')
    )
    return known.has(normalizeRoutePath(toSimplifiedPath(routePath, prefixes)))
}
