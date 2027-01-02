/** 站点的 srcExclude 和 rewrites。config 与开发服务器的路由扫描共用。 */
export const pageSourceExclude = [
    '**/*Common*.md',
    '**/*ReadMe*.md',
    '**/*README*.md',
    '**/*LICENSE*.md',
]

export const pageSourceRewrites: Record<string, string> = {
    'zh-CN/:path*': ':path*',
}
