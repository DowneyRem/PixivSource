import { createContentLoader } from 'vitepress'

export type SummaryLink = {
    label: string
    date?: string
    version?: string
    link: string | number
}

export type SummaryIndexData = {
    logo?: string
    heading?: string
    kicker?: string
    listTitle?: string
    items?: SummaryLink[]
}

export default createContentLoader('**/Summary/index.md', {
    transform(rawData) {
        const dataMap: Record<string, SummaryIndexData | undefined> = {}

        rawData.forEach((page) => {
            let lang = 'root'
            if (page.url.startsWith('/en/')) lang = 'en'
            else if (page.url.startsWith('/zh-TW/')) lang = 'zh-TW'

            dataMap[lang] = page.frontmatter.summaryIndex as SummaryIndexData | undefined
        })

        return dataMap
    }
})
