export type LocaleKey = 'root' | 'zh-TW' | 'en'

export interface NavItem {
    text: string
    link?: string
    items?: NavItem[]
    collapsed?: boolean
    base?: string
}

export interface SidebarItem extends NavItem {
    items?: SidebarItem[]
}

export interface SidebarGroup {
    base?: string
    items: SidebarItem[]
}

export type SidebarEntry = SidebarItem[] | SidebarGroup

export type SidebarMulti = Record<string, SidebarEntry>

export type Sidebar = SidebarItem[] | SidebarMulti
