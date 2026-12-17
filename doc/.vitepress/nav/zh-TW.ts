import { BLOG, localeLink } from './helpers'
import type { NavItem, SidebarItem } from './types'

const link = localeLink('zh-TW')

export const nav: NavItem[] = [
    {
        text: '🏠 主頁',
        link: link('/'),
    },
    {
        text: '📌 常用工具',
        items: [
            { text: '⬇️ 下載閱讀', link: link('/Download') },
            { text: '🚀 一鍵匯入', link: link('/Import') },
        ],
    },
    {
        text: '📚 書源指南',
        items: [
            { text: '✨ 臻享閱讀', link: link('/BetterExperience') },
            { text: '⚡️️️ 快速開始', link: link('/QuickStart') },
            { text: '➕ 新增小說', link: link('/AddNovels') },
            { text: '🅿️ Pixiv 書源', link: link('/Pixiv') },
        ],
    },
    {
        text: '📖 閱讀指南',
        items: [
            { text: '📚 軟體合集', link: link('/Legado') },
            { text: '🚀 匯入書源', link: link('/ImportBookSource') },
            { text: '🚀 匯入訂閱', link: link('/ImportRssSource') },
            { text: '📌 使用技巧', link: link('/LegadoTips') },
            { text: '💾 備份恢復', link: link('/WebdavBackup') },
            { text: '☁️ 遠端書籍', link: link('/RemoteBooks') },
            { text: '🛠️ 故障排查', link: link('/TroubleShoot') },
        ],
    },
    {
        text: '🚧 開發動態',
        items: [
            { text: '📜 更新日誌', link: link('/UpdateLog') },
            { text: '👥 開發團隊', link: link('/Team') },
            { text: '🤝 友情連結', link: link('/FriendLink') },
            { text: '☕ 支援開發', link: link('/Sponsor') },
            { text: '✍️ 作者部落格', link: BLOG },
        ],
    },
]

export const sidebar: SidebarItem[] = [
    {
        text: '常用工具',
        collapsed: false,
        items: [
            { text: '⬇️ 下載閱讀', link: link('/Download') },
            { text: '🚀 一鍵匯入', link: link('/Import') },
        ],
    },
    {
        text: '快速開始',
        collapsed: false,
        items: [
            { text: '✨ 臻享閱讀', link: link('/BetterExperience') },
            { text: '⚡️️️ 快速開始', link: link('/QuickStart') },
            { text: '➕ 新增小說', link: link('/AddNovels') },
        ],
    },
    {
        text: 'Pixiv 書源',
        collapsed: false,
        items: [
            { text: '🅿️ 功能手冊', link: link('/Pixiv') },
            { text: '🆚 功能對比', link: link('/PixivComparison') },
            { text: '⚙️ 書源設定', link: link('/PixivSettings') },
        ],
    },
    {
        text: '通用教程',
        collapsed: true,
        items: [
            { text: '📚 軟體合集', link: link('/Legado') },
            { text: '🚀 匯入書源', link: link('/ImportBookSource') },
            { text: '🚀 匯入訂閱', link: link('/ImportRssSource') },
            { text: '📌 使用技巧', link: link('/LegadoTips') },
            { text: '💾 備份恢復', link: link('/WebdavBackup') },
            { text: '☁️ 遠端書籍', link: link('/RemoteBooks') },
            { text: '🛠️ 故障排查', link: link('/TroubleShoot') },
        ],
    },
    {
        text: '開發動態',
        collapsed: false,
        items: [
            { text: '📜 更新日誌', link: link('/UpdateLog') },
            { text: '🌱 專案起源', link: link('/Beginning') },
            { text: '👥 開發團隊', link: link('/Team') },
            { text: '🤝 友情連結', link: link('/FriendLink') },
        ],
    },
    {
        text: '打賞記錄',
        collapsed: false,
        items: [
            { text: '☕ 支援開發', link: link('/Sponsor') },
            { text: '💵 打賞記錄', link: `${BLOG}Sponsor` },
        ],
    },
]
