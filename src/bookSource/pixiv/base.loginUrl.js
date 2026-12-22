function login() {
    // sleepToast("🅿️ 登录账号\n\n🔄 正在检测登陆状态\n请稍候", 1)
    if (isLogin()) {
        sleepToast("️🅿️ 登录账号\n\n✅ 已经登录过账号了\n点击【🔙 退出账号】可切换账号")
        return false
    }

    let resp = java.startBrowserAwait(`https://accounts.pixiv.net/login,
    {"headers": {"User-Agent": ${getWebViewUA()}}}`, '登录账号', false)

    if (resp.code() === 200 && isLogin()) {
        sleepToast("️🅿️ 登录账号\n\n✅ 登录成功\n点击【🔙 退出账号】可切换账号")

        putInCache("pixivCookie", getCookie())
        putInCache("pixivPhpSessionId", getPhpSessionId())
        getPixivUid(); getCsrfToken()
        return true
    } else {
        sleepToast("🅿️ 登录账号\n\n⚠️ 登录失败")
        return false
    }
}

function getCookie() {
    return String(java.getCookie("https://www.pixiv.net/", null) || "")
}

function getPhpSessionId() {
    const PHPSESSID = /(?:^|;\s*|%3[Bb]\s*)PHPSESSID\s*(?:=|%3[Dd])\s*([^;\s]+)/i
    let match = getCookie().match(PHPSESSID)
    if (!match) return null
    else return match[1].trim()
}

function isLogin() {
    const MIN_SESSION_ID_LENGTH = 32
    let phpSessionId = getPhpSessionId()
    return String(phpSessionId).length > MIN_SESSION_ID_LENGTH
}

function getPixivUid() {
    if (isLogin()) {
        let pixivUid = getPhpSessionId().split("_")[0]
        java.log(`pixivUid: ${pixivUid}`)
        putInCache("pixivUid", pixivUid)
        return pixivUid
    } else {
        cache.delete("pixivUid")
        return null
    }
}

// 获取方法来自 Pixiv Previewer
// https://github.com/Ocrosoft/PixivPreviewer
function getCsrfToken() {
   if (isLogin()) {
       let html = java.ajax("https://www.pixiv.net/")
       let pixivCsrfToken = html.match(/token\\":\\"([a-z0-9]{32})/)[1]
       putInCache("pixivCsrfToken", pixivCsrfToken)
       return pixivCsrfToken
   } else {
       cache.delete("pixivCsrfToken")
       return null
   }
}

function logout() {
    if (!isLogin()) {
        removeCookie(); removeCache(); removeCacheList()
        return sleepToast(`🔙 退出账号\n\n⚠️ 当前未登录账号\n✅ 已经清理登录信息缓存\n登录请点击【登录账号】进行登录`)
    }

    let pixivCsrfToken = getFromCache("pixivCsrfToken")
    if (!pixivCsrfToken) pixivCsrfToken = getCsrfToken()
    let headers = Object.assign({}, getFromCacheObject("pixivHeaders"))
    headers["content-type"] = "application/x-www-form-urlencoded; charset=utf-8"

    let resp = java.post(
        "https://www.pixiv.net/logout.php?return_to=%2F",
        `tt=${pixivCsrfToken}`,
        headers
    )

    let location = resp.header("Location") || ""
    if (resp.statusCode() === 302 && location.includes("accounts.pixiv.net/logout")) {
        java.ajax(location)
        sleepToast(`🔙 退出账号\n\n✅ 退出成功\n登录请点击【登录账号】进行登录`)
        removeCookie(); removeCache(); removeCacheList()
    } else {
        sleepToast(`🔙 退出账号\n\n⚠️ 退出失败`)
    }
}

function removeCookie() {
    cookie.removeCookie('https://www.pixiv.net')
    cookie.removeCookie('https://accounts.pixiv.net')
    // cookie.removeCookie('https://accounts.google.com')
    // cookie.removeCookie('https://api.weibo.com')
}

function removeCache() {
    cache.delete("pixivUid")
    cache.delete("pixivCookie")
    cache.delete("pixivPhpSessionId")
    cache.delete("pixivCsrfToken")
    cache.delete("PixivHeaders")
}

function removeCacheList() {
    let list = getFromCacheObject("likeNovels")
    if (list) list.forEach(item => cache.delete(`collect${item}`))
    cache.delete("likeNovels")
    cache.delete("watchedSeries")
}

function getNovelIdsFromSeries(seriesId) {
    let novelIds = getFromCacheObject(`novelIds${seriesId}`)
    if (!novelIds) {
        novelIds = getAjaxJson(urlSeriesNovelsTitles(seriesId), true).body.map(item => item.id)
        putInCacheObject(`novelIds${seriesId}`, novelIds, cacheSaveSeconds)
    }
    return novelIds
}

function getNovelId(seriesId) {
    if (chapter) {
        try {
            return chapter.url.match(/novel\/(\d+)/)[1]
        } catch (e) {
            return chapter.url.match(/\d+/)[0]
        }
    }

    if (!book.bookUrl.includes("series")) {
        return book.bookUrl.match(/\d+/)[0]
    } else {
        seriesId = book.bookUrl.match(/\d+/)[0]
    }

    if (seriesId) {
        return getNovelIdsFromSeries(seriesId)[book.durChapterIndex]
    }
}

function getNovel() {
    if (typeof book !== 'undefined' && book) {
        let novel = {}
        if (book.bookUrl.includes("series")) {
            novel.seriesId = book.bookUrl.match(/\d+/)[0]
            novel.seriesTitle = book.name
            novel.id = getNovelId(novel.seriesId)
            novel.title = book.durChapterTitle
        } else {
            novel.seriesId = 0
            novel.seriesTitle = ""
            novel.id = book.bookUrl.match(/\d+/)[0]
            novel.title = book.name
        }
        novel.author = novel.userName = book.author.replace("@", "")
        let resp = getAjaxJson(urlNovelDetailed(novel.id)).body
        novel.userId = resp.userId
        novel.question = resp?.pollData?.question || ""
        // java.log(JSON.stringify(novel))
        return novel
    } else {  // 兼容用
        return getFromCacheObject("novel")
    }
}

function getPostBody(url, body, headers) {
    if (headers === undefined) headers = getFromCacheObject("pixivHeaders")
    if (isJsonString(body)) {
        headers["content-type"] = "application/json; charset=utf-8"
    } else if (typeof body === "string") {
        headers["content-type"] = "application/x-www-form-urlencoded; charset=utf-8"
    }

    try {
        java.log(`getPostBody(${url}, ${body}, ${headers})`)
        // java.log(`getPostBody(${url}, ${body}, ${JSON.stringify(headers)})`)
        return JSON.parse(java.post(url, body, headers).body())
    } catch (e) {
        e = String(e)
        // sleepToast(e)
        // sleepToast(JSON.stringify(headers))
        if (e.includes("400")) sleepToast(`📤 getPostBody\n\n⚠️ 缺少 headers`, 1)
        // else if (e.includes("401")) sleepToast(`📤 getPostBody\n\n⚠️ 缺少 cookie 或 cookie 过期`, 1)
        // else if (e.includes("403")) sleepToast(`📤 getPostBody\n\n⚠️ 缺少 cookie 或 cookie 过期`, 1)
        else if (e.includes("404")) sleepToast(`📤 getPostBody\n\n⚠️ 404 缺少 pixivCsrfToken `, 1)
        else if (e.includes("422")) sleepToast(`📤 getPostBody\n\n⚠️ 请求信息有误`, 1)
        return {error: true, errMsg:e}
    }
}

