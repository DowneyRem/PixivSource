import { BLOG, cloneSidebarItems, createSidebar, localeLink, mergeItemsByLink } from './helpers'
import type { NavItem, SidebarItem, SidebarMulti } from './types'

const link = localeLink('root')

const homeMenu: SidebarItem = {
    text: '🏠 主页',
    link: link('/'),
}

// ── 常用工具 ──
const toolItems: SidebarItem[] = [
    { text: '⬇️ 下载阅读', link: link('/Download') },
    { text: '🚀 一键导入', link: link('/Import') },
]

const toolMenu: SidebarItem = {
    text: '📌 常用工具',
    items: toolItems,
}

const toolSidebar: SidebarItem = {
    text: '常用工具',
    collapsed: false,
    items: cloneSidebarItems(toolItems),
}

// ── 快速开始 / 书源指南 ──
const quickItems: SidebarItem[] = [
    { text: '✨ 臻享阅读', link: link('/BetterExperience') },
    { text: '⚡️ 快速开始', link: link('/QuickStart') },
    { text: '➕ 添加小说', link: link('/AddNovels') },
]

const quickSidebar: SidebarItem = {
    text: '快速开始',
    collapsed: false,
    items: cloneSidebarItems(quickItems),
}

const furryItems: SidebarItem[] = [
    { text: '🅿️ Pixiv 书源', link: link('/Pixiv') },
    { text: '🦊 Linpx 书源', link: link('/Linpx') },
    { text: '🐯 兽人小说站', link: link('/FurryNovel') },
]

const furrySidebar: SidebarItem = {
    text: '功能手册',
    collapsed: false,
    items: cloneSidebarItems(furryItems),
}

const sourceGuideItems = mergeItemsByLink([...quickItems, ...furryItems])

const sourceGuideMenu: SidebarItem = {
    text: '📚 书源指南',
    items: sourceGuideItems,
}

// ── Pixiv 书源 ──
const pixivItems: SidebarItem[] = [
    { text: '️🅿️ 功能手册 ', link: link('/Pixiv') },
    { text: '🆚 功能对比', link: link('/PixivComparison') },
    { text: '⚙️ 书源设置', link: link('/PixivSettings') },
]

const pixivSidebar: SidebarItem = {
    text: 'Pixiv 书源',
    collapsed: false,
    items: cloneSidebarItems(pixivItems),
}

// ── 阅读指南 ──
const legadoItems: SidebarItem[] = [
    { text: '📚 软件合集', link: link('/Legado') },
    { text: '🚀 导入书源', link: link('/ImportBookSource') },
    { text: '🚀 导入订阅', link: link('/ImportRssSource') },
    { text: '📌 使用技巧', link: link('/LegadoTips') },
    { text: '💾 备份恢复', link: link('/WebdavBackup') },
    { text: '☁️ 远程书籍', link: link('/RemoteBooks') },
    { text: '🛠️ 故障排查', link: link('/TroubleShoot') },
]

const legadoMenu: SidebarItem = {
    text: '📖 阅读指南',
    items: legadoItems,
}

const legadoSidebar: SidebarItem = {
    text: '阅读指南',
    items: cloneSidebarItems(legadoItems),
}

// ── 开发动态 / 打赏记录 ──
const updateLogItem: SidebarItem = {
    text: '📜 更新日志',
    link: link('/UpdateLog'),
}

const timeLineItem: SidebarItem = {
    text: '🚀 项目进展',
    link: link('/TimeLine'),
}

const beginningItem: SidebarItem = {
    text: '🌱 项目起源',
    link: link('/Beginning'),
}

const pixivWebApiItem: SidebarItem = {
    text: '🔌 Pixiv Api',
    link: link('/PixivWebApi'),
}

const teamItem: SidebarItem = {
    text: '👥 开发团队',
    link: link('/Team'),
}

const friendLinkItem: SidebarItem = {
    text: '🤝 友情链接',
    link: link('/FriendLink'),
}

const devItems: SidebarItem[] = [
    updateLogItem,
    timeLineItem,
    beginningItem,
    pixivWebApiItem,
    teamItem,
    friendLinkItem,
]

const devMenu: SidebarItem = {
    text: '🚧 开发动态',
    items: devItems,
}

const devSidebar: SidebarItem = {
    text: '开发动态',
    collapsed: true,
    items: cloneSidebarItems(devItems),
}

const supportItem: SidebarItem = {
    text: '☕ 支持开发',
    link: link('/Sponsor'),
}

const sponsorItems: SidebarItem[] = [
    supportItem,
    { text: '💵 打赏记录', link: `${BLOG}Sponsor` },
]

const sponsorSidebar: SidebarItem = {
    text: '打赏记录',
    collapsed: false,
    items: cloneSidebarItems(sponsorItems),
}

const logSidebar: SidebarItem = {
    text: '更新日志',
    base: '/UpdateLog/',
    collapsed: false,
    items: [
        { text: '📜 更新日志', link: '/' },
        { text: '📜 日志 2026', link: '2026' },
        { text: '📜 日志 2025', link: '2025' },
        { text: '📜 日志 2024', link: '2024' },
    ],
}

// ── 导航 ──
export const nav: NavItem[] = [
    homeMenu,
    toolMenu,
    sourceGuideMenu,
    legadoMenu,
    devMenu,
]

// ── 侧边栏 ──
const defaultSidebar: SidebarItem[] = [
    toolSidebar,
    quickSidebar,
    pixivSidebar,
    devSidebar,
    sponsorSidebar,
]

const linpxSidebar: SidebarItem[] = [
    toolSidebar,
    quickSidebar,
    furrySidebar,
    devSidebar,
    sponsorSidebar,
]

const generalSidebar: SidebarItem[] = [
    toolSidebar,
    legadoSidebar,
    devSidebar,
    sponsorSidebar,
]

const updateLogSidebar: SidebarItem[] = [
    toolSidebar,
    logSidebar,
    devSidebar,
    sponsorSidebar,
]

const sidebarOverrides: SidebarMulti = {
    '/Linpx': linpxSidebar,
    '/FurryNovel': linpxSidebar,
    '/UpdateLog/': updateLogSidebar,
}

for (const item of legadoItems) {
    if (item.link) sidebarOverrides[item.link] = generalSidebar
}

export const sidebar: SidebarMulti = createSidebar(defaultSidebar, sidebarOverrides)
