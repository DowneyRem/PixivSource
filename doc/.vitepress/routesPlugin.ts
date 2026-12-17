import type { Plugin } from 'vite'

const VIRTUAL_ID = 'virtual:site-page-routes'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

type RouteConfig = {
    pages?: string[]
    rewrites?: {
        map?: Record<string, string | undefined>
    }
}

export const normalizePageRoute = (
    page: string,
    rewriteMap: Record<string, string | undefined> = {}
) => {
    const target = (rewriteMap[page] || page).replace(/^\/+/, '')
    const withoutExt = target.replace(/\.md$/i, '')
    const withoutIndex = withoutExt.replace(/(^|\/)index$/i, '$1')
    const normalized = `/${withoutIndex}`.replace(/\/{2,}/g, '/').replace(/\/+$/, '')
    return normalized || '/'
}

export const getPageRoutes = (config?: RouteConfig) => {
    const pages = config?.pages || []
    const rewriteMap = config?.rewrites?.map || {}
    return [...new Set(pages.map(page => normalizePageRoute(page, rewriteMap)))]
}

export const sitePageRoutesPlugin = (): Plugin => ({
    name: 'site-page-routes',
    resolveId(id) {
        if (id === VIRTUAL_ID) return RESOLVED_ID
    },
    load(id) {
        if (id !== RESOLVED_ID) return
        const config = (globalThis as typeof globalThis & {
            VITEPRESS_CONFIG?: RouteConfig
        }).VITEPRESS_CONFIG
        return `export default ${JSON.stringify(getPageRoutes(config))}`
    }
})