function novelBookmarkAdd(restrict) {
    let novel = getNovel()
    let novelObj = getAjaxJson(urlNovelDetailed(novel.id), true)
    if (restrict === undefined) {
        restrict = 0
        if (novelObj.body.bookmarkData?.private === false) restrict = 1
    }

    let resp = getPostBody(
        "https://www.pixiv.net/ajax/novels/bookmarks/add",
        JSON.stringify({"novel_id": novel.id, "restrict": restrict, "comment":"", "tags":[]})
    )
    if (resp.error === true) {
        sleepToast(`❤️ 收藏小说\n\n⚠️ 收藏【${novel.title}】失败`)
        shareFactory("novel")
    } else {
        if (restrict === 1) sleepToast(`㊙️ 私密收藏\n\n✅ 已私密收藏\n${novel.title}`)
        else sleepToast(`❤️ 公开收藏\n\n✅ 已公开收藏\n${novel.title}`)

        let bookmarkId = resp.body
        if (!bookmarkId) bookmarkId = getNovelBookmarkId(novel.id)
        let bookmarksMap = getFromCacheMap("bookmarksMap")
        bookmarksMap.set(String(novel.id), bookmarkId)
        putInCacheMap("bookmarksMap", bookmarksMap)

        let novelObj = getAjaxJson(urlNovelDetailed(novel.id))
        novelObj.body.bookmarkData = {}
        novelObj.body.bookmarkData.id = bookmarkId
        novelObj.body.bookmarkData.private = Boolean(restrict)
        novelObj.body.isBookmarkPublic = !Boolean(restrict)
        putInCacheObject(urlNovelDetailed(novel.id), novelObj, cacheSaveSeconds)

        let likeNovels = getFromCacheObject("likeNovels") || []
        likeNovels.push(Number(novel.id))
        putInCacheObject("likeNovels", likeNovels)
    }
    try { java.reLoginView() } catch (e) {}
}

function getNovelBookmarkId(novelId) {
    let bookmarkId = 0
    let bookmarksMap = getFromCacheMap("bookmarksMap")
    bookmarkId = bookmarksMap.get(String(novelId))
    if (!bookmarkId) bookmarkId = getFromCacheObject(`collect${novelId}`) //只读不写
    if (!bookmarkId) bookmarkId = getAjaxJson(urlNovelDetailed(novelId)).body?.bookmarkData?.id
    if (!bookmarkId) bookmarkId = getAjaxJson(urlNovelBookmarkData(novelId), true).body?.bookmarkData?.id
    if (!bookmarkId) bookmarkId = 0
    return bookmarkId
}

function novelBookmarkDelete() {
    let novel = getNovel()
    let bookmarkId = getNovelBookmarkId(novel.id)
    if (!bookmarkId) return sleepToast(`🖤 取消收藏\n\n✅ 已经取消收藏\n${novel.title}`)

    let resp = getPostBody(
        "https://www.pixiv.net/ajax/novels/bookmarks/delete",
        `del=1&book_id=${bookmarkId}`
    )
    if (resp.error === true) {
        sleepToast(`🖤 取消收藏\n\n⚠️ 取消收藏失败\n${novel.title}`)
        shareFactory("novel")
    } else {
        sleepToast(`🖤 取消收藏\n\n✅ 已经取消收藏\n${novel.title}`)

        let bookmarksMap = getFromCacheMap("bookmarksMap")
        bookmarksMap.delete(String(novel.id))
        putInCacheMap("bookmarksMap", bookmarksMap)
        cache.delete(`collect${novel.id}`)

        let novelObj = getAjaxJson(urlNovelDetailed(novel.id))
        novelObj.body.bookmarkData = null
        novelObj.body.isBookmarkPublic = false
        putInCacheObject(urlNovelDetailed(novel.id), novelObj, cacheSaveSeconds)

        let likeNovels = getFromCacheObject("likeNovels") || []
        likeNovels = likeNovels.filter(item => item !== Number(novel.id))
        putInCacheObject("likeNovels", likeNovels)
    }
    try { java.reLoginView() } catch (e) {}
}

function clearCachedNovelBookmarked(novelId) {
    let obj = getFromCacheObject(urlNovelDetailed(novelId))
    if (!obj || !obj.body) return
    obj.body.isBookmarkPublic = false
    obj.body.bookmarkData = null
    putInCacheObject(urlNovelDetailed(novelId), obj, cacheSaveSeconds)
}

function novelsBookmarkDelete() {
    let novel = getNovel()
    let environment = getFromCacheObject("pixivEnvironment")
    if (!environment.IS_LEGADO_SIGMA) isLongClick = undefined

    if (!isLongClick) {
        if (environment.IS_LEGADO_SIGMA) sleepToast(`🖤 取消收藏\n\n正在取消收藏【本章】\n长按可取消收藏【整个系列】`)
        else sleepToast(`🖤 取消收藏\n\n正在取消收藏【本章】`)
        return novelBookmarkDelete()
    }
    if (isLongClick && !novel.seriesId) {
        return sleepToast(`🖤 取消收藏系列\n\n⚠️ 【${novel.title}】非系列小说`)
    }
    sleepToast(`🖤 取消收藏系列\n\n🔄 正在取消收藏系列，请稍后……`, 2)

    let bookmarkIds = []
    let novelIds = getNovelIdsFromSeries(novel.seriesId)
    novelIds.forEach(novelId => {
        let bookmarkId = getNovelBookmarkId(novelId)
        if (bookmarkId) bookmarkIds.push(bookmarkId)
    })

    let resp = getPostBody(
        "https://www.pixiv.net/ajax/novels/bookmarks/remove",
        JSON.stringify({"bookmarkIds": bookmarkIds})
    )
    if (resp.error === true) {
        sleepToast(`🖤 取消收藏系列\n\n⚠️ 取消收藏【${novel.seriesTitle}】的篇目失败`, 2)
        shareFactory("series")
    } else {
        sleepToast(`🖤 取消收藏系列\n\n✅ 已取消收藏【${novel.seriesTitle}】的全部篇目`)

        let bookmarksMap = getFromCacheMap("bookmarksMap")
        bookmarksMap.delete(String(novel.id))
        cache.delete(`collect${novel.id}`)
        clearCachedNovelBookmarked(novel.id)
        try { java.reLoginView() } catch (e) {}

        novelIds.forEach(novelId => {
            bookmarksMap.delete(String(novelId))
            cache.delete(`collect${novelId}`)
            clearCachedNovelBookmarked(novelId)
        })
        putInCacheMap("bookmarksMap", bookmarksMap)

        let likeNovels = getFromCacheObject("likeNovels") || []
        likeNovels = likeNovels.filter(item => !novelIds.includes(Number(item)))
        putInCacheObject("likeNovels", likeNovels)
    }
    try { java.reLoginView() } catch (e) {}
}

