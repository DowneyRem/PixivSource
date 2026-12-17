var util = objParse(String(java.get("util")))
var seriesSet = new Set();  // 存储seriesID

function objParse(obj) {
    return JSON.parse(obj, (n, v) => {
        if (isFunctionString(v)) {
            return eval(`(${v})`)
        }
        return v;
    })
}

function handlerUserContracted() {
    return () => {
        const REQUEST_MAX_AUTHORS = 12; const REQUEST_MAX_NOVELS = 24
        const AUTHOR_NOVEL_NUM = 1
        let authors = []; let novelIds = []; let novels = []
        let resp = JSON.parse(result)
        let authorIds = resp.map(item => item.id)
        // java.log(JSON.stringify(authorIds))

        for (let i = 0; i < authorIds.length; i += REQUEST_MAX_AUTHORS) {
            let chunk = authorIds.slice(i, i + REQUEST_MAX_AUTHORS)
            authors = authors.concat(getAjaxJson(urlUsersDetailed(chunk)))
        }
        authors.forEach(item => {
            novelIds = novelIds.concat(item.novels.reverse().slice(0, AUTHOR_NOVEL_NUM))
        })

        for (let i = 0; i < novelIds.length; i += REQUEST_MAX_NOVELS) {
            let chunk = novelIds.slice(i, i + REQUEST_MAX_NOVELS)
            novels = novels.concat(getAjaxJson(urlNovelsDetailed(chunk)))
        }
        // java.log(JSON.stringify(novelIds))
        return util.formatNovels(util.handNovels(util.combineNovels(novels)))
    }
}

function handlerFollowLatest() {
    return () => {
        let resp = JSON.parse(result)
        return util.formatNovels(util.handNovels(util.combineNovels(resp)))
    }
}

function handlerUserNovels() {
    return () => {
        const REQUEST_MAX_NOVELS = 24; let novels = []
        let resp = JSON.parse(result)
        let novelIds = resp.novels

        for (let i = 0; i < novelIds.length; i += REQUEST_MAX_NOVELS) {
            let chunk = novelIds.slice(i, i + REQUEST_MAX_NOVELS)
            novels = novels.concat(getAjaxJson(urlNovelsDetailed(chunk)))
        }
        return util.formatNovels(util.handNovels(util.combineNovels(novels)))
    }
}

function handlerRegexNovels() {
    return () => {
        let result = java.webView(null, "https://linpx.ink", null)
        let match = result.match(RegExp('<div class="font-serif text-lg font-bold">(.*?)</div>'))
        if (!match) return []

        let name = match[1]
        let resp = getAjaxJson(urlSearchNovel(name, 1))
        if (resp.total !== undefined) {
            return util.formatNovels(util.handNovels(util.combineNovels(resp.novels)))
        }
        return []
    }
}

function handlerFactory() {
    if (baseUrl.includes("https://cdn.jsdelivr.net")) {
        return () => {updateSource(); return []}
    }
    if (baseUrl.includes("/fav/user")) {
        return handlerUserContracted()
    }
    if (baseUrl.includes("/pixiv/novels/recent")) {
        return handlerFollowLatest()
    }
    if (baseUrl.includes("pixiv/user")) {
        return handlerUserNovels()
    }
    if (baseUrl === "https://linpx.ink/") {
        return handlerRegexNovels()
    }
    else {
        return () => {startBrowser(baseUrl, ""); return []}
    }
}

(() => {
    return handlerFactory()()
})()