export type FriendLinkItem = {
    name: string
    link: string
    icon?: string
    desc?: string
    lang?: string
}

export type FriendLinkGroup = {
    title: string
    anchor?: string
    items: FriendLinkItem[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

const readString = (value: unknown) => typeof value === 'string' ? value : undefined

export const readFriendGroups = (value: unknown): FriendLinkGroup[] => {
    if (!Array.isArray(value)) return []

    return value.flatMap((group) => {
        if (!isRecord(group) || !Array.isArray(group.items)) return []
        const title = readString(group.title)
        if (!title) return []

        const items = group.items.flatMap((item) => {
            if (!isRecord(item) || item.hide === true) return []
            const name = readString(item.name)
            const link = readString(item.link)
            if (!name || !link) return []
            const next: FriendLinkItem = { name, link }
            const icon = readString(item.icon)
            const desc = readString(item.desc)
            const lang = readString(item.lang)
            if (icon) next.icon = icon
            if (desc) next.desc = desc
            if (lang) next.lang = lang
            return [next]
        })
        if (items.length === 0) return []

        const anchor = readString(group.anchor)
        return [anchor ? { title, anchor, items } : { title, items }]
    })
}