function novelsBookmarkAdd() {
    let novel = getNovel()
    if (!novel.seriesId) {
        sleepToast(`❤️ 收藏系列\n\n⚠️ 【${novel.title}】非系列小说，现已收藏本篇小说`)
        return novelBookmarkAdd(0)
    } else {
        sleepToast(`❤️ 收藏系列\n\n🔄 正在收藏系列【${novel.seriesTitle}】，请稍后……`, 2)
    }

    let bookmarksMap = getFromCacheMap("bookmarksMap")
    let likeNovels = getFromCacheObject("likeNovels") || []

    let novelIds = getNovelIdsFromSeries(novel.seriesId)
    novelIds.forEach(novelId => {
        let restrict = 0
        if (likeNovels && !likeNovels.includes(Number(novelId))) {
            sleep(0.5 * 1000 * Math.random())
            let resp = getPostBody(
                "https://www.pixiv.net/ajax/novels/bookmarks/add",
                JSON.stringify({"novel_id": novelId, "restrict": restrict, "comment": "", "tags": []})
            )

            if (resp.error === true) {
                sleepToast(`❤️ 收藏系列\n\n⚠️ 收藏【${novelId}】失败`)
                shareFactory("series")
            } else if (resp.body === null) {
                // sleepToast(`❤️ 收藏小说\n\n✅ 已经收藏【${novel.title}】了`)
            } else {
                let bookmarkId = resp.body
                if (!bookmarkId) bookmarkId = getNovelBookmarkId(novelId)
                bookmarksMap.set(String(novelId), bookmarkId)
                likeNovels.push(Number(novelId))

                let novelObj = getFromCacheObject(urlNovelDetailed(novelId))
                if (!novelObj || !novelObj.body) return
                novelObj.body.bookmarkData = {}
                novelObj.body.bookmarkData.id = bookmarkId
                novelObj.body.bookmarkData.private = Boolean(restrict)
                novelObj.body.isBookmarkPublic = !Boolean(restrict)
                putInCacheObject(urlNovelDetailed(novelId), novelObj, cacheSaveSeconds)
            }
        }
    })
    putInCacheMap("bookmarksMap", bookmarksMap)
    putInCacheObject("likeNovels", likeNovels)
    sleepToast(`❤️ 收藏系列\n\n✅ 已经收藏【${novel.seriesTitle}】全部章节`)
    try { java.reLoginView() } catch (e) {}
}

function novelMarker(page) {
    if (page === undefined) page = 1
    let novel = getNovel()
    let lastMarker = getFromCacheObject(`marker${novel.id}`)
    if (lastMarker === true) page = 0

    let resp = getPostBody(
        "https://www.pixiv.net/novel/rpc_marker.php",
        `mode=save&i_id=${novel.id}&u_id=${getFromCacheObject("pixivUid")}&page=${page}`
    )
    java.log(`mode=save&i_id=${novel.id}&u_id=${getFromCacheObject("pixivUid")}&page=${page}`)
    if (resp.error === true) {
        sleepToast("🏷️ 添加书签\n\n⚠️ 操作失败", 1)
        shareFactory("novel")
    } else if (lastMarker === true) {
        putInCache(`marker${novel.id}`, false)
        sleepToast(`🏷️ 删除书签\n\n✅ 已删除书签`)
    } else {
        putInCache(`marker${novel.id}`, true)
        sleepToast(`🏷️ 添加书签\n\n✅ 已加入书签`)
    }
    try { java.reLoginView() } catch (e) {}
}

// 只更新已缓存的小说详情，避免触发网络请求
function updateCachedNovelWatched(novelId, isWatched) {
    let obj = getFromCacheObject(urlNovelDetailed(novelId))
    if (!obj || !obj.body) return
    obj.body.isWatched = isWatched
    obj.body.seriesNavData.isWatched = isWatched
    putInCacheObject(urlNovelDetailed(novelId), obj, cacheSaveSeconds)
}

function seriesWatch() {
    let novel = getNovel()
    if (!novel.seriesId) {
        return sleepToast(`📃 追更系列\n\n⚠️ 【${novel.title}】非系列小说，无法加入追更列表`)
    }

    let resp = getPostBody(
        `https://www.pixiv.net/ajax/novel/series/${novel.seriesId}/watch`,
        "{}"
    )
    if (resp.error === true) {
        sleepToast(`📃 追更系列\n\n⚠️ 追更【${novel.seriesTitle}】失败`, 1)
        shareFactory("series")
    } else {
        let isWatched = true
        sleepToast(`📃 追更系列\n\n✅ 已追更【${novel.seriesTitle}】`)
        updateCachedNovelWatched(novel.id, isWatched)
        try { java.reLoginView() } catch (e) {}

        let watchedSeries = getFromCacheObject("watchedSeries") || []
        watchedSeries.push(Number(novel.seriesId))
        putInCacheObject("watchedSeries", watchedSeries)

        let seriesObj = getAjaxJson(urlSeriesDetailed(novel.seriesId))
        seriesObj.body.isWatched = isWatched
        putInCacheObject(urlSeriesDetailed(novel.seriesId), seriesObj, cacheSaveSeconds)

        let novelIds = getNovelIdsFromSeries(novel.seriesId)
        novelIds.forEach(novelId => updateCachedNovelWatched(novelId, isWatched))
    }
    try { java.reLoginView() } catch (e) {}
}

function seriesUnWatch() {
    let novel = getNovel()
    if (!novel.seriesId) {
        return sleepToast(`🚫 取消追更系列\n\n⚠️ 【${novel.title}】非系列小说，无需取消追更`)
    }

    let resp = getPostBody(
        `https://www.pixiv.net/ajax/novel/series/${novel.seriesId}/unwatch`,
        "{}"
    )
    if (resp.error === true) {
        sleepToast(`🚫 取消追更系列\n\n⚠️ 取消追更【${novel.seriesTitle}】失败`, 1)
        shareFactory("series")
    } else {
        let isWatched = false
        sleepToast(`🚫 取消追更系列\n\n✅ 已取消追更【${novel.seriesTitle}】`)
        updateCachedNovelWatched(novel.id, isWatched)
        try { java.reLoginView() } catch (e) {}

        let watchedSeries = getFromCacheObject("watchedSeries") || []
        watchedSeries = watchedSeries.filter(item => item !== Number(novel.seriesId))
        putInCacheObject("watchedSeries", watchedSeries)

        let seriesObj = getAjaxJson(urlSeriesDetailed(novel.seriesId))
        seriesObj.body.isWatched = isWatched
        putInCacheObject(urlSeriesDetailed(novel.seriesId), seriesObj, cacheSaveSeconds)

        let novelIds = getNovelIdsFromSeries(novel.seriesId)
        novelIds.forEach(novelId => updateCachedNovelWatched(novelId, isWatched))
    }
    try { java.reLoginView() } catch (e) {}
}

function seriesWatchFactory() {
    let novel = getNovel()
    if (!novel.seriesId) {
        return sleepToast(`📃 追更系列\n\n⚠️ 【${novel.title}】非系列小说，无法加入追更列表`)
    }

    let seriesObj = getAjaxJson(urlSeriesDetailed(novel.seriesId)).body
    if (seriesObj.isWatched) seriesUnWatch()
    else seriesWatch()
}

function userFollowBrowser(novel) {
    let headers = getFromCacheObject("pixivHeaders")
    headers["User-Agent"] = getWebViewUA()
    java.startBrowserAwait(`${urlUserUrl(novel.userId)}, ${JSON.stringify({headers: headers})}`, novel.userName)
    let userObj = getAjaxJson(urlUserDetailed(novel.userId), true).body
    return userObj.isFollowed
}

function userFollow(restrict) {
    if (restrict === undefined) restrict = 0
    let isFollowed
    let novel = getNovel()
    let resp = getPostBody(
        "https://www.pixiv.net/bookmark_add.php",
        `mode=add&type=user&user_id=${novel.userId}&tag=""&restrict=${restrict}&format=json`
    )
    if (resp.error) {
        sleepToast(`⭐️ 关注作者\n\n⚠️ 关注【${novel.userName}】失败\n已打开浏览器，请手动关注`, 1)
        isFollowed = userFollowBrowser(novel)
    } else {
        let userObj = getAjaxJson(urlUserDetailed(novel.userId))
        isFollowed = userObj.body.isFollowed = true
        putInCacheObject(urlUserDetailed(novel.userId), userObj, cacheSaveSeconds)
    }

    if (isFollowed) sleepToast(`⭐️ 关注作者\n\n✅ 已关注【${novel.userName}】`, 1)
    else sleepToast(`⭐️ 关注作者\n\n⚠️ 关注【${novel.userName}】失败`, 1)
    try { java.reLoginView() } catch (e) {}
}

