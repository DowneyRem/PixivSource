let settings = getFromCacheObject("pixivSettings")
if (!settings) settings = setDefaultSettings()
let environment = getFromCacheObject("pixivEnvironment")
const BOOK = typeof book !== 'undefined' && !!book
let number = { 1:"1️⃣", 2:"2️⃣", 3:"3️⃣", 4:"4️⃣", 5:"5️⃣" }

let source = [
    {"🅿️ 登录账号": "login()" },
    {"⚙️ 账号设置": "startPixivSettings()" },
    {"🔙 退出账号": "logout()" },

    {"🆙 更新书源": "updateSource()" },
    {"🔰 功能手册": "startGithubReadme()" },
    {"🐞 反馈问题": "startGithubIssue()" },
]
let settingBase = []
if (BOOK) {
    settingBase = [
        {"👀 🚫 书源菜单": `editSettings('SHOW_SETTINGS2')` },
        {"👀 🚫 发现菜单": `editSettings('SHOW_DISCOVER2')` },
        {"🔰 功能手册": "startGithubReadme()" },

        {"🔢 🚫 章节编号": "editSettings('ADD_CHAPTER_INDEX')" },
        {"❤️ 🚫 自动收藏": "editSettings('AUTO_LIKE_NOVELS')" },
        {"🐞 🚫 调试模式": "editSettings('DEBUG')" },
    ]
} else {
    settingBase = [
        {"🔀 切换表情": "editSettings('SWITCH_EMOJI')" },
        {"⏩ 🚫 快速模式": "editSettings('FAST')" },
        {"🐞 🚫 调试模式": "editSettings('DEBUG')" },

        {"💾 备份恢复": "backupRestore()" },
        {"👀 🚫 书源菜单": `editSettings('SHOW_SETTINGS')` },
        {"👀 🚫 发现菜单": `editSettings('SHOW_DISCOVER')` },
    ]
}

let getNovelId = () => {
    try { return chapter.url.match(/novel\/(\d+)/)[1] } catch(e) {}
    try { return chapter.url.match(/\d+/)[0] } catch(e) {}
    return 0
}
let getNovelData = (novelId) => {
    try { return getFromCacheObject(urlNovelDetailed(novelId)).body } catch(e) {}
    try { return getAjaxJson(urlNovelDetailed(novelId)).body } catch(e) {}
    return {}
}
// 按状态二选一：status 为真取 onItem，否则取 offItem
let pickItem = (status, onItem, offItem) => status ? onItem : offItem
// let pickItem = (status, onItem, offItem) => {
//     // SWITCH_EMOJI === true 为按钮模式显示点击后的动作，false 为开关模式显示当前状态
//     if (!settings.SWITCH_EMOJI) status = !status
//     return status ? onItem : offItem
// }


let novelData = {}
let novel = [{"章节名称": "text"}]
if (BOOK) {
    novelData = getNovelData(getNovelId())
    let isBookmarkPublic = novelData.isBookmarkPublic
    if (isBookmarkPublic === undefined) isBookmarkPublic = novelData.bookmarkData?.private === false

    let isWatched = novelData.isWatched
    if (isWatched === undefined) isWatched = novelData.seriesNavData?.isWatched
    if (isWatched === undefined) {
        let seriesId = novelData.seriesNavData?.seriesId || novelData?.seriesId
        if (seriesId) isWatched = getAjaxJson(urlSeriesDetailed(seriesId)).body.isWatched
    }

    let isFollowed = novelData.isFollowed
    if (isFollowed === undefined) isFollowed = getAjaxJson(urlUserDetailed(novelData.userId)).body.isFollowed
    let isBlocked = getFromCacheMap("blockAuthorMap").has(String(novelData.userId))

    novel = novel.concat([
        pickItem(isBookmarkPublic,
            {"㊙️ 私密收藏": "novelBookmarkAdd(1)"},
            {"❤️ 公开收藏": "novelBookmarkAdd(0)"}),
        pickItem(isWatched,
            {"🚫 取消追更": "seriesUnWatch()"},
            {"📃 追更系列": "seriesWatch()"}),

        {"❤️ 收藏系列": "novelsBookmarkAdd()"},
        {"🖤 取消收藏": "novelsBookmarkDelete()"},

        pickItem(isFollowed,
            {"🚫 取关作者": "userUnFollow()"},
            {"⭐️ 关注作者": "userFollow()"}),
        pickItem(isBlocked,
            {"✅ 取消屏蔽": "userBlock()"},
            {"🚫 屏蔽作者": "userBlock()"}),
    ])
}

if (BOOK && settings.SHOW_QUESTION) {
    let pixivUid = String(getFromCache("pixivUid"))
    let showChoices = novelData.pollData && pixivUid !== novelData.userId && !novelData.pollData.selectedValue
    if (settings.DEBUG) showChoices = !!novelData.pollData
    if (showChoices) {
        let choices = [{"问卷调查": "text"}]

        novelData.pollData.choices.forEach((choice, i) => {
            let emoji = number[i + 1]
            let key = `${emoji} 投票选项`
            let value = `novelPollAnswer(${i + 1})`
            choices.push({ [key] : value })
        })
        novel = novel.concat(choices)
    }
}

