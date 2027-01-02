import { relative, resolve } from 'node:path'
import { resolvePages, type Plugin, type UserConfig } from 'vitepress'
import { getPageRoutes, pageRoutesFile } from './routesPlugin.ts'

/** 和 config.ts 共用。开发时按这套规则扫描，路由才和构建用的页面一致。 */
export const pageSourceExclude = [
    '**/*Common*.md',
    '**/*ReadMe*.md',
    '**/*README*.md',
    '**/*LICENSE*.md',
]

export const pageSourceRewrites: Record<string, string> = {
    'zh-CN/:path*': ':path*',
}

const scanLogger = {
    info() {},
    warn(message: string) {
        console.warn(message)
    },
}

export const collectDevPageRoutes = async (
    srcDir: string,
    options: Pick<UserConfig, 'srcExclude' | 'rewrites'> = {}
) => {
    const resolved = await resolvePages(srcDir, {
        srcExclude: options.srcExclude ?? pageSourceExclude,
        rewrites: options.rewrites ?? pageSourceRewrites,
    } as UserConfig, scanLogger as never)
    return getPageRoutes(resolved).sort()
}

/** 开发服务器可能已经剥掉 base，两条都认。 */
export const isPageRoutesRequest = (url: string | undefined, base = '/') => {
    if (!url) return false
    const pathname = url.split('?')[0] || ''
    const prefix = base.endsWith('/') ? base.slice(0, -1) : base
    return pathname === `/${pageRoutesFile}` || pathname === `${prefix}/${pageRoutesFile}`
}

const isRouteSource = (file: string, srcDir: string) => {
    const rel = relative(resolve(srcDir), resolve(file))
    if (rel.startsWith('..') || rel === '') return false
    const normalized = rel.replace(/\\/g, '/')
    return normalized.endsWith('.md') || normalized.includes('.paths.')
}

/** 只在 dev 挂上。生产环境仍由 buildEnd 扫描 HTML 写出 page-routes.json。 */
export function pageRoutesDevPlugin(): Plugin {
    return {
        name: 'pixiv-page-routes',
        apply: 'serve',
        configureServer(server) {
            const srcDir = server.config.root
            let pending: Promise<string> | null = null

            const load = () => {
                pending ??= collectDevPageRoutes(srcDir)
                    .then(routes => `${JSON.stringify(routes)}\n`)
                    .catch(error => {
                        pending = null
                        throw error
                    })
                return pending
            }

            const invalidate = (file: string) => {
                if (isRouteSource(file, srcDir)) pending = null
            }

            server.watcher.on('add', invalidate)
            server.watcher.on('unlink', invalidate)
            void load().catch(() => {})

            server.middlewares.use(async (req, res, next) => {
                if (!isPageRoutesRequest(req.url, server.config.base)) {
                    next()
                    return
                }
                try {
                    const body = await load()
                    res.statusCode = 200
                    res.setHeader('Content-Type', 'application/json; charset=utf-8')
                    res.setHeader('Cache-Control', 'no-store')
                    res.end(body)
                } catch (error) {
                    next(error instanceof Error ? error : new Error(String(error)))
                }
            })
        },
    }
}