function userUnFollow() {
    let isFollowed
    let novel = getNovel()
    let resp = getPostBody(
        "https://www.pixiv.net/rpc_group_setting.php",
        `mode=del&type=bookuser&id=${novel.userId}`
    )
    if (resp.error) {
        sleepToast(`🚫 取消关注作者\n\n⚠️ 取消关注【${novel.userName}】失败\n已打开浏览器，请手动取消关注`, 1)
        isFollowed = userFollowBrowser(novel)
    } else {
        let userObj = getAjaxJson(urlUserDetailed(novel.userId))
        isFollowed = userObj.body.isFollowed = false
        putInCacheObject(urlUserDetailed(novel.userId), userObj, cacheSaveSeconds)
    }

    if (isFollowed) sleepToast(`🚫 取消关注作者\n\n⚠️ 取消关注【${novel.userName}】失败`, 1)
    else sleepToast(`🚫 取消关注作者\n\n✅ 已取消关注【${novel.userName}】`)
    try { java.reLoginView() } catch (e) {}
}

function userFollowFactory() {
    let novel = getNovel()
    let lastStatus = getAjaxJson(urlUserDetailed(novel.userId)).body.isFollowed
    if (lastStatus) userUnFollow()
    else userFollow()
}

function userBlock() {
    let novel = getNovel()
    let authorsMap = getFromCacheMap("blockAuthorMap")

    if (authorsMap.has(String(novel.userId))) {
        authorsMap.delete(String(novel.userId))
        sleepToast(`✅ 取消屏蔽作者\n\n✅ 已取消屏蔽【${novel.userName}】\n现已恢复显示其小说`)
    } else if (!!novel.userId) {
        authorsMap.set(String(novel.userId), novel.userName)
        sleepToast(`🚫 屏蔽作者\n\n✅ 本地已屏蔽【${novel.userName}】\n今后不再显示其小说`)
    }

    putInCacheMap("blockAuthorMap", authorsMap)
    try { java.reLoginView() } catch (e) {}
}

// 拆分长评论
function splitComments(text) {
    if (!text) return []
    let limit = 140

    // 1. 预留序号空间（例如 " (10/10)" 占 8 个字符，预留 10 个以防万一）
    const reservedSpace = 10
    const safeLimit = limit - reservedSpace

    // 2. 核心拆分逻辑
    let chars = Array.from(text.trim())
    let tempSegments = []

    const strongPunc = /[。！？…\uff0e\uff01\uff1f!?.…]/ // 强断句标点
    const weakPunc = /[\uff0c\uff1b,;]/                // 弱断句标点

    while (chars.length > 0) {
        if (chars.length <= safeLimit) {
            tempSegments.push(chars.join('').trim())
            break
        }

        let chunk = chars.slice(0, safeLimit)
        let splitIndex = -1

        // 优先级 1: 换行符
        for (let i = chunk.length - 1; i >= 0; i--) {
            if (chunk[i] === '\n') {
                splitIndex = i
                break
            }
        }

        // 优先级 2: 强标点（。！？等）
        if (splitIndex === -1) {
            for (let i = chunk.length - 1; i >= 0; i--) {
                if (strongPunc.test(chunk[i])) {
                    splitIndex = i
                    break
                }
            }
        }

        // 优先级 3: 弱标点（仅在没找到强标点时使用逗号）
        if (splitIndex === -1) {
            for (let i = chunk.length - 1; i >= 0; i--) {
                if (weakPunc.test(chunk[i])) {
                    splitIndex = i
                    break
                }
            }
        }

        // 兜底: 硬截断
        if (splitIndex === -1) {
            splitIndex = safeLimit - 1
        }

        // 截取并清理
        let segment = chars.slice(0, splitIndex + 1).join('').trim();
        if (segment) tempSegments.push(segment)

        // 移除已处理字符并跳过开头的空白
        chars = chars.slice(splitIndex + 1);
        while (chars.length > 0 && (chars[0] === '\n' || chars[0] === ' ')) {
            chars.shift()
        }
    }

    // 3. 注入序号
    const total = tempSegments.length;
    if (total <= 1) return tempSegments;
    return tempSegments.map((content, i) => `${content} (${i + 1}/${total})`).reverse();
}

function novelCommentAdd() {
    let resp, novel = getNovel()
    let userId = getFromCacheObject("pixivUid")
    let comment = String(result.get("文本框")).trim()
    if (comment === "") {
        return sleepToast(`✅ 发送评论\n⚠️ 请在【文本框】内输入评论\n\n输入【评论内容；评论ID】可回复该条评论，如【非常喜欢；123456】`)
    }

    let comments = splitComments(comment)
    if (comments.length >= 2) sleepToast("✅ 发送评论\n\n正在拆分长评论，即将逐条发送")
    comments.forEach(comment => {
        sleep(0.5 * Math.random())
        let matched = comment.match(RegExp(/(；|;\s*)\d{8,}/))
        if (matched) {
            let commentId = comment.match(new RegExp(/；(\d{8,})/))[1]
            comment = comment.replace(new RegExp(`(；|;\s*)${commentId}`), "")
            resp = getPostBody(
                "https://www.pixiv.net/novel/rpc/post_comment.php",
                `type=comment&novel_id=${novel.id}&author_user_id=${userId}&comment=${encodeURI(comment)}&parent_id=${commentId}`)
        } else {
            resp = getPostBody(
                "https://www.pixiv.net/novel/rpc/post_comment.php",
                `type=comment&novel_id=${novel.id}&author_user_id=${userId}&comment=${encodeURI(comment)}`
            )
        }

        if (resp.error === true) {
            sleepToast("✅ 发送评论\n\n⚠️ 评论失败", 1)
            shareFactory("novel")
        } else {
            sleepToast(`✅ 发送评论\n\n✅ 已在【${novel.title}】发布评论：\n${comment}`, 1)
        }
    })
    try {java.refreshContent()} catch(err) {}
    if (comments.length >= 2) sleepToast("✅ 发送评论\n\n✅ 长评论已发送完毕", 1)
}

function getNovelCommentID(novelId, commentText) {
    let list = [], uid = String(getFromCacheObject("pixivUid"))
    let resp = getAjaxJson(urlNovelComments(novelId, 0, 50), true)
    let comments = resp.body?.comments || []
    comments.forEach(comment => {
        if (comment.userId === uid && comment.comment === commentText) list.push(comment.id)

        if (comment.hasReplies === true) {
            let replyResp = getAjaxJson(urlNovelCommentsReply(comment.id, 1), true)
            let replies = replyResp.body?.comments || []
            replies.forEach(comment => {
                if (comment.userId === uid && comment.comment === commentText) list.push(comment.id)
            })
        }
    })
    // java.log(JSON.stringify(list))
    return list
}

