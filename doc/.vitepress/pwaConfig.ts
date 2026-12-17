// .vitepress/pwaConfig.ts
export const getPwaConfig = (base: string) => ({
    outDir: '.vitepress/dist',
    base: base,
    registerType: 'autoUpdate' as const,
    includeAssets: ['favicon.png', 'favicon-180x180.png', 'favicon-192x192.png'],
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
            { src: 'favicon-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'favicon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
            { src: 'favicon-180x180.png', sizes: '180x180', type: 'image/png' },
            { src: 'favicon-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
        screenshots: [
            { src: 'screenshot-wide.png', sizes: '1280x750', type: 'image/png', form_factor: 'wide' as const, label: 'Pixiv 书源 - 桌面版' },
            { src: 'screenshot-mobile.png', sizes: '390x760', type: 'image/png', form_factor: 'narrow' as const, label: 'Pixiv 书源 - 移动版' },
        ],
    },
    workbox: {
        globPatterns: ['**/*.{css,js,ico,woff2}'], // 只预缓存体积小且带哈希的脚本/样式与字体；图片走下方 runtimeCaching，避免首次安装下载几十 MB 图片
        navigateFallback: `${base}index.html`, // 确保 SPA 路由跳转正常（兼容非根 base）
        runtimeCaching: [
            {
                // 【新增】针对 HTML 页面使用 NetworkFirst 策略
                urlPattern: ({ request }) => request.destination === 'document',
                handler: 'NetworkFirst',
                options: {
                    cacheName: 'html-cache',
                    expiration: {
                        maxEntries: 10,
                        maxAgeSeconds: 60 * 60 * 24 // 24小时后过期
                    },
                    networkTimeoutSeconds: 5, // 5秒内没网才用缓存
                }
            },
            {
                // 静态资源保持缓存优先
                urlPattern: ({ request }) =>
                    request.destination === 'style' ||
                    request.destination === 'script' ||
                    request.destination === 'image',
                handler: 'StaleWhileRevalidate',
                options: {
                    cacheName: 'static-resources',
                }
            }
        ],
    },
})