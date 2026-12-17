import { BLOG, cloneSidebarItems, localeLink } from './helpers'
import type { NavItem, SidebarItem } from './types'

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

// ── 快速開始 / 書源指南 ──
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

const pixivNavItem: SidebarItem = {
    text: '🅿️ Pixiv 書源',
    link: link('/Pixiv'),
}

const sourceGuideItems: SidebarItem[] = [...quickItems, pixivNavItem]

const sourceGuideMenu: SidebarItem = {
    text: '📚 書源指南',
    items: sourceGuideItems,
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
    text: '通用教程',
    collapsed: true,
    items: cloneSidebarItems(legadoItems),
}

// ── 開發動態 / 打賞記錄 ──
const updateLogItem: SidebarItem = {
    text: '📜 更新日誌',
    link: link('/UpdateLog'),
}

const beginningItem: SidebarItem = {
    text: '🌱 專案起源',
    link: link('/Beginning'),
}

const teamItem: SidebarItem = {
    text: '👥 開發團隊',
    link: link('/Team'),
}

const friendLinkItem: SidebarItem = {
    text: '🤝 友情連結',
    link: link('/FriendLink'),
}

const supportItem: SidebarItem = {
    text: '☕ 支援開發',
    link: link('/Sponsor'),
}

const blogItem: SidebarItem = {
    text: '✍️ 作者部落格',
    link: BLOG,
}

const devNavItems: SidebarItem[] = [
    updateLogItem,
    teamItem,
    friendLinkItem,
    supportItem,
    blogItem,
]

const devSidebarItems: SidebarItem[] = [
    updateLogItem,
    beginningItem,
    teamItem,
    friendLinkItem,
]

const devMenu: SidebarItem = {
    text: '🚧 開發動態',
    items: devNavItems,
}

const devSidebar: SidebarItem = {
    text: '開發動態',
    collapsed: false,
    items: cloneSidebarItems(devSidebarItems),
}

const sponsorItems: SidebarItem[] = [
    supportItem,
    { text: '💵 打賞記錄', link: `${BLOG}Sponsor` },
]

const sponsorSidebar: SidebarItem = {
    text: '打賞記錄',
    collapsed: false,
    items: cloneSidebarItems(sponsorItems),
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
export const sidebar: SidebarItem[] = [
    toolSidebar,
    quickSidebar,
    pixivSidebar,
    legadoSidebar,
    devSidebar,
    sponsorSidebar,
]