function novelCommentDelete() {
    let commentIDs, novel = getNovel()
    let comment = String(result.get("文本框")).trim()
    if (comment === "") {
        return sleepToast(`🗑 删除评论\n⚠️ 请在【文本框】内输入需要删除的【评论ID】，以分号间隔\n或输入需要删除的【评论内容】\n\n如：【123；456；789】\n或【模拟评论内容】`)
    }

    if (RegExp(/[；;]/).test(comment)) {
        commentIDs = comment.split(/[；;]/)
            .map(item => item.trim())         // 去除每个元素前后的空格
            .filter(item => item !== "")     // 过滤掉因为末尾分号产生的空项
    } else if (RegExp(/\d{8,}/).test(comment)) {
        let matched = comment.match(/\d{8,}/g)
        commentIDs = Array.from(matched || [])
    } else {
        commentIDs = getNovelCommentID(novel.id, comment)
        // java.log(JSON.stringify(commentIDs))
        if (commentIDs.length === 0) {
            return sleepToast(`🗑 删除评论\n\n⚠️ 未能找到这条评论\n请检查是否有错别字或标点符号是否一致`)
        }
    }

    commentIDs.forEach(commentID =>{
        sleep(0.5 * 1000 * Math.random())
        let resp = getPostBody(
            "https://www.pixiv.net/novel/rpc_delete_comment.php",
            `i_id=${novel.id}&del_id=${commentID}`
        )
        // java.log(JSON.stringify(resp))
        if (resp.error === true) {
            sleepToast("🗑 删除评论\n\n⚠️ 评论删除失败", 1)
            shareFactory("novel")
        } else {
            let isCommentText = !RegExp(/[；;]/).test(comment) && !RegExp(/\d{8,}/).test(comment)
            let toastComment = isCommentText ? comment : commentID
            sleepToast(`🗑 删除评论\n\n✅ 已在【${novel.title}】删除评论：\n${toastComment}`, 1)
        }
    })
    try {java.refreshContent()} catch(err) {}
    if (commentIDs.length >= 2) sleepToast("🗑 删除评论\n\n✅ 评论已删除完毕", 1)
}

function novelPollAnswer(choiceId) {
    let novel = getNovel()
    let resp = getPostBody(
        `https://www.pixiv.net/ajax/novel/${novel.id}/poll/answer`,
        JSON.stringify({"choice_id": choiceId})
    )
    // 200 成功，401 未登录，403 重复投票，400 选项超过范围
    if (resp.error === true) {
        if (resp.errMsg.includes("401")) {
            sleepToast(`📃 小说投票\n\n⚠️ 请先登录，再投票哦`, 3)
        } else if (resp.errMsg.includes("403")) {
            cleanCache(0)
            sleepToast(`📃 小说投票\n\n✅ 你已经投过票了`, 3)
        } else {
            sleepToast(`📃 小说投票\n\n⚠️ 投票失败`, 3)
            shareFactory("novel")
        }
    } else {
        cleanCache(0)
        sleepToast(`📃 小说投票\n\n✅ 投票成功`)
    }
}

let blockType = {
    "Caption": "📃 简介屏蔽列表",
    "Tags": "#️ 标签屏蔽列表",
    "Authors": "👤 作者屏蔽列表"
}

function printAuthorMap(map) {
    let text = ""
    map.forEach((value, key) => {
        text += `@${value} ${key}\n`
    })
    return text.trim()
}

function blockShowFactory() {
    let keys = Object.keys(blockType)
    let key = getFromCacheObject("blockType")

    // 切换屏蔽列表
    let currentIndex = keys.indexOf(key)
    let nextIndex = (currentIndex + 1) % keys.length
    key = keys[nextIndex]
    putInCacheObject("blockType", key)

    if (key === "Authors") {
        let words = printAuthorMap(getFromCacheMap("blockAuthorMap"))
        if (!words) words = ""
        sleepToast(`👀 查看屏蔽\n${blockType[key]}\n\n${words}`, 2)
    } else {
        let words = getFromCacheObject(`block${key}`)
        // if (!words) words = getFromCacheObject(`${key.toLowerCase()}BlockWords`)
        if (!words) words = []
        sleepToast(`👀 查看屏蔽\n${blockType[key]}\n\n${words.join("\n")}`, 2)
        putInCacheObject(`block${key}`, words)
    }
}

function blockWordAdd() {
    let method = getFromCacheObject("blockType")
    let blockTypeName = blockType[method]
    let blockWords = getFromCacheObject(`block${method}`)
    // if (!blockWords) getFromCacheObject(`${method.toLowerCase()}BlockWords`)
    if (!blockWords) blockWords = []

    let word = String(result.get("文本框")).trim()
    if (word === "") {
        sleepToast(`🚫 添加屏蔽\n${blockTypeName}\n\n⚠️ 请在【文本框】内输入屏蔽词`)
    } else if (blockWords.includes(word)) {
        sleepToast(`🚫 添加屏蔽\n${blockTypeName}\n\n✅ 【${word}】已经加入屏蔽列表了`)
    } else {
        blockWords.push(word)
        putInCacheObject(`block${method}`, blockWords)
        sleepToast(`🚫 添加屏蔽\n${blockTypeName}\n\n✅ 已将【${word}】加入屏蔽列表中`)
    }
}

function blockWordDelete() {
    let method = getFromCacheObject("blockType")
    let blockTypeName = blockType[method]
    let blockWords = getFromCacheObject(`block${method}`)
    // if (!blockWords) getFromCacheObject(`${method.toLowerCase()}BlockWords`)
    if (!blockWords) blockWords = []

    let word = String(result.get("文本框")).trim()
    if (word === "") {
        sleepToast(`⭕️ 删除屏蔽\n${blockTypeName}\n\n⚠️ 请在【文本框】内输入屏蔽词`)
    } else if (!blockWords.includes(word)) {
        sleepToast(`⭕️ 删除屏蔽\n${blockTypeName}\n\n⚠️ 【${word}】不在屏蔽列表\n请检查是否有错别字或标点符号是否一致`)
    } else {
        blockWords = blockWords.filter(item => item !== word)
        putInCacheObject(`block${method}`, blockWords)
        sleepToast(`⭕️ 删除屏蔽\n${blockTypeName}\n\n✅ 已删除屏蔽词【${word}】`)
    }
}

function blockAuthorAdd() {
    let method = getFromCacheObject("blockType")
    let blockTypeName = blockType[method]
    let blockAuthors = getFromCacheMap(`blockAuthorMap`)

    let word = String(result.get("文本框")).trim()
    if (word === "") {
        sleepToast(`🚫 添加屏蔽\n${blockTypeName}\n\n⚠️ 请在【文本框】内输入【作者ID】\n或使用上方 🚫 屏蔽作者`)
    } else if (blockAuthors.has(word)) {
        let text = `${blockAuthors.get(word)} ${word}`
        sleepToast(`🚫 添加屏蔽\n${blockTypeName}\n\n✅ 【${text}】已经加入屏蔽列表了`)
    }
    // 输入纯数字，添加对应ID的作者
    else if (!isNaN(word)) {
        let user = getAjaxJson(urlUserDetailed(word)).body
        blockAuthors.set(user.userId, user.name)
        let text = `@${user.name} ${user.userId}`
        sleepToast(`🚫 添加屏蔽\n${blockTypeName}\n\n✅ 已将【${text}】加入屏蔽列表中`)
    }
    else if (word) {
        sleepToast(`🚫 添加屏蔽\n${blockTypeName}\n\n⚠️ 输入【用户ID】可屏蔽该作者`)
    }

    putInCacheMap(`blockAuthorMap`, blockAuthors)
    try { java.reLoginView() } catch (e) {}
}

