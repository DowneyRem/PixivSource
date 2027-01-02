/** buildEnd 写出的页面路由表。404 页运行时读取，和 _redirects 同源。 */
export const pageRoutesFile = 'page-routes.json'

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
