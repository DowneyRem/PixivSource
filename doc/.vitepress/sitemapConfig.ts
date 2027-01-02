import { resolvePageRelativePath } from './docTimestamp'
import { getEffectiveTimestamp, isLastUpdatedDisabled, loadGitInfo } from './gitTime'

// 站点地图用 Git 时间做 lastmod，并去掉 xhtml:link，保留 Chrome 默认 XML 树视图
export async function transformSitemapItems<
    T extends { url: string; lastmod?: string | number | Date; links?: unknown }
>(items: T[]): Promise<T[]> {
    const { repoRoot, timestamps } = await loadGitInfo()

    return items.map(item => {
        const { links: _links, ...rest } = item
        const relativePath = resolvePageRelativePath(rest.url)

        if (!relativePath || isLastUpdatedDisabled(repoRoot, relativePath)) {
            return rest as T
        }

        const time = getEffectiveTimestamp(timestamps, relativePath, repoRoot)
        return (time ? { ...rest, lastmod: time } : rest) as T
    })
}