let comment = [
    {"文本框": "text" },
    {"✅ 发送评论": "novelCommentAdd()" },
    {"🗑️ 删除评论": "novelCommentDelete()" },
    {"🔄 刷新本章": "cleanCache()" },

    {"🚫 添加屏蔽": "blockAddFactory()" },
    {"⭕️ 删除屏蔽": "blockDeleteFactory()" },
    {"👀 查看屏蔽": "blockShowFactory()" },

    {"📌 喜欢标签": "likeTagsAdd()" },
    {"🗑️ 删除标签": "likeTagsDelete()" },
    {"👀 查看标签": "likeTagsShow()" },

    {"❤️ 他人收藏": "likeAuthorsAdd()" },
    {"🖤 取消收藏": "likeAuthorsDelete()" },
    {"👀 查看收藏": "likeAuthorsShow()" },
]

let setting = [
    {"书源设置": "text" },
    {"⚙️ 当前设置": "showSettings()" },
    {"🔧 默认设置": "setDefaultSettingsLoginUrl()" },
    {"📚 🚫 整合系列": "editSettings('COMBINE_NOVELS')" },

    {"👤 🚫 搜索作者": "editSettings('SEARCH_AUTHOR')" },
    {"🀄 🚫 繁简通搜": "editSettings('CONVERT_CHINESE')" },
    {"📖 🚫 更多简介": "editSettings('MORE_INFORMATION')" },

    {"🔢 🚫 章节编号": "editSettings('ADD_CHAPTER_INDEX')" },
    {"📅 🚫 更新时间": "editSettings('SHOW_UPDATE_TIME')" },
    {"🔗 🚫 原始链接": "editSettings('SHOW_ORIGINAL_LINK')" },

    {"📄 🚫 显示描述": "editSettings('SHOW_CAPTIONS')" },
    {"🖼️ 🚫 显示插图": "editSettings('SHOW_PICTURES')" },
    {"✅ 🚫 显示投票": "editSettings('SHOW_QUESTION')" },

    {"💬 🚫 显示评论": "editSettings('SHOW_COMMENTS')" },
    {"📚 🚫 恢复《》": "editSettings('REPLACE_TITLE_MARKS')" },
    {"❤️ 🚫 自动收藏": "editSettings('AUTO_LIKE_NOVELS')" },

    {"🖤 🚫 自动取消": "editSettings('AUTO_DISLIKE_NOVELS')" },
    {"❤️ 🚫 隐藏收藏": "editSettings('HIDE_LIKE_NOVELS')" },
    {"📃 🚫 隐藏追更": "editSettings('HIDE_WATCHED_SERIES')" },

    // {"📚 🚫 整合系列": "editSettings('COMBINE_NOVELS')" },
    // {"🚫 ⏩ 快速模式": "editSettings('FAST')" },
    // {"🚫 🐞 调试模式": "editSettings('DEBUG')" },

    // {"⏳ 图片解析": "editSettings('PIC_SOURCE')" },
    // {"🔗 图片链接": "editSettings('PIC_LINK')" },
    // {"↔️ 图片大小": "editSettings('PIC_SIZE')" },
]

let discoverSetting = [
    {"发现设置": "text" },
    {"🔍 当前发现": "showSettingsDiscover()" },
    {"🔞 🚫 默认发现": "editSettings('SHOW_ADULT')" },
    {"🆗 🚫 常规小说": "editSettings('SHOW_GENERAL')" },

    {"🔞 🚫 最新企划": "editSettings('SHOW_NEW_ADULT')" },
    {"🆗 🚫 最新企划": "editSettings('SHOW_NEW_GENERAL')" },
    {"🔞 🚫 排行榜单": "editSettings('SHOW_RANK_ADULT')" },

    {"🆗 🚫 排行榜单": "editSettings('SHOW_RANK_GENERAL')" },
    {"🔞 🚫 原创热门": "editSettings('SHOW_GENRE_ADULT')" },
    {"🆗 🚫 原创热门": "editSettings('SHOW_GENRE_GENERAL')" },

    {"📚 🚫 书源相关": "editSettings('SHOW_ABOUT')" },
    {"🦊 🚫 兽人小说": "editSettings('SHOW_FURRY')" },
    {"🐺 兽人作者": "updatePixivAuthors()" },
]

let li = []
if (BOOK) {
    li = settingBase.concat(novel).concat(comment)
    if (settings.SHOW_SETTINGS2) li = li.concat(setting)
    if (settings.SHOW_DISCOVER2) li = li.concat(discoverSetting)
} else {
    li = source.concat(settingBase)
    if (settings.SHOW_SETTINGS) li = li.concat(setting)
    if (settings.SHOW_DISCOVER) li = li.concat(discoverSetting)
}

// 处理按钮
li.forEach(item => {
    item.name = Object.keys(item)[0]
    if (!environment?.IS_LEGADO_SIGMA) {
        item.name = item.name.replace(/🚫 |⚫️ |㊙️ /g, "")
    }
    let list = item.name.split(" ")
    if (list.length === 1 ) {
        item.type = "text"
    } else if (list.length === 2) {
        item.type = "button"
        item.action = Object.values(item)[0]
    } else {
        item.name = list[list.length - 1]
        item.type = "toggle"
        item.action = Object.values(item)[0]

        let settingName = item.action.split("'")[1]
        // item.default = settings[settingName] ? list[0] : list[1]
        let status = settings.SWITCH_EMOJI ? !settings[settingName] : settings[settingName]
        item.default = `${status ? list[0] : list[1]} `

        list.length = list.length - 1
        item.chars = list.map(char => `${char} `)
    }
    delete item[Object.keys(item)[0]]
    // 添加格式
    if (item.type === "button" || item.type === "toggle") {
        item.style = {}
        item.style.layout_flexGrow = 1
        item.style.layout_flexBasisPercent = -1
    }
})

JSON.stringify(li)