import { BLOG, cloneSidebarItems, createSidebar, localeLink } from './helpers'
import type { NavItem, SidebarItem, SidebarMulti } from './types'

const link = localeLink('zh-TW')

const homeMenu: SidebarItem = {
    text: '🏠 主頁',
    link: link('/'),
}

// ── 常用工具 ──
const toolItems: SidebarItem[] = [
    { text: '⬇️ 下載閱讀', link: link('/Download') },
    { text: '🚀 一鍵匯入', link: link('/Import') },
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

// ── 快速開始  ──
const quickItems: SidebarItem[] = [
    { text: '✨ 臻享閱讀', link: link('/BetterExperience') },
    { text: '⚡️️️ 快速開始', link: link('/QuickStart') },
    { text: '➕ 新增小說', link: link('/AddNovels') },
]

const quickSidebar: SidebarItem = {
    text: '快速開始',
    collapsed: false,
    items: cloneSidebarItems(quickItems),
}

// ── Pixiv 書源 ──
const pixivItems: SidebarItem[] = [
    { text: '🅿️ 功能手冊', link: link('/Pixiv') },
    { text: '🆚 功能對比', link: link('/PixivComparison') },
    { text: '⚙️ 書源設定', link: link('/PixivSettings') },
]

const pixivSidebar: SidebarItem = {
    text: 'Pixiv 書源',
    collapsed: false,
    items: cloneSidebarItems(pixivItems),
}

const sourceGuideItems: SidebarItem[] = [...quickItems, pixivItems[0]]

const sourceGuideMenu: SidebarItem = {
    text: '📚 書源指南',
    items: sourceGuideItems,
}

// ── 閱讀指南 ──
const legadoItems: SidebarItem[] = [
    { text: '📚 軟體合集', link: link('/Legado') },
    { text: '🚀 匯入書源', link: link('/ImportBookSource') },
    { text: '🚀 匯入訂閱', link: link('/ImportRssSource') },
    { text: '📌 使用技巧', link: link('/LegadoTips') },
    { text: '💾 備份恢復', link: link('/WebdavBackup') },
    { text: '☁️ 遠端書籍', link: link('/RemoteBooks') },
    { text: '🛠️ 故障排查', link: link('/TroubleShoot') },
]

const legadoMenu: SidebarItem = {
    text: '📖 閱讀指南',
    items: legadoItems,
}

const legadoSidebar: SidebarItem = {
    text: '📖 閱讀指南',
    items: cloneSidebarItems(legadoItems),
}

// ── 開發動態  ──
const devItems: SidebarItem[] = [
    { text: '📜 更新日誌', link: link('/UpdateLog') },
    { text: '🚀 項目進展', link: link('/TimeLine') },
    { text: '📅 年度總結', link: link('/Summary') },
    { text: '🌱 專案起源', link: link('/Beginning') },
    { text: '🔌 Pixiv Api', link: link('/PixivWebApi') },
    { text: '👥 開發團隊', link: link('/Team') },
    { text: '🤝 友情連結', link: link('/FriendLink') },
]

const supportItem: SidebarItem = {
    text: '☕ 支援開發',
    link: link('/Sponsor'),
}

const devMenu: SidebarItem = {
    text: '🚧 開發動態',
    items: [...devItems, supportItem],
}

const devSidebar: SidebarItem = {
    text: '開發動態',
    collapsed: true,
    items: cloneSidebarItems(devItems),
}

// ── 打賞記錄 ──
const sponsorItems: SidebarItem[] = [
    supportItem,
    { text: '💵 打賞記錄', link: `${BLOG}Sponsor` },
]

const sponsorSidebar: SidebarItem = {
    text: '打賞記錄',
    collapsed: false,
    items: cloneSidebarItems(sponsorItems),
}

// ── 更新日志 ──
const logSidebar: SidebarItem = {
    text: '更新日誌',
    base: link('/UpdateLog/'),
    collapsed: false,
    items: [
        { text: '📜 更新日誌', link: '/' },
        { text: '📜 日誌 2026', link: '2026' },
        { text: '📜 日誌 2025', link: '2025' },
        { text: '📜 日誌 2024', link: '2024' },
    ],
}

// ── 導航 ──
export const nav: NavItem[] = [
    homeMenu,
    toolMenu,
    sourceGuideMenu,
    legadoMenu,
    devMenu,
]

// ── 側邊欄 ──
const defaultSidebar: SidebarItem[] = [
    toolSidebar,
    quickSidebar,
    pixivSidebar,
    devSidebar,
    sponsorSidebar,
]

const legadoGuildSidebar: SidebarItem[] = [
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

const developSidebar: SidebarItem[] = [
    toolSidebar,
    devSidebar,
    sponsorSidebar,
]

// 阅读指南相关页面共用 legadoGuildSidebar
const sidebarOverrides: SidebarMulti = {
    [link('/UpdateLog/')]: updateLogSidebar,
}

// 阅读指南相关页面共用 legadoGuildSidebar
for (const item of legadoItems) {
    if (item.link) sidebarOverrides[item.link] = legadoGuildSidebar
}
// 开发相关页面共用 developSidebar
for (const item of devItems.slice(1)) {
    if (item.link) sidebarOverrides[item.link] = developSidebar
}

export const sidebar = createSidebar(defaultSidebar, sidebarOverrides)
