var cacheSaveSeconds = 30*24*60*60  // 长期缓存 30 天
var cacheTempSeconds = 10*60*1000   // 冷却时间 10 分钟

function cacheGetAndSet(key, supplyFunc, requestUpdate) {
    const {java, cache} = this
    let timestamp = 0
    let v = this.getFromCacheObject(key)
    if (Array.isArray(v)) {
        try {
            timestamp = v[0].timestamp
        } catch (e) {
            timestamp = 0
        }
    } else if (v) {
        timestamp = v.timestamp
    }

    const isExpired = v && (new Date().getTime() >= timestamp + cacheTempSeconds)
    const isError = v && (v.error === true) && isExpired
    requestUpdate = requestUpdate && isExpired

    if (!v || requestUpdate || isError) {
        v = supplyFunc()
        let now = new Date().getTime()
        // getAjaxJson getWebviewJson 时间戳写入对象本身
        if (!Array.isArray(v)) {
            v = Object.assign({timestamp: now}, v)
        }
        // else {
        //     // getAjaxAllJson 时间戳写入第一个元素（读取时 v[0].timestamp）// 不重复写入
        //     if (v.length > 0) v[0] = Object.assign({timestamp: now}, v[0])
        // }
        this.putInCacheObject(key, v, cacheSaveSeconds)
    }
    return v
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
    const {java, cache} = this
    if (object === undefined) object = null
    if (saveSeconds === undefined) saveSeconds = 0
    if (objectName === "pixivSettings") {
        this._settings = object
    }
    cache.put(objectName, JSON.stringify(object), saveSeconds)
}
function getFromCacheObject(objectName) {
    const {java, cache} = this
    if (objectName === "pixivSettings" && this._settings) {
        return this._settings
    }
    let object = cache.get(objectName)
    if (object === undefined) return null  // 兼容源阅，避免 parse 报错
    return JSON.parse(object)
}