function blockAuthorDelete() {
    let method = getFromCacheObject("blockType")
    let blockTypeName = blockType[method]
    let blockAuthors = getFromCacheMap(`blockAuthorMap`)

    let word = String(result.get("文本框")).trim()
    if (word === "") {
        sleepToast(`⭕️ 删除屏蔽\n${blockTypeName}\n\n⚠️ 请在【文本框】内输入【作者ID】\n或使用上方 🚫 屏蔽作者`)
    }
    // 输入纯数字，删除对应ID的作者
    else if (!isNaN(word) && blockAuthors.has(word)) {
        let text = `@${blockAuthors.get(word)} ${word}`
        blockAuthors.delete(word)
        sleepToast(`⭕️ 删除屏蔽\n${blockTypeName}\n\n✅ 已删除【${text}】`)
    }
    //作者名称
    else if (Array.from(blockAuthors.values()).includes(word)) {
        let index = Array.from(blockAuthors.values()).indexOf(word)
        let key = Array.from(blockAuthors.keys())[index]
        let text = `@${blockAuthors.get(key)} ${key}`
        blockAuthors.delete(key)
        sleepToast(`⭕️ 删除屏蔽\n${blockTypeName}\n\n✅ 已删除【${text}】`)
    }
    else if (word) {
        sleepToast(`⭕️ 删除屏蔽\n${blockTypeName}\n\n⚠️ 输入【用户ID】可屏蔽该作者`)
    }

    putInCacheMap(`blockAuthorMap`, blockAuthors)
    try { java.reLoginView() } catch (e) {}
}

function blockAddFactory() {
    if (getFromCacheObject("blockType") === "Authors") return blockAuthorAdd()
    else return blockWordAdd()
}

function blockDeleteFactory() {
    if (getFromCacheObject("blockType") === "Authors") return blockAuthorDelete()
    else return blockWordDelete()
}


function likeTagsShow() {
    let likeTags = getFromCacheObject(`likeTags`)
    if (likeTags === null) likeTags = []
    sleepToast(`👀 查看标签\n📌 喜欢标签\n\n${likeTags.join("、")}`, 5)
}

function likeTagsAdd() {
    let likeTags = getFromCacheObject(`likeTags`)
    if (likeTags === null) likeTags = []

    let word = String(result.get("文本框")).trim()
    if (word === "") {
        sleepToast(`📌 喜欢标签\n📌 添加标签\n\n⚠️ 请在【文本框】内直接输入标签内容`)
    } else if (word.startsWith("@") || word.startsWith("＠")) {
        sleepToast(`📌 喜欢标签\n📌 添加标签\n\n⚠️ 仅支持添加【标签】\n不支持添加 @作者名称`)
    } else if (word.startsWith("#") || word.startsWith("＃")) {
        sleepToast(`📌 喜欢标签\n📌 添加标签\n\n⚠️ 仅支持添加【标签】\n不支持添加 #标签名称`)
    } else if (likeTags.includes(word)) {
        sleepToast(`📌 喜欢标签\n📌 添加标签\n\n✅ 【${word}】已经加入喜欢标签了\n请于发现页刷新后查看`)
    } else {
        likeTags.push(word)
        putInCacheObject(`likeTags`, likeTags)
        sleepToast(`📌 喜欢标签\n📌 添加标签\n\n✅ 已将【${word}】加入喜欢标签了`)
        try {source.refreshExplore()} catch (e) {}
    }
}

function likeTagsDelete() {
    let likeTags = getFromCacheObject(`likeTags`)
    if (likeTags === null) likeTags = []

    let word = String(result.get("文本框")).trim()
    if (word === "") {
        sleepToast(`📌 喜欢标签\n🗑 删除标签\n\n⚠️ 请在【文本框】内直接输入标签内容`)
    } else if (!likeTags.includes(word)) {
        sleepToast(`📌 喜欢标签\n🗑 删除标签\n\n⚠️ 【${word}】不在喜欢标签\n请检查是否有错别字`)
    } else {
        likeTags = likeTags.filter(item => item !== word)
        putInCacheObject(`likeTags`, likeTags)
        sleepToast(`📌 喜欢标签\n🗑 删除标签\n\n✅ 已删除该标签【${word}】`)
        try {source.refreshExplore()} catch (e) {}
    }
}


function likeAuthorsShow() {
    let likeAuthors = getFromCacheMap("likeAuthorsMap")
    if (likeAuthors.size === 0) likeAuthors = getFromCacheMap("likeAuthors")

    let text = printAuthorMap(likeAuthors)
    sleepToast(`👀 查看收藏\n❤️ 他人收藏\n\n${text.trim()}`, 2)
    putInCacheMap(`likeAuthorsMap`, likeAuthors)
}

function likeAuthorsAdd() {
    let likeAuthors = getFromCacheMap("likeAuthorsMap")
    if (likeAuthors.size === 0) likeAuthors = getFromCacheMap("likeAuthors")
    
    let word = String(result.get("文本框")).trim()
    if (word.startsWith("@") || word.startsWith("＠")) {
        return sleepToast(`❤️ 他人收藏\n❤️ 添加收藏\n\n⚠️ 仅支持通过【作者ID】关注\n不支持添加 @作者名称`)
    } else if (word.startsWith("#") || word.startsWith("＃")) {
        return sleepToast(`❤️ 他人收藏\n❤️ 添加收藏\n\n⚠️ 仅支持通过【作者ID】关注\n不支持添加 #标签名称`)
    } else if (likeAuthors.has(word)) {
        let text = `${likeAuthors.get(word)} ${word}`
        sleepToast(`❤️ 他人收藏\n❤️ 添加收藏\n\n✅ 【${text}】已经加入收藏列表了，请于发现页查看`)
    }

    // 无输入内容，添加当前小说的作者
    if (word === "") {
        let novel = getNovel()
        likeAuthors.set(String(novel.userId), novel.userName)
        let text = `@${novel.userName} ${novel.userId}`
        sleepToast(`❤️ 他人收藏\n❤️ 添加收藏\n\n✅ 已将【${text}】加入他人收藏列表了，请于发现页查看\n\n📌 【文本框】内输入【用户ID】可关注其他用户的收藏`)
    }
    // 输入纯数字，添加对应ID的作者
    else if (!isNaN(word)) {
        let user = getAjaxJson(urlUserDetailed(word)).body
        likeAuthors.set(user.userId, user.name)
        let text = `@${user.name} ${user.userId}`
        sleepToast(`❤️ 他人收藏\n️ 添加收藏\n\n✅ 已将【${text}】加入他人收藏列表了，请于发现页查看`)
    }

    else if (word) {
        sleepToast(`❤️ 他人收藏\n❤️ 添加收藏\n\n📌 【文本框】内输入【用户ID】可关注其他用户的收藏`)
    }
    putInCacheMap(`likeAuthorsMap`, likeAuthors)
    try {source.refreshExplore()} catch (e) {}
}

