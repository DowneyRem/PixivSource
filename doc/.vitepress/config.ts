import { defineConfig } from "vitepress"
import { withPwa } from '@vite-pwa/vitepress'

// 导入拆分出的各个子配置文件
import { getPwaConfig } from './pwaConfig'
import { getHeadConfig, getTransformHead } from './headConfig'
import { localesConfig } from './localesConfig'
import { cnThemeConfig } from "./themeConfig"
import { markdownConfig } from './markdownConfig'
import { transformPageData } from './gitTime'
import { getBuildEndHook } from './buildEndConfig'
import { pageRoutesDevPlugin } from './pageRoutesDevPlugin'
import { pageSourceExclude, pageSourceRewrites } from './pageSource'
import { transformSitemapItems } from './sitemapConfig'


// ─── 环境与路径计算 ───
const isCF = process.env.CF_PAGES === '1' || process.env.PLATFORM === 'cloudflare'
const isGitHub = process.env.GITHUB_ACTIONS === 'true'

const BASE = isGitHub ? "/PixivSource/" : "/"
const CANONICAL_BASE = "https://pixivsource.pages.dev/"


export default withPwa(defineConfig({
    lang: "zh-CN",
    base: BASE,
    cleanUrls: true,
    // 排除规则和 rewrite 同时给开发服务器的 page-routes.json 用
    srcExclude: pageSourceExclude,
    ignoreDeadLinks: false,
    appearance: true,
    lastUpdated: true,

    head: getHeadConfig(BASE),
    rewrites: pageSourceRewrites,
    vite: {
        plugins: [pageRoutesDevPlugin()],
    },
    locales: localesConfig,
    markdown: markdownConfig,
    transformPageData,
    buildEnd: getBuildEndHook(isCF),
    transformHead: getTransformHead(isCF, isGitHub, CANONICAL_BASE),

    // 顶层全局通用主题配置
    themeConfig: {
        logo: `${BASE}favicon.png`,
        // siteTitle: false,   // 隐藏站点标题
        socialLinks: [
            { icon: "github", link: "https://github.com/DowneyRem/PixivSource" },
            { icon: "codeberg", link: "https://codeberg.org/DowneyRem/PixivSource" },
            { icon: "telegram", link: "https://t.me/PixivSource" },
        ],
        // footer: {
        //     copyright: `Copyright © 2025-${new Date().getFullYear()} <a href="https://github.com/DowneyRem/PixivSource">PixivSource</a> All rights reserved.`
        // },
        ...cnThemeConfig,
    },

    sitemap: {
        hostname: CANONICAL_BASE,
        lastmodDateOnly: true,
        xmlns: { news: false, xhtml: false, image: false },
        transformItems: transformSitemapItems
    },

    pwa: getPwaConfig(BASE)
}))