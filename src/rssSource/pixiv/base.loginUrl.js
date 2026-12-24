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
function checkLogin() {
    return !JSON.stringify(java.ajax(urlSelfInfo())).error
}
function urlSelfInfo() {
    return `https://www.pixiv.net/ajax/settings/self`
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
        if (location) java.ajax(location)
        sleepToast(`🔙 退出账号\n\n✅ 退出成功\n登录请点击【登录账号】进行登录`)
        removeCookie(); removeCache(); removeCacheList()
    } else {
        sleepToast(`🔙 退出账号\n\n⚠️ 退出失败`)
    }
}

function removeCookie() {
    const {java, cookie} = this
    cookie.removeCookie('https://www.pixiv.net')
    cookie.removeCookie('https://accounts.pixiv.net')
    // cookie.removeCookie('https://accounts.google.com')
    // cookie.removeCookie('https://api.weibo.com')
}
function removeCache() {
    const {java, cache} = this
    cache.delete("pixivUid")
    cache.delete("pixivCookie")
    cache.delete("pixivPhpSessionId")
    cache.delete("pixivCsrfToken")
    cache.delete("PixivHeaders")
}
function removeCacheList() {
    const {java, cache} = this
    let list = this.getFromCacheObject("likeNovels")
    if (list) list.forEach(item => cache.delete(`collect${item}`))
    cache.delete("likeNovels")
    cache.delete("watchedSeries")
}

function putInCache(name, object, saveSeconds) {
    const {java, cache} = this
    if (saveSeconds === undefined) saveSeconds = 0
    if (object) {
        cache.put(name, object, saveSeconds)
    }
}
function getFromCache(name) {
    const {java, cache} = this
    let object = cache.get(name)
    if (object === undefined) return null  // 兼容源阅
    return object
}

function putInCacheObject(objectName, object, saveSeconds) {
    if (object === undefined) object = null
    if (saveSeconds === undefined) saveSeconds = 0
    cache.put(objectName, JSON.stringify(object), saveSeconds)
}

function getFromCacheObject(objectName) {
    let object = cache.get(objectName)
    if (object === undefined) return null  // 兼容源阅，避免 parse 报错
    return JSON.parse(object)
}

function statusMsg(status) {
    if (status === true) return "✅ 已开启"
    else if (status === false) return "🚫 已关闭"
    else if (status === undefined) return "🈚️ 未设置"
}

const settingsName = {
    "ADD_CHAPTER_INDEX": "🔢 章节编号",
    "AUTO_LIKE_NOVELS": "❤️ 自动收藏",
    "COMBINE_NOVELS": "📚 整合系列",
}

function editSettings(settingName) {
    let msg, status
    let settings = getFromCacheObject("pixivSettings")
    // if (!settings) settings = setDefaultSettings()
    if (!!settings[settingName]) {
        status = settings[settingName] = !settings[settingName]
    } else {
        status = settings[settingName] = true
    }
    putInCacheObject("pixivSettings", settings)
    msg = `\n\n${statusMsg(status)}　${settingsName[settingName]}`
    sleepToast(msg)
}

