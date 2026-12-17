import { cloneSidebarItems, localeLink } from './helpers'
import type { NavItem, SidebarItem } from './types'

const link = localeLink('en')

const homeMenu: SidebarItem = {
    text: '🏠 Home',
    link: link('/'),
}

// ── Toolkit ──
const toolNavItems: SidebarItem[] = [
    { text: '⬇️ Download', link: link('/Download') },
    { text: '🚀 Import', link: link('/Import') },
]

const toolSidebarItems: SidebarItem[] = [
    { text: '⬇️ Download Apps', link: link('/Download') },
    { text: '🚀 One-Click Import', link: link('/Import') },
]

const toolMenu: SidebarItem = {
    text: '📌 Toolkit',
    items: toolNavItems,
}

const toolSidebar: SidebarItem = {
    text: '📌 Toolkit',
    items: cloneSidebarItems(toolSidebarItems),
}

// ── Source Guide ──
const sourceGuideItems: SidebarItem[] = [
    { text: '⚡️️️ Quick Start', link: link('/QuickStart') },
    { text: '➕ Add Novels', link: link('/AddNovels') },
]

const sourceGuideMenu: SidebarItem = {
    text: '📚 Source Guide',
    items: sourceGuideItems,
}

const sourceGuideSidebar: SidebarItem = {
    text: '📚 Source Guide',
    items: cloneSidebarItems(sourceGuideItems),
}

// ── Legado Guide ──
const legadoItems: SidebarItem[] = [
    { text: '💾 Webdav Backup', link: link('/WebdavBackup') },
    { text: '🛠️ Trouble Shoot', link: link('/TroubleShoot') },
]

const legadoMenu: SidebarItem = {
    text: '📖 Legado Guide',
    items: legadoItems,
}

const legadoSidebar: SidebarItem = {
    text: '📖 Legado Guide',
    items: cloneSidebarItems(legadoItems),
}

// ── Development / Sponsor ──
const updateLogItem: SidebarItem = {
    text: '📜 Updates',
    link: link('/UpdateLog'),
}

const teamItem: SidebarItem = {
    text: '👥 Dev Team',
    link: link('/Team'),
}

const friendLinkItem: SidebarItem = {
    text: '🤝 Friend Link',
    link: link('/FriendLink'),
}

const supportItem: SidebarItem = {
    text: '☕ Sponsor',
    link: link('/Sponsor'),
}

const devNavItems: SidebarItem[] = [
    updateLogItem,
    teamItem,
    friendLinkItem,
    supportItem,
]

const devSidebarItems: SidebarItem[] = [
    updateLogItem,
    teamItem,
    friendLinkItem,
]

const devMenu: SidebarItem = {
    text: '🚧 Development',
    items: devNavItems,
}

const devSidebar: SidebarItem = {
    text: '🚧 Development',
    items: cloneSidebarItems(devSidebarItems),
}

const sponsorItems: SidebarItem[] = [supportItem]

const sponsorSidebar: SidebarItem = {
    text: 'Sponsor',
    collapsed: false,
    items: cloneSidebarItems(sponsorItems),
}

// ── Navigation ──
export const nav: NavItem[] = [
    homeMenu,
    toolMenu,
    sourceGuideMenu,
    legadoMenu,
    devMenu,
]

// ── Sidebar ──
export const sidebar: SidebarItem[] = [
    toolSidebar,
    sourceGuideSidebar,
    legadoSidebar,
    devSidebar,
    sponsorSidebar,
]
