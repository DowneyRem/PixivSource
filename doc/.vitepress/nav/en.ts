import { localeLink } from './helpers'
import type { NavItem, SidebarItem } from './types'

const link = localeLink('en')

export const nav: NavItem[] = [
    {
        text: '🏠 Home',
        link: link('/'),
    },
    {
        text: '📌 Toolkit',
        items: [
            { text: '⬇️ Download', link: link('/Download') },
            { text: '🚀 Import', link: link('/Import') },
        ],
    },
    {
        text: '📚 Source Guide',
        items: [
            { text: '⚡️️️ Quick Start', link: link('/QuickStart') },
            { text: '➕ Add Novels', link: link('/AddNovels') },
        ],
    },
    {
        text: '📖 Legado Guide',
        items: [
            { text: '💾 Webdav Backup', link: link('/WebdavBackup') },
            { text: '🛠️ Trouble Shoot', link: link('/TroubleShoot') },
        ],
    },
    {
        text: '🚧 Development',
        items: [
            { text: '📜 Updates', link: link('/UpdateLog') },
            { text: '👥 Dev Team', link: link('/Team') },
            { text: '🤝 Friend Link', link: link('/FriendLink') },
            { text: '☕ Sponsor', link: link('/Sponsor') },
        ],
    },
]

export const sidebar: SidebarItem[] = [
    {
        text: '📌 Toolkit',
        items: [
            { text: '⬇️ Download Apps', link: link('/Download') },
            { text: '🚀 One-Click Import', link: link('/Import') },
        ],
    },
    {
        text: '📚 Source Guide',
        items: [
            { text: '⚡️️️ Quick Start', link: link('/QuickStart') },
            { text: '➕ Add Novels', link: link('/AddNovels') },
        ],
    },
    {
        text: '📖 Legado Guide',
        items: [
            { text: '💾 Webdav Backup', link: link('/WebdavBackup') },
            { text: '🛠️ Trouble Shoot', link: link('/TroubleShoot') },
        ],
    },
    {
        text: '🚧 Development',
        items: [
            { text: '📜 Updates', link: link('/UpdateLog') },
            { text: '👥 Dev Team', link: link('/Team') },
            { text: '🤝 Friend Link', link: link('/FriendLink') },
        ],
    },
    {
        text: 'Sponsor',
        collapsed: false,
        items: [
            { text: '☕ Sponsor', link: link('/Sponsor') },
        ],
    },
]
