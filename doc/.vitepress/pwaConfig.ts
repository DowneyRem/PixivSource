// .vitepress/pwaConfig.ts
export const getPwaConfig = (base: string) => {
    // 确保 base 以 / 结尾，方便拼接
    const normalizedBase = base.endsWith('/') ? base : `${base}/`

    const withBase = (path: string) => {
        // 已经是绝对路径或外部链接则原样返回
        if (path.startsWith('http') || path.startsWith('/')) return path
        return `${normalizedBase}${path}`
    }

    return {
        outDir: '.vitepress/dist',
        base: base,
        registerType: 'prompt' as const,
        // 注册由 PwaUpdatePrompt.vue 中的 useRegisterSW 负责，禁止插件再向 HTML 注入注册脚本
        injectRegister: false as const,
        // 公共头部使用的静态图标；manifest.icons 会由 includeManifestIcons 自动加入预缓存
        includeAssets: [
            'favicon.png',
            'favicon-180x180.png',
            'favicon-192x192.png',
            'favicon-512x512.png',
            'screenshot-wide.png',
            'screenshot-mobile.png',
        ],
        includeManifestIcons: true,
        manifest: {
            name: 'Pixiv 书源',
            short_name: 'PixivSource',
            description: '开源阅读3.0 的 Pixiv 书源 教程网站',
            lang: 'zh-CN',
            theme_color: '#009ff7',
            background_color: '#ffffff',
            display: 'standalone' as const,
            start_url: base,
            scope: base,
            icons: [
                {
                    src: withBase('favicon-192x192.png'),
                    sizes: '192x192',
                    type: 'image/png',
                    purpose: 'any maskable',
                },
                {
                    src: withBase('favicon-512x512.png'),
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any maskable',
                },
            ],
            screenshots: [
                {
                    src: withBase('screenshot-wide.png'),
                    sizes: '1280x750',
                    type: 'image/png',
                    form_factor: 'wide' as const,
                    label: 'Pixiv 书源 - 桌面版',
                },
                {
                    src: withBase('screenshot-mobile.png'),
                    sizes: '390x760',
                    type: 'image/png',
                    form_factor: 'narrow' as const,
                    label: 'Pixiv 书源 - 移动版',
                },
            ],
        },
        generateSW: {
            globPatterns: ['**/*.{css,js,ico,woff2}'], // 只预缓存体积小且带哈希的脚本/样式与字体；图片走下方 runtimeCaching，避免首次安装下载几十 MB 图片
            runtimeCaching: [
                {
                    // 在线时一直等网络，返回源站最新 HTML，并更新下面的离线副本。
                    // 只有 fetch 失败（离线、DNS、连接被重置）才读这份副本。
                    // 不要加 networkTimeoutSeconds：超时回退会在慢网上直接给出旧文档，
                    // 和 _headers 的 HTML no-store 对着干。
                    urlPattern: ({ request }) => request.destination === 'document',
                    handler: 'NetworkFirst',
                    options: {
                        cacheName: 'html-offline',
                        expiration: {
                            maxEntries: 10,
                            maxAgeSeconds: 60 * 60 * 24, // 离线副本保留 24 小时，不是在线新鲜度
                        },
                        cacheableResponse: {
                            statuses: [200],
                        },
                    },
                },
                {
                    // 仅缓存同源的样式、脚本和图片，避免把跨域不透明响应写入缓存
                    urlPattern: ({ request, sameOrigin }) =>
                        sameOrigin &&
                        (request.destination === 'style' ||
                            request.destination === 'script' ||
                            request.destination === 'image'),
                    handler: 'StaleWhileRevalidate',
                    options: {
                        cacheName: 'static-resources',
                        expiration: {
                            maxEntries: 80,
                            maxAgeSeconds: 60 * 60 * 24 * 30, // 30 天后过期
                        },
                    },
                },
            ],
        },
    }
}