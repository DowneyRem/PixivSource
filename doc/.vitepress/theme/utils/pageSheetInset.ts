// 总结页 .sheet 的横向内容盒。SummaryYear 和 SummaryIndex 用同一组宽度和左右留白。
export const PAGE_SHEET_MAX_WIDTH = 1080

export function pageSheetPadding(viewportWidth: number) {
    if (viewportWidth <= 640) return 16
    if (viewportWidth <= 900) return 28
    return 60
}

/** 友链相对整行容器的左右留白，对齐 sheet 去掉 padding 后的内容边。 */
export function pageSheetInset(containerWidth: number, viewportWidth: number) {
    const pad = pageSheetPadding(viewportWidth)
    const sheetWidth = Math.min(PAGE_SHEET_MAX_WIDTH, Math.max(containerWidth, 0))
    return Math.max((containerWidth - sheetWidth) / 2 + pad, 0)
}
