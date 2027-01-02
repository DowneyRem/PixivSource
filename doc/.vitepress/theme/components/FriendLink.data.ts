import { createContentLoader } from 'vitepress'
import { readFriendGroups, type FriendLinkGroup } from '../utils/friendLinkGroups.ts'

export default createContentLoader('**/FriendLink.md', {
    transform(rawData) {
        const dataMap: Record<string, FriendLinkGroup[]> = {
            root: [],
            en: [],
            'zh-TW': []
        }

        rawData.forEach((page) => {
            let lang = 'root'
            if (page.url.startsWith('/en/')) lang = 'en'
            else if (page.url.startsWith('/zh-TW/')) lang = 'zh-TW'

            dataMap[lang] = readFriendGroups(page.frontmatter.friendGroups)
        })

        return dataMap
    }
})
