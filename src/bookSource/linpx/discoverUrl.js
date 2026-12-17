let settings = getFromCacheObject("linpxSettings")
if (!settings) settings = setDefaultSettings()

let li = []
let novel = [
    {"✍️ 签约": "https://api.linpx.ink/fav/user/cache?category=contracted&sort=updated"},
    {"🆕 最新": "https://api.linpx.ink/pixiv/novels/recent/cache?page={{page}}"},
    {"🔄 随便": "https://linpx.ink"},
    {"🆙 更新": "https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/linpx.json"},
]
let about = [
    {"📙 书源相关 📙": ""},
    {"🏠 主页": "https://pixivsource.pages.dev"},
    {"🔰 指南": "https://pixivsource.pages.dev/Linpx"},
    {"🐞 反馈": "https://github.com/DowneyRem/PixivSource/issues"},
    {"💰 打赏": "https://pixivsource.pages.dev/Sponsor"},
]

// 首页作者
let frontNovels = [{"🏠 首页作者 🏠": ""}]
if (settings.SHOW_FRONT) {
    let homeAuthors = getAjaxJson(urlUserContractedFront())
    homeAuthors.forEach(author => {
        frontNovels.push({[author.name]: urlUserDetailed(author.id)})
    })
}

// 兽人小说
let furryNovels = [{"🦊 兽人小说 🦊": ""}]
if (settings.SHOW_FURRY) {
    const MAX_AUTHORS = 10
    let furryAuthorMap = getFromCacheObject("furryAuthors")
    if (!furryAuthorMap) {
        let furryAuthors = (getAjaxJson(urlFurryAuthors())).authors
        furryAuthorMap = Object.fromEntries(
            Object.entries(furryAuthors).map(
                ([authorId, author]) => [author.name, authorId])
        )
        putInCacheObject("furryAuthors", furryAuthorMap)
    }
    const randomAuthors = Object.entries(furryAuthorMap)
        .sort(() => Math.random() - 0.5)
        .slice(0, MAX_AUTHORS)

    const randomObjects = randomAuthors.map(
        ([authorName, authorId]) => ({[authorName]: urlUserDetailed(authorId)})
    )
    furryNovels = furryNovels.concat(randomObjects)
}


// 添加发现
if (settings.SHOW_ADULT) li = li.concat(novel)
if (settings.SHOW_FRONT) li = li.concat(frontNovels)
if (settings.SHOW_FURRY) li = li.concat(furryNovels)
if (settings.SHOW_ABOUT) li = li.concat(about)

// 格式化发现地址
li.forEach(item => {
    item.title = Object.keys(item)[0]
    item.url = Object.values(item)[0]
    delete item[Object.keys(item)[0]]

    item.style = {}
    item.style.layout_flexGrow = 1
    item.style.layout_flexShrink = 1
    item.style.layout_alignSelf = "auto"
    item.style.layout_wrapBefore = "false"
    if (item.url === "") {
        item.style.layout_flexBasisPercent = 1
    } else {
        item.style.layout_flexBasisPercent = -1
    }
})
JSON.stringify(li)