function isHtmlString(str) {
    return str.startsWith("<!DOCTYPE html>") || str.startsWith("<!doctype html>")
}
function isJsonString(str) {
    if (typeof str !== "string") return false
    str = str.trim()
    if (!str.startsWith("{") && !str.startsWith("[")) return false
    try {
        let result = JSON.parse(str)
        return typeof result === "object" && result !== null
    } catch(e) {
        return false
    }
}
function isFunctionString(str) {
    return typeof str == "string" && (
        str.trim().startsWith("function") ||
        RegExp(/^\s*(\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/).test(str)
    )
}

// login
function getCookie() {
    const {java, cache} = this
    return String(java.getCookie("https://www.pixiv.net/", null) || "")
}
function getPhpSessionId() {
    const PHPSESSID = /(?:^|;\s*|%3[Bb]\s*)PHPSESSID\s*(?:=|%3[Dd])\s*([^;\s]+)/i
    let match = this.getCookie().match(PHPSESSID)
    if (!match) return null
    else return match[1].trim()
}

function isLogin() {
    const MIN_SESSION_ID_LENGTH = 32
    let phpSessionId = this.getPhpSessionId()
    return String(phpSessionId).length > MIN_SESSION_ID_LENGTH
}
function checkLogin() {
    const {java, cache} = this
    return !JSON.stringify(java.ajax(urlSelfInfo())).error
}

function getPixivUid() {
    const {java, cache} = this
    if (this.isLogin()) {
        let pixivUid = this.getPhpSessionId().split("_")[0]
        java.log(`pixivUid: ${pixivUid}`)
        this.putInCache("pixivUid", pixivUid)
        return pixivUid
    } else {
        cache.delete("pixivUid")
        return null
    }
}
// 获取方法来自 Pixiv Previewer
// https://github.com/Ocrosoft/PixivPreviewer
function getCsrfToken() {
    const {java, cache} = this
    if (this.isLogin()) {
        let html = java.ajax("https://www.pixiv.net/")
        let pixivCsrfToken = html.match(/token\\":\\"([a-z0-9]{32})/)[1]
        this.putInCache("pixivCsrfToken", pixivCsrfToken)
        return pixivCsrfToken
    } else {
        cache.delete("pixivCsrfToken")
        return null
    }
}

// logout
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

function getAjaxJson(url, requestUpdate) {
    const {java, cache} = this
    return this.cacheGetAndSet(url, () => {
        return JSON.parse(java.ajax(url))
    }, requestUpdate)
}
function getAjaxAllJson(urls, requestUpdate) {
    const {java, cache} = this
    let batchKey = JSON.stringify(urls)
    return this.cacheGetAndSet(batchKey, () => {
        let results = []
        let now = new Date().getTime()
        let responses = java.ajaxAll(urls)
        for (let i in urls) {
            let data = JSON.parse(responses[i].body())
            data = Object.assign({timestamp: now}, data)
            results.push(data)
            this.putInCacheObject(urls[i], data, cacheSaveSeconds)
        }
        return results
    }, requestUpdate)
}
function getWebviewJson(url, parseFunc, requestUpdate) {
    const {java, cache} = this
    return this.cacheGetAndSet(url, () => {
        let html = java.webView(null, url, null)
        return JSON.parse(parseFunc(html))
    }, requestUpdate)
}

function getWebViewUA() {
    const {java, cache} = this
    let userAgent = this.getFromCache("userAgent")
    if (userAgent) return String(userAgent)

    userAgent = String(java.getWebViewUA())
    // java.log(`userAgent=${userAgent}`)
    this.putInCache("userAgent", userAgent, cacheSaveSeconds/4)
    return String(userAgent)
}
function startBrowser(url, title) {
    const {java, cache} = this
    if (!title) title = url
    let msg = ""
    let headers = {}
    headers["User-Agent"] = this.getWebViewUA()
    headers["Referer"] = "https://www.pixiv.net/"

    if (url.includes("https://www.pixiv.net")) {
        if (url.includes("settings")) msg += "⚙️ 账号设置"
        else msg += "⤴️ 分享插画"
        msg += "\n\n即将打开 Pixiv\n请确认已开启代理/梯子/VPN等"
    } else if (url.includes("github.com") || url.includes("github.io")) {
        if (url.includes("issues")) msg += "🐞 反馈问题"
        msg += "\n\n即将打开 Github\n请确认已开启代理/梯子/VPN等"
    }
    this.sleepToast(msg, 0.01)
    java.startBrowser(`${url}, ${JSON.stringify({headers: headers})}`, title)
}

function urlIllustUrl(illustId) {
    return `https://www.pixiv.net/artworks/${illustId}`
}
function urlIllustDetailed(illustId) {
    return `https://www.pixiv.net/ajax/illust/${illustId}?lang=zh`
}
function urlIllustsDetailed(userId, idList) {
    return `https://www.pixiv.net/ajax/user/${userId}/illusts?${idList.map(v => "ids[]=" + v).join("&")}`
}
function urlSeriesUrl(userId, seriesId) {
    return `https://www.pixiv.net/user/${userId}/series/${seriesId}`
}
function urlSeriesDetailed(seriesId, page) {
    if (page === undefined) page = 1
    return `https://www.pixiv.net/ajax/series/${seriesId}?p=${page}&lang=zh`
}

function urlUserAllWorks(userId) {
    return `https://www.pixiv.net/ajax/user/${userId}/profile/all?lang=zh`
}

function urlSearchArtwork(name, page) {
    return `https://www.pixiv.net/ajax/search/artworks/${encodeURI(name)}?word=${encodeURI(name)}&order=date_d&mode=all&p=${page}&s_mode=s_tc&type=all&lang=zh`
}
function urlSearchIllust(name, page) {
    return `https://www.pixiv.net/ajax/search/artworks/${encodeURI(name)}?word=${encodeURI(name)}&order=date_d&mode=all&p=${page}&s_mode=s_tc&type=illust&lang=zh`
}
function urlSearchManga(name, page) {
    return `https://www.pixiv.net/ajax/search/artworks/${encodeURI(name)}?word=${encodeURI(name)}&order=date_d&mode=all&p=${page}&s_mode=s_tc&type=manga&lang=zh`
}
function urlSearchUgoira(name, page) {
    return `https://www.pixiv.net/ajax/search/artworks/${encodeURI(name)}?word=${encodeURI(name)}&order=date_d&mode=all&p=${page}&s_mode=s_tc&type=ugoira&lang=zh`
}

function urlSearchIllustPremiumPreview(name) {
    return `https://www.pixiv.net/ajax/bookmarks/premium_preview/illusts?tag=${encodeURI(name)}&lang=zh`
}

// 完全匹配用户名
function urlSearchUser(name) {
    return `https://www.pixiv.net/search/users?nick=${encodeURI(name)}&s_mode=s_usr&nick_mf=1`
}
// function urlSearchUser(name, page, full) {
//     if (!page) page = 1
//     const fullUrl = full ? "s_usr_full": "s_usr"
//     return `https://www.pixiv.net/ajax/search/users?nick=${name}&s_mode=${fullUrl}&i=1&p=${page}&lang=zh`
// }

function urlCoverUrl(url) {
    const {java, cache} = this
    if (url && !url.trim()) return ""
    let headers = {"Referer": "https://www.pixiv.net/"}
    return `${url}, ${JSON.stringify({headers: headers})}`
}

function addZero(num) {
    return String(num).padStart(2, '0')
}
function dateFormat(str) {
    let time = new Date(str);
    let Y = time.getFullYear() + "年";
    let M = this.addZero(time.getMonth() + 1) + "月";
    let D = this.addZero(time.getDate()) + "日";
    return Y + M + D;
}
function timeFormat(str) {
    let time = new Date(str);
    let YY = time.getFullYear()
    let MM = this.addZero(time.getMonth() + 1)
    let DD = this.addZero(time.getDate())
    let hh = this.addZero(time.getHours())
    let mm = this.addZero(time.getMinutes())
    let ss = this.addZero(time.getSeconds())
    return `${YY}-${MM}-${DD} ${hh}:${mm}:${ss}`
}
function timeTextFormat(text) {
    return `${text.slice(0, 10)} ${text.slice(11, 19)}`
}

function sleep(seconds) {
    return Packages.java.lang.Thread.sleep(1000*seconds)
}
function sleepToast(text, seconds) {
    let {java} = this
    java.log(text)
    java.longToast(text)
    if (seconds === undefined) {seconds = 0.01}
    this.sleep(seconds)
}

function setDefaultSettings() {
    const {java, cache} = this
    let settings = {}
    settings.CONVERT_CHINESE = true     // 搜索：搜索时进行繁简转换
    settings.SHOW_ORIGINAL_LINK = true  // 目录：显示源链接
    settings.QUALITY_REGULAR = true     // 正文：图片质量，regular 或 original

    settings.FAST = false               // 全局：快速模式
    settings.DEBUG = false              // 全局：调试模式

    settings.SHOW_ADULT = true          // 发现：显示 默认发现
    settings.SHOW_GENERAL = false        // 发现：显示 常规小说
    settings.SHOW_NEW_ADULT = true      // 发现：显示 最新企划约稿 R18
    settings.SHOW_NEW_GENERAL = false   // 发现：显示 最新企划约稿 常规

    settings.SHOW_RANK_ADULT = true     // 发现：显示 排行榜单 R18
    settings.SHOW_RANK_GENERAL = false  // 发现：显示 排行榜单 常规
    settings.SHOW_ABOUT = true          // 发现：显示 书源相关

    settings.SHOW_SETTINGS = false      // 设置：显示 书源设置
    settings.SHOW_DISCOVER = false      // 设置：显示 发现设置
    this.putInCacheObject("pixivIllustSettings", settings)
    return settings
}
function checkSettings() {
    const {java, cache} = this
    let settings = this.getFromCacheObject("pixivIllustSettings")
    if (!settings) settings = this.setDefaultSettings()

    this.putInCacheObject("pixivIllustSettings", settings)
    return settings
}

function updateSource() {
    try {
        this.updateSourceHtml()
    } catch(e) {
        this.updateSourceLink()
    }
}

function updateSourceLink(){
    const {java, source} = this
    let sourceName
    if (source.bookSourceUrl.includes("pixiv")) sourceName = "pixiv"
    else if (source.bookSourceUrl.includes("furrynovel")) sourceName = "linpx"

    try {
        java.openUrl(`legado://import/importonline?src=https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/${sourceName}.json`)
    } catch (e) {
        java.openUrl(`legado://import/importonline?src=https://raw.githubusercontent.com/DowneyRem/PixivSource/main/${sourceName}.json`)
    }
}

function updateSourceHtml() {
    const {java, source} = this
    java.longToast("🆙 更新书源\n\nJsdelivr CDN 更新有延迟\nGithub 更新需代理")
    let onlineSource, comment, sourceName, sourceNameCapitalize, index = 0
    if (source.bookSourceUrl.includes("pixiv")) sourceName = "pixiv"
    else if (source.bookSourceUrl.includes("furrynovel")) sourceName = "linpx"
    sourceNameCapitalize = sourceName[0].toUpperCase() + sourceName.substring(1)

    if (source.bookSourceName.includes("备用")) index = 1
    else if (source.bookSourceName.includes("漫画")) index = 2
    if (source.bookSourceUrl.includes("furrynovel.com")) {
        sourceNameCapitalize = "FurryNovel"
        index = 1
    }

    try {
        let updateUrl = `https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/${sourceName}.json`
        onlineSource = JSON.parse(java.get(updateUrl,{'User-Agent': 'Mozilla/5.0 (Linux; Android 14)','X-Requested-With': 'XMLHttpRequest'}).body())[index]
        comment = onlineSource.bookSourceComment.split("\n")
    } catch (e) {
        try {
            let updateUrl = `https://raw.githubusercontent.com/DowneyRem/PixivSource/main/${sourceName}.json`
            onlineSource = JSON.parse(java.get(updateUrl,{'User-Agent': 'Mozilla/5.0 (Linux; Android 14)','X-Requested-With': 'XMLHttpRequest'}).body())[index]
            comment = onlineSource.bookSourceComment.split("\n")
        } catch (e) {
            onlineSource = {lastUpdateTime: new Date().getTime()}
            comment = source.bookSourceComment.split("\n")
        }
    }
    comment = onlineSource.bookSourceComment.split("\n")
    // onlineSource = source
    // comment = source.bookSourceComment.split("\n")

    let htm = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>更新 ${source.bookSourceName} 书源</title>
    <style> 
    table { text-align: center; margin: 0 auto; } .ann { display: flex; justify-content: center; align-items: center; height: 5vh; } 
    button { background-color: rgb(76, 175, 80); color: white; border: none; border-radius: 4px; height: 6vh; width: 30vw; overflow: hidden; } 
    button span { cursor: pointer; display: inline-block; position: relative; transition: 0.4s; } 
    button span:after { content: '>'; position: absolute; opacity: 0; top: 0; right: 30px; transition: 0.2s; } 
    button:active span { padding-right: 20px; } 
    button:active span:after { opacity: 1; right: -40px; }
    </style>
</head>

<body>
    <table border="1" cellspacing="0">
        <th colspan="2"> ${source.bookSourceName} 书源 
        <a href="https://pixivsource.pages.dev/FurryNovel">🔰 使用指南</a>
        || <a href="https://pixivsource.pages.dev/Sponsor">❤️ 赞助开发</a>
        </th>
        <tr>
            <td>☁️ 远程版本：${onlineSource.bookSourceComment.split("\n")[2].replace("书源版本：", "")}</td>
            <td>📆 更新：${timeFormat(onlineSource.lastUpdateTime)}</td>
        </tr>
        <tr>
            <td>📥 本地版本：${source.bookSourceComment.split("\n")[2].replace("书源版本：", "")}</td>
            <td>📆 更新：${timeFormat(source.lastUpdateTime)}</td>
        </tr> 
        <tr><td colspan="2" style="text-align: left;">${comment.slice(3, 9).join("<br>")}</td></tr>
        <tr><td colspan="2" style="text-align: left;">${comment.slice(comment.length-3, comment.length).join("<br>")}</td></tr>
    </table>
    
    <table border="0" cellspacing="20">
        <th colspan="2"> 更新 ${source.bookSourceName} 书源 </th>
        <tr><td><div class="ann">
            <a href="legado://import/importonline?src=https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/${sourceName}.json">
            <button><span>更新书源<br>(Jsdelivr CDN)</span></button>
            </a></div></td>
            
            <td><div class="ann">
            <a href="legado://import/importonline?src=https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/btsrk.json">
            <button><span>更新订阅<br>(Jsdelivr CDN)</span></button>
            </a></div></td>
        </tr>
        
        <tr><td><div class="ann">
            <a href="legado://import/importonline?src=https://raw.githubusercontent.com/DowneyRem/PixivSource/main/${sourceName}.json">
            <button><span>书源链接<br>(GitHub)</span></button>
            </a></div></td>
            
            <td><div class="ann">
            <a href="legado://import/importonline?src=https://raw.githubusercontent.com/DowneyRem/PixivSource/main/btsrk.json">
            <button><span>订阅链接<br>(GitHub)</span></button>
            </a></div></td>
        </tr>
        
        <tr><td><div class="ann">
            <a href="legado://import/importonline?src=https://codeberg.org/DowneyRem/PixivSource/raw/branch/main/${sourceName}.json">
            <button><span>备用书源链接<br>(Codeberg)</span></button>
            </a></div></td>
            
            <td><div class="ann">
            <a href="legado://import/importonline?src=https://codeberg.org/DowneyRem/PixivSource/raw/branch/main/btsrk.json">
            <button><span>备用订阅链接<br>(Codeberg)</span></button>
            </a></div></td>
        </tr>
    </table>
</body>
</html>`
    java.startBrowser(`data:text/html;charset=utf-8;base64, ${java.base64Encode(htm)}`, '更新书源')
    return []
}