export type GiscusFrontmatter = {
    layout?: unknown
    comment?: unknown
}

/**
 * 评论是否挂载。缺省开启。
 * 首页不挂。false、0、''、null 都关掉，挂载处和组件里共用这一次判断。
 */
export function shouldMountGiscus(frontmatter: GiscusFrontmatter): boolean {
    if (frontmatter.layout === 'home') return false
    const comment = frontmatter.comment
    return comment === undefined || Boolean(comment)
}
