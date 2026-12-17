import { BLOG, createSidebar, localeLink, mergeItemsByLink, stripTopLevelEmoji } from './helpers'
import type { NavItem, SidebarItem, SidebarMulti } from './types'

const link = localeLink('root')

const homeMenu: SidebarItem = {
    text: '🏠 主页',
    link: link('/'),
}

const toolMenu: SidebarItem = {
    text: '📌 常用工具',
    collapsed: false,
    items: [
        { text: '⬇️ 下载阅读', link: link('/Download') },
        { text: '🚀 一键导入', link: link('/Import') },
    ],
}

const quickMenu: SidebarItem = {
    text: '⚡️ 快速开始',
    collapsed: false,
    items: [
        { text: '✨ 臻享阅读', link: link('/BetterExperience') },
        { text: '⚡️ 快速开始', link: link('/QuickStart') },
        { text: '➕ 添加小说', link: link('/AddNovels') },
    ],
}

const pixivMenu: SidebarItem = {
    text: '🅿️ Pixiv 书源',
    collapsed: false,
    items: [
        { text: '️🅿️ 功能手册 ', link: link('/Pixiv') },
        { text: '🆚 功能对比', link: link('/PixivComparison') },
        { text: '⚙️ 书源设置', link: link('/PixivSettings') },
    ],
}

const furryMenu: SidebarItem = {
    text: '📚 功能手册',
    collapsed: false,
    items: [
        { text: '🅿️ Pixiv 书源', link: link('/Pixiv') },
        { text: '🦊 Linpx 书源', link: link('/Linpx') },
        { text: '🐯 兽人小说站', link: link('/FurryNovel') },
    ],
}

const legadoMenu: SidebarItem = {
    text: '📖 阅读指南',
    items: [
        { text: '📚 软件合集', link: link('/Legado') },
        { text: '🚀 导入书源', link: link('/ImportBookSource') },
        { text: '🚀 导入订阅', link: link('/ImportRssSource') },
        { text: '📌 使用技巧', link: link('/LegadoTips') },
        { text: '💾 备份恢复', link: link('/WebdavBackup') },
        { text: '☁️ 远程书籍', link: link('/RemoteBooks') },
        { text: '🛠️ 故障排查', link: link('/TroubleShoot') },
    ],
}

const devMenu: SidebarItem = {
    text: '🚧 开发动态',
    collapsed: true,
    items: [
        { text: '📜 更新日志', link: link('/UpdateLog') },
        { text: '🚀 项目进展', link: link('/TimeLine') },
        { text: '🌱 项目起源', link: link('/Beginning') },
        { text: '🔌 Pixiv Api', link: link('/PixivWebApi') },
        { text: '👥 开发团队', link: link('/Team') },
        { text: '🤝 友情链接', link: link('/FriendLink') },
    ],
}

const sponsorMenu: SidebarItem = {
    text: '💵 打赏记录',
    collapsed: false,
    items: [
        { text: '☕ 支持开发', link: link('/Sponsor') },
        { text: '💵 打赏记录', link: `${BLOG}Sponsor` },
    ],
}

const logMenu: SidebarItem = {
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

const newMenu: SidebarItem = {
    text: '📚 书源指南',
    collapsed: false,
    items: mergeItemsByLink([...(quickMenu.items ?? []), ...(furryMenu.items ?? [])]),
}

const defaultMenu: SidebarItem[] = [toolMenu, quickMenu, pixivMenu, devMenu, sponsorMenu]
const linpxMenu: SidebarItem[] = [toolMenu, quickMenu, furryMenu, devMenu, sponsorMenu]
const generalMenu: SidebarItem[] = [toolMenu, legadoMenu, devMenu, sponsorMenu]
const updateLogMenu: SidebarItem[] = [toolMenu, logMenu, devMenu, sponsorMenu]

const sidebarOverrides: SidebarMulti = {
    '/Linpx': linpxMenu,
    '/FurryNovel': linpxMenu,
    '/UpdateLog/': updateLogMenu,
}

for (const item of legadoMenu.items ?? []) {
    if (item.link) sidebarOverrides[item.link] = generalMenu
}

const stripEmoji = (menu: SidebarItem[]) => stripTopLevelEmoji(menu)
const strippedOverrides: SidebarMulti = {}
for (const [key, menu] of Object.entries(sidebarOverrides)) {
    if (Array.isArray(menu)) {
        strippedOverrides[key] = stripEmoji(menu)
    } else {
        strippedOverrides[key] = { ...menu, items: stripEmoji(menu.items) }
    }
}

export const nav: NavItem[] = [homeMenu, toolMenu, newMenu, legadoMenu, devMenu]

export const sidebar: SidebarMulti = createSidebar(stripEmoji(defaultMenu), strippedOverrides)