function likeAuthorsDelete() {
    let likeAuthors = getFromCacheMap("likeAuthorsMap")
    if (likeAuthors.size === 0) likeAuthors = getFromCacheMap("likeAuthors")

    let word = String(result.get("文本框")).trim()
    if (word.startsWith("@") || word.startsWith("＠")) {
        return sleepToast(`❤️ 他人收藏\n🖤 取消收藏\n\n⚠️ 仅支持通过【作者ID/作者名称】取关\n不支持输入 @作者名称`)
    } else if (word.startsWith("#") || word.startsWith("＃")) {
        return sleepToast(`❤️ 他人收藏\n🖤 取消收藏\n\n⚠️ 仅支持通过【作者ID/作者名称】取关\n不支持输入 #标签名称`)
    }

    if (word === "") {
        let novel = getNovel()
        likeAuthors.delete(String(novel.userId))
        let text = `@${novel.userName} ${novel.userId}`
        sleepToast(`❤️ 他人收藏\n🖤 取消收藏\n\n✅ 已将【${text}】移出他人收藏列表了\n\n📌 【文本框】内输入【用户ID】可取消关注其他用户的收藏`)

    // 输入纯数字，删除对应ID的作者
    } else if (!isNaN(word) && likeAuthors.has(word)) {
        let text = `@${likeAuthors.get(word)} ${word}`
        likeAuthors.delete(word)
        sleepToast(`❤️ 他人收藏\n🖤 取消收藏\n\n✅ 已取关【${text}】`)

    //作者名称
    } else if (Array.from(likeAuthors.values()).includes(word)) {
        let index = Array.from(likeAuthors.values()).indexOf(word)
        let key = Array.from(likeAuthors.keys())[index]
        let text = `@${likeAuthors.get(key)} ${key}`
        likeAuthors.delete(key)
        sleepToast(`❤️ 他人收藏\n🖤 取消收藏\n\n✅ 已取关【${text}】`)
    }
    else if (word) {
        sleepToast(`❤️ 他人收藏\n🖤 取消收藏\n\n📌 【文本框】内输入【用户ID】可取关其他用户的收藏`)
    }
    putInCacheMap(`likeAuthorsMap`, likeAuthors)
    try {source.refreshExplore()} catch (e) {}
}

function shareFactory(type) {
    let novel = getNovel()
    if (novel === undefined || novel === null) return sleepToast("⚠️ 请在小说阅读页面，使用本功能")
    if (type.includes("author")) {
        startBrowser(urlUserUrl(novel.userId), novel.userName)
    }
    else if (type.includes("novel") || (!novel.seriesId)) {
        startBrowser(urlNovelUrl(novel.id), novel.title)
    }
    else if (type.includes("series") && novel.seriesId) {
        startBrowser(urlSeriesUrl(novel.seriesId), novel.seriesTitle)
    }
}

// 用【备份恢复】恢复登录状态后，打开浏览器不清空原有登录状态
function startPixivSettings() {
    let headers = getFromCacheObject("pixivHeaders") || {}
    headers["user-agent"] = getFromCache("userAgent") || ""
    headers["x-csrf-token"] = getFromCache("pixivCsrfToken") || ""
    headers["Cookie"] = getFromCache("pixivCookie") || ""

    java.startBrowser(`https://www.pixiv.net/settings/viewing, ${JSON.stringify({headers: headers})}`, "账号设置")
}
function startGithubReadme() {
    startBrowser("https://pixivsource.pages.dev/Pixiv", "使用指南")
}
function startGithubIssue() {
    startBrowser("https://github.com/DowneyRem/PixivSource/issues", "反馈问题")
}

function checkStatus(status) {
    if (eval(String(status)) === true) return "❤️"
    else return "🖤"
}

function readMeSearch() {
    return sleepToast(`🔍 搜索说明\n
    标签之间需要以【空格】间隔
    ➖ 排除标签：#标签1 -标签2
    👤 作者专搜：@搜索作者名称
    #️ 标签专搜：#标签1 标签2 
    ⏬ 字数筛选1：#标签1 标签2 字数3k5
    ⏬ 字数筛选2：@作者的名称 字数3w5`.replace("    ",""), 5)
}

const serachSettingsName = {
    "SEARCH_AUTHOR": "🔍 搜索作者",
    "CONVERT_CHINESE": "🀄️ 繁简通搜",
}
const detailSettingsName = {
    "MORE_INFORMATION": "📖 更多简介",
}
const catalogSettingsName = {
    "ADD_CHAPTER_INDEX": "🔢 章节编号",
    "SHOW_UPDATE_TIME": "📅 更新时间",
    "SHOW_ORIGINAL_LINK": "🔗 原始链接",
}
const contentSettingsName = {
    "SHOW_CAPTIONS": "📄 显示描述",
    "SHOW_PICTURES": "🖼️ 显示图片",
    "SHOW_QUESTION": "✅ 显示投票",

    "SHOW_COMMENTS": "💬 显示评论",
    "REPLACE_TITLE_MARKS": "📚 恢复《》",
}
const otherSettingsName = {
    "AUTO_LIKE_NOVELS": "❤️ 自动收藏",
    "AUTO_DISLIKE_NOVELS": "🖤 自动取消",

    "HIDE_LIKE_NOVELS": "❤️ 隐藏收藏",
    "HIDE_WATCHED_SERIES": "📃 隐藏追更",
}
const modeSettingsName = {
    "SWITCH_EMOJI": "🔀 切换表情",
    "FAST": "⏩ 快速模式",
    "DEBUG": "🐞 调试模式",
    "COMBINE_NOVELS": "📚 整合系列",
}
const pictureSettingsName = {
    "PIC_SOURCE": "⏳ 图片解析",
    "PIC_LINK": "🔗 图片链接",
    "PIC_SIZE": "↔️ 图片大小",
}
const novelSettingsName = Object.assign({},
    serachSettingsName,
    detailSettingsName,
    catalogSettingsName,
    contentSettingsName,
    otherSettingsName,
    modeSettingsName,
    // pictureSettingsName
)
const fastSettingsName = {
    "CONVERT_CHINESE": "🀄️ 繁简通搜",
    "SHOW_UPDATE_TIME": "📅 更新时间",
    "SHOW_ORIGINAL_LINK": "🔗 原始链接",

    "SHOW_PICTURES": "🖼️ 显示图片",
    "SHOW_QUESTION": "✅ 显示投票",
    "SHOW_COMMENTS": "💬 显示评论",
}
const discoverSettingsName ={
    "SHOW_ADULT": "🔞 默认发现",
    "SHOW_GENERAL": "🆗 常规小说",
    "SHOW_NEW_ADULT": "🔞 最新企划",
    "SHOW_NEW_GENERAL": "🆗 最新企划",

    "SHOW_RANK_ADULT": "🔞 排行榜单",
    "SHOW_RANK_GENERAL": "🆗 排行榜单",
    "SHOW_GENRE_ADULT": "🔞 原创热门",
    "SHOW_GENRE_GENERAL": "🆗 原创热门",

    "SHOW_ABOUT": "📚 书源相关",
    "SHOW_FURRY": "🦊 兽人小说",
}
const menuSettingsName = {
    "SHOW_DISCOVER": "⚙️ 发现设置\n（书源编辑界面）",
    "SHOW_SETTINGS": "⚙️ 书源设置\n（书源编辑界面）",
    "SHOW_DISCOVER2": "⚙️ 发现设置\n（小说阅读界面）",
    "SHOW_SETTINGS2": "⚙️ 书源设置\n（小说阅读界面）",
}
const settingsName = Object.assign({},
    novelSettingsName,
    fastSettingsName,
    discoverSettingsName,
    menuSettingsName
)

function statusMsg(status) {
    if (status === true) return "✅ 已开启"
    else if (status === false) return "🚫 已关闭"
    else if (status === undefined) return "🈚️ 未设置"
}

// 检测快速模式修改的4个设置
function getSettingStatus(mode) {
    if (mode === undefined) mode = ""
    let keys = [], msgList = []
    let settings = getFromCacheObject("pixivSettings")
    if (mode === "FAST") {
        keys = Object.keys(fastSettingsName)
    } else if (mode.includes("DISCOVER")) {
        keys = Object.keys(discoverSettingsName)
    } else {
        keys = Object.keys(novelSettingsName)
    }
    for (let i = 0; i < keys.length; i++) {
        msgList.push(`${statusMsg(settings[keys[i]])}　${settingsName[keys[i]]}`)
        if ((i+1) % 6 === 0) msgList.push("\n")
    }
    return msgList.join("\n").trim()
}

