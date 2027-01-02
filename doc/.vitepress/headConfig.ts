import type { HeadConfig } from 'vitepress'

export const GA_MEASUREMENT_ID = 'G-MJW9QDKTDH'

export const googleAnalyticsSnippet = (measurementId: string) => `
window.dataLayer = window.dataLayer || [];
window.gtag = function () { window.dataLayer.push(arguments); };
window.gtag('js', new Date());
window.gtag('config', '${measurementId}');
function loadGoogleAnalytics() {
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=${measurementId}';
    document.head.appendChild(script);
}
function scheduleGoogleAnalytics() {
    if (window.requestIdleCallback) window.requestIdleCallback(loadGoogleAnalytics, { timeout: 2000 });
    else loadGoogleAnalytics();
}
if (document.readyState === 'complete') scheduleGoogleAnalytics();
else window.addEventListener('load', scheduleGoogleAnalytics, { once: true });
`.trim()

export const getHeadConfig = (base: string): HeadConfig[] => [
    ['meta', { name: 'keywords', content: 'Pixiv 小说, Pixiv 阅读, Pixiv 书源, 阅读书源, Legado 书源, 开源阅读 Pixiv 书源, Pixiv 小说阅读器, 阅读3书源, Pixiv Source, Pixiv BookSource' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '64x64', href: `${base}favicon.png` }],
    ["link", { rel: "apple-touch-icon", sizes: '180x180', href: `${base}favicon-180x180.png` }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '192x192', href: `${base}favicon-192x192.png` }],
    // 国内经常连不上 Google。预连接，以及 head 里的 async 脚本，都会拖住 document load。
    // 先排队 page_view，等 load 之后再插入 gtag.js，连不上时页面本身已经可用。
    ['script', {}, googleAnalyticsSnippet(GA_MEASUREMENT_ID)],
]

export const getTransformHead = (isCF: boolean, isGitHub: boolean, canonicalBase: string) => {
    return ({ pageData }) => {
        const path = pageData.relativePath
            .replace(/index\.md$/, '')
            .replace(/\.md$/, '')

        const canonicalUrl = `${canonicalBase}${path}`
        const ogTitle = pageData.frontmatter.title ?? 'Pixiv 书源 - PixivSource'
        const ogDesc = pageData.frontmatter.description ?? '用 Legado 开源阅读 App，像看网文一样阅读 Pixiv 上的小说'
        const heads: HeadConfig[] = [
            ['link', { rel: 'canonical', href: canonicalUrl }],
            ['meta', { property: 'og:title', content: ogTitle }],
            ['meta', { property: 'og:description', content: ogDesc }],
        ]

        if (isGitHub && !isCF) {
            heads.push(
                ['meta', { 'http-equiv': 'refresh', content: `0; url=${canonicalUrl}` }],
                ['script', {}, `window.location.replace("${canonicalUrl}")`]
            )
        }
        return heads
    }
}