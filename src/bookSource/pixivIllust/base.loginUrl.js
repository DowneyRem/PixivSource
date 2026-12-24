function login() {
    if (isLogin()) {
        sleepToast("️🅿️ 登录账号\n\n✅ 已经登录过账号了\n点击【🔙 退出账号】可切换账号")
        return false
    }

    let resp = java.startBrowserAwait(`https://accounts.pixiv.net/login,
    {"headers": {"User-Agent": ${getWebViewUA()}}}`, '登录账号', false)

    if (checkLogin()) {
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
        if (location) java.ajax(location)
        sleepToast(`🔙 退出账号\n\n✅ 退出成功\n登录请点击【登录账号】进行登录`)
        removeCookie(); removeCache(); removeCacheList()
    } else {
        sleepToast(`🔙 退出账号\n\n⚠️ 退出失败`)
    }
}

function getIllust() {}

function getPostBody(url, body, headers) {
    if (headers === undefined) headers = getFromCacheObject("pixivHeaders")
    if (isJsonString(body)) {
        headers["content-type"] = "application/json; charset=utf-8"
    } else if (typeof body === "string") {
        headers["content-type"] = "application/x-www-form-urlencoded; charset=utf-8"
    }
    try {
        java.log(`getPostBody(${url}, ${body}, ${headers})`)
        return JSON.parse(java.post(url, body, headers).body())
    } catch (e) {
        e = String(e)
        // sleepToast(e)
        // sleepToast(JSON.stringify(headers))
        if (e.includes("400")) sleepToast(`📤 getPostBody\n\n⚠️ 缺少 headers`, 1)
        else if (e.includes("403")) sleepToast(`📤 getPostBody\n\n⚠️ 缺少 cookie 或 cookie 过期`, 1)
        else if (e.includes("404")) sleepToast(`📤 getPostBody\n\n⚠️ 404 缺少 pixivCsrfToken `, 1)
        else if (e.includes("422")) sleepToast(`📤 getPostBody\n\n⚠️ 请求信息有误`, 1)
        return {error: true, errMsg:e}
    }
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

const searchSettingsName = {
    // "SEARCH_AUTHOR": "🔍 搜索作者",
    "CONVERT_CHINESE": "🀄️ 繁简通搜",
}
const catalogSettingsName = {
    "SHOW_ORIGINAL_LINK": "🔗 原始链接",
}
const contentSettingsName = {
    "QUALITY_REGULAR": "🖼️ 常规质量",
}
const modeSettingsName = {
    "FAST": "⏩ 快速模式",
    "DEBUG": "🐞 调试模式",
}
const illustSettingsName = Object.assign({},
    searchSettingsName,
    catalogSettingsName,
    contentSettingsName,
    modeSettingsName,
)
const discoverSettingsName = {
    "SHOW_ADULT": "🔞 默认发现",
    "SHOW_GENERAL": "🆗 常规插画",
    "SHOW_NEW_ADULT": "🔞 最新企划",
    "SHOW_NEW_GENERAL": "🆗 最新企划",

    "SHOW_RANK_ADULT": "🔞 排行榜单",
    "SHOW_RANK_GENERAL": "🆗 排行榜单",
    "SHOW_ABOUT": "📚 书源相关",
}
const menuSettingsName = {
    "SHOW_DISCOVER": "⚙️ 发现设置\n（书源编辑界面）",
    "SHOW_SETTINGS": "⚙️ 书源设置\n（书源编辑界面）",
}
const settingsName = Object.assign({},
    illustSettingsName,
    discoverSettingsName,
    menuSettingsName
)

function statusMsg(status) {
    if (status === true) return "✅ 已开启"
    else if (status === false) return "🚫 已关闭"
    else return "🈚️ 未设置"
}

// 检测快速模式修改的4个设置
function getSettingStatus(mode) {
    if (mode === undefined) mode = ""
    let keys = [], msgList = []
    let settings = getFromCacheObject("pixivIllustSettings")
    // if (mode === "FAST") {
    //     keys = Object.keys(fastSettingsName)
    if (mode.includes("DISCOVER")) {
        keys = Object.keys(discoverSettingsName)
    } else {
        keys = Object.keys(illustSettingsName)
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
}

function editSettings(settingName) {
    let msg, status
    let settings = getFromCacheObject("pixivIllustSettings")
    if (!settings) settings = setDefaultSettings()
    if (!!settings[settingName]) {
        status = settings[settingName] = !settings[settingName]
    } else {
        status = settings[settingName] = true
    }
    putInCacheObject("pixivIllustSettings", settings)

    if (settingName === "QUALITY_REGULAR") {
        msg = `\n\n${statusMsg(status)}　${settingsName[settingName]}\n\n`
        if (settings.QUALITY_REGULAR) msg += "图片质量设置为 regular "
        else msg += "图片质量设置为 original"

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

    // } else if (settingName in detailSettingsName) {
    //     try { java.refreshBookInfo() } catch(e) {}

    } else if (settingName in catalogSettingsName) {
        try { java.refreshBookToc() } catch(e) {}

    } else if (settingName in contentSettingsName) {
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
            sleepToast("💾 备份数据\n\n✅ 已导出书源数据 到剪贴板\n⚠️ 备份数据含有登录信息，请勿分享", 2)
            sleepToast("💾 备份数据\n\n✅ 已导出书源数据 到剪贴板\n⚠️ 备份数据含有登录信息，请勿分享", 2)
        } catch(e) {
            sleepToast("💾 备份数据\n\n⚠️ 书源导出数据失败")
        }
    }

    else if (isJsonString(variable)) {
        restoreData(JSON.parse(variable))
        sleepToast("💾 恢复数据\n\n✅ 已导入书源数据")
        try { java.upLoginData({"书源设置": ""})} catch(e) {}
    } else {
        sleepToast("💾 恢复数据\n\n⚠️ 输入数据出错，请检查数据格式（JSON）")
    }
}

function backupData() {
    let data = {}
    if (isLogin()) {
        data.pixivUid = getPixivUid() || ""
        data.pixivPhpSessionId = getPhpSessionId() || ""
        data.pixivCsrfToken = getCsrfToken() || ""
        data.pixivCookie = getCookie() || ""
    } else {
        data.pixivUid = ""
        data.pixivPhpSessionId = ""
        data.pixivCsrfToken = ""
        data.pixivCookie = ""
    }

    data.pixivSettings = getFromCacheObject("pixivIllustSettings")
    return JSON.stringify(data, null, 4)
}

function restoreData(data) {
    let pixivCookie = stripCfCookies(data?.pixivCookie)
    if (pixivCookie) {
        removeCookie()
        putInCache("pixivCookie", pixivCookie, 60 * 60)

        cookie.setCookie("https://www.pixiv.net", pixivCookie)
        cookie.setCookie("https://accounts.pixiv.net", pixivCookie)
        try { cookie.setWebCookie("https://www.pixiv.net", pixivCookie) } catch (e) {}
        try { cookie.setWebCookie("https://accounts.pixiv.net", pixivCookie) } catch (e) {}
    }

    let pixivPhpSessionId = data.pixivPhpSessionId
    if (pixivPhpSessionId) putInCache("pixivPhpSessionId", pixivPhpSessionId)
    let pixivUid = data?.pixivUid
    if (pixivUid) putInCache("pixivUid", data?.pixivUid)
    let pixivCsrfToken = data?.pixivCsrfToken
    if (pixivCsrfToken) putInCache("pixivCsrfToken", data?.pixivCsrfToken)

    // 书源设置
    putInCacheObject("pixivIllustSettings", data?.pixivSettings)
    try {source.refreshExplore()} catch (e) {}
}

function stripCfCookies(cookieStr) {
    return cookieStr
        .replace(/;?\s*cf_clearance=[^;]*/g, '')
        .replace(/;?\s*__cf_bm=[^;]*/g, '')
        .replace(/^;\s*/, '')   // 防止开头多余的分号
        .trim()
}