function showSettings() {
    sleepToast(`\n⚙️ 当前设置\n\n${getSettingStatus()}`)
}
function showSettingsDiscover() {
    sleepToast(`\n⚙️ 当前发现设置\n\n${getSettingStatus("DISCOVER")}`)
}

function setDefaultSettingsLoginUrl() {
    setDefaultSettings()
    sleepToast(`\n✅ 已恢复　🔧 默认设置\n\n${getSettingStatus()}`)
    refreshSettings("DEFAULT")
}

function editSettings(settingName) {
    let msg, status
    let settings = getFromCacheObject("pixivSettings")
    if (!settings) settings = setDefaultSettings()
    if (!!settings[settingName]) {
        status = settings[settingName] = !settings[settingName]
    } else {
        status = settings[settingName] = true
    }
    putInCacheObject("pixivSettings", settings)

    // 切换开关与按钮：开关显示当前状态，按钮显示点击后的动作
    // SWITCH_EMOJI === true 为按钮模式，false 为开关模式
    if (settingName === "SWITCH_EMOJI") {
        msg = `\n\n${statusMsg(status)}　${settingsName[settingName]}\n`
        msg += status? "当前为【按钮模式】\n表情显示【点击后动作】" : "当前为【开关模式】\n表情显示【当前的状态】"

    } else if (settingName === "FAST") {
        checkSettings(settings)
        msg = `\n\n${statusMsg(status)}　${settingsName[settingName]}\n\n${getSettingStatus(settingName)}`

    } else {
        msg = `\n\n${statusMsg(status)}　${settingsName[settingName]}`
    }

    sleepToast(msg)
    refreshSettings(settingName)
}

function refreshSettings(settingName) {
    if (settingName === "DEFAULT") {
        try { java.reLoginView() } catch (e) {}
        try { source.refreshExplore() } catch (e) {}
        try { java.refreshBookInfo() } catch(e) {}
        try { java.refreshBookToc() } catch(e) {}
        try { java.refreshContent() } catch(e) {}

    } else if (settingName in modeSettingsName) {
        try { java.reLoginView() } catch (e) {}
        try { source.refreshExplore() } catch (e) {}
        try { java.refreshBookToc() } catch(e) {}
        try { java.refreshContent() } catch(e) {}

    } else if (settingName in menuSettingsName) {
        try { java.reLoginView() } catch (e) {}

    } else if (settingName in discoverSettingsName) {
        try { source.refreshExplore() } catch (e) {}

    } else if (settingName in detailSettingsName) {
        try { java.refreshBookInfo() } catch(e) {}

    } else if (settingName in catalogSettingsName) {
        try { java.refreshBookToc() } catch(e) {}

    } else if (settingName in contentSettingsName) {
        try { java.refreshContent() } catch(e) {}

    } else if (settingName in pictureSettingsName) {
        try { java.refreshContent() } catch(e) {}
    }
}


function backupRestore() {
    let variable = String(result.get("书源设置") || "").trim()
    if (variable === "") {
        let data = backupData()
        try {
            java.copyText(data)
            try { java.upLoginData({"书源设置": data}) } catch (e) {}
            sleepToast("\n💾 备份数据\n\n✅ 已导出书源数据 到剪贴板")
        } catch(e) {
            sleepToast("\n💾 备份数据\n\n⚠️ 书源导出数据失败")
        }
    }

    else if (isJsonString(variable)) {
        restoreData(JSON.parse(variable))
        sleepToast("\n💾 恢复数据\n\n✅ 已导入书源数据")
        try { java.upLoginData({"书源设置": ""})} catch(e) {}
    } else {
        sleepToast("\n💾 恢复数据\n\n⚠️ 输入数据出错，请检查数据格式（JSON）")
    }
}

function backupData() {
    let data = {}
    data.pixivUid = getFromCache("pixivUid")
    data.pixivCookie = getCookie()
    data.pixivCsrfToken = getCsrfToken()

    // 书源设置
    data.pixivSettings = getFromCacheObject("pixivSettings")
    data.blockCaption = getFromCacheObject("blockCaption")
    data.blockTags = getFromCacheObject("blockTags")
    data.likeTags = getFromCacheObject("likeTags")

    // 书源设置 Map
    data.blockAuthorMap = Object.fromEntries(getFromCacheMap("blockAuthorMap"))
    data.likeAuthorsMap = Object.fromEntries(getFromCacheMap("likeAuthorsMap"))
    return JSON.stringify(data, null, 4)
}

function restoreData(data) {
    let pixivCookie = stripCfCookies(data?.pixivCookie)
    if (pixivCookie) {
        removeCookie()
        putInCache("pixivUid", data?.pixivUid)
        putInCache("pixivCookie", pixivCookie, 60*60)
        putInCache("pixivCsrfToken", data?.pixivCsrfToken)
        cookie.setCookie("https://www.pixiv.net", pixivCookie)
        cookie.setCookie("https://accounts.pixiv.net", pixivCookie)
        try {
            cookie.setWebCookie("https://www.pixiv.net", pixivCookie)
            cookie.setWebCookie("https://accounts.pixiv.net", pixivCookie)
        } catch (e) {}
    }

    // 书源设置
    putInCacheObject("pixivSettings", data?.pixivSettings)
    putInCacheObject("blockCaption", data?.blockCaption)
    putInCacheObject("blockTags", data?.blockTags)
    putInCacheObject("likeTags", data?.likeTags)

    // 书源设置 Map
    putInCacheMap("blockAuthorMap", new Map(Object.entries(data?.blockAuthorMap)))
    putInCacheMap("likeAuthorsMap", new Map(Object.entries(data?.likeAuthorsMap)))
    try {source.refreshExplore()} catch (e) {}
}

function stripCfCookies(cookieStr) {
    return cookieStr
        .replace(/;?\s*cf_clearance=[^;]*/g, '')
        .replace(/;?\s*__cf_bm=[^;]*/g, '')
        .replace(/^;\s*/, '')   // 防止开头多余的分号
        .trim()
}

function cleanCache(toast) {
    let novel = getNovel()
    cache.delete(`${urlNovelUrl(novel.id)}`)
    cache.delete(`${urlNovelDetailed(novel.id)}`)
    try {java.refreshContent()} catch(err) {}
    if (toast) sleepToast(`🔄 刷新本章\n\n若正文未更新，请手动刷新`, 5)
}

function getFurryAuthors() {
    cache.delete(urlFurryAuthors())
    let authors = getAjaxJson(urlFurryAuthors()).authors
    let furryAuthorsMap = Object.fromEntries(
        Object.entries(authors).map(
            ([authorId, info]) => [info.name, authorId])
    )
    putInCacheObject("furryAuthors", furryAuthorsMap)
    return furryAuthorsMap
}

function updatePixivAuthors() {
    let furryAuthors = getFurryAuthors()
    let pixivAuthors = getFromCacheObject("pixivAuthors")
    if (!pixivAuthors) pixivAuthors = {}
    pixivAuthors = Object.assign(pixivAuthors, furryAuthors)
    putInCacheObject("pixivAuthors", pixivAuthors, cacheSaveSeconds)
    sleepToast("\n🐺 兽人作者\n\n ✅ 已导入 兽人作者 Pixiv ID", 1)
    return pixivAuthors
}