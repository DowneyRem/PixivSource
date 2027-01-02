import type { DefaultTheme } from 'vitepress'

const outlineLevel: [number, number] = [2, 3]
const editLinkPattern = 'https://github.com/DowneyRem/PixivSource/blob/main/doc/:path'

const localSearch = (
    buttonText: string,
    buttonAriaLabel: string,
    noResultsText: string,
    resetButtonTitle: string,
    selectText: string,
    navigateText: string,
    closeText: string,
): DefaultTheme.Config['search'] => ({
    provider: 'local',
    options: {
        translations: {
            button: { buttonText, buttonAriaLabel },
            modal: {
                noResultsText,
                resetButtonTitle,
                footer: { selectText, navigateText, closeText },
            },
        },
    },
})

export const cnThemeConfig: DefaultTheme.Config = {
    lightModeSwitchTitle: '浅色模式',
    darkModeSwitchLabel: '深色模式',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    outline: {
        level: outlineLevel,
        label: '本页目录',
    },
    editLink: {
        pattern: editLinkPattern,
        text: '在 GitHub 上编辑本文',
    },
    lastUpdated: { text: '上次更新' },
    docFooter: {
        prev: '上一页',
        next: '下一页',
    },
    search: localSearch('搜索文档', '搜索文档', '无法找到相关结果', '清除查询条件', '选择', '切换', '关闭'),
}

export const twThemeConfig: DefaultTheme.Config = {
    lightModeSwitchTitle: '淺色模式',
    darkModeSwitchLabel: '深色模式',
    sidebarMenuLabel: '選單',
    returnToTopLabel: '回到頂部',
    outline: {
        level: outlineLevel,
        label: '本頁目錄',
    },
    editLink: {
        pattern: editLinkPattern,
        text: '在 GitHub 上編輯本文',
    },
    lastUpdated: { text: '上次更新時間' },
    docFooter: {
        prev: '上一頁',
        next: '下一頁',
    },
    search: localSearch('搜尋文件', '搜尋文件', '找不到相關結果', '清除搜尋條件', '選擇', '切換', '關閉'),
}

export const enThemeConfig: DefaultTheme.Config = {
    lightModeSwitchTitle: 'Light Mode',
    darkModeSwitchLabel: 'Dark Mode',
    sidebarMenuLabel: 'Menu',
    returnToTopLabel: 'Top',
    outline: {
        level: outlineLevel,
        label: 'Catalog',
    },
    editLink: {
        pattern: editLinkPattern,
        text: 'Edit on GitHub',
    },
    lastUpdated: { text: 'Last Updated' },
    docFooter: {
        prev: 'Previous',
        next: 'Next',
    },
    search: localSearch('Search Document', 'Search Document', 'No Result', 'Clear', 'Select', 'Switch', 'Close'),
}
