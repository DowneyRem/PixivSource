/**
 * 界面短句。繁体在这里手写。
 * Markdown 正文仍由 doc/scripts/ConvertChinese.js 用 OpenCC 从 doc/zh-CN 生成，不读这张表。
 * 只保留站点 locale：zh-CN、zh-TW、en-US。
 */
export const UI_LOCALES = ['zh-CN', 'zh-TW', 'en-US'] as const
export type UiLocale = (typeof UI_LOCALES)[number]

export function uiRow(zhCN: string, zhTW: string, enUS: string): Record<UiLocale, string>
export function uiRow(zhCN: string[], zhTW: string[], enUS: string[]): Record<UiLocale, string[]>
export function uiRow(
    zhCN: string | string[],
    zhTW: string | string[],
    enUS: string | string[],
): Record<UiLocale, string | string[]> {
    return { 'zh-CN': zhCN, 'zh-TW': zhTW, 'en-US': enUS }
}

const row = uiRow

export const uiMessages = {
    'updateTime.label': row('更新时间', '更新時間', 'Last Updated'),
    'backToTop.title': row('返回顶部', '回到頂部', 'Back to top'),
    'downToDiscuss.title': row('跳转到评论区', '跳到評論區', 'Jump to comments'),
    'teamGroups.sponsor': row('打赏', '贊助', 'Sponsor'),

    'pwa.message': row('发现新版本，是否立即刷新？', '發現新版本，是否立即重新整理？', 'A new version is available. Refresh now?'),
    'pwa.refresh': row('立即刷新', '立即重新整理', 'Refresh'),
    'pwa.close': row('暂不更新', '暫不更新', 'Later'),

    'sponsor.afdian': row('爱发电', '愛發電', 'Afdian'),
    'sponsor.alipay': row('支付宝转账', '支付寶轉帳', 'Alipay'),
    'sponsor.wechat': row('微信赞赏', '微信讚賞', 'WeChat Reward'),

    'friendLink.title': row('友情链接', '友情鏈接', 'Friend Links'),

    'importAction.import.title': row('⚡️ 快速导入', '⚡️ 快速匯入', '⚡️ Quick Import'),
    'importAction.download.title': row('🚀 一键导入', '🚀 一鍵匯入', '🚀 One-Click Import'),

    'downloadList.title': row('⬇️ 开源阅读 软件下载', '⬇️ 開源閱讀 軟件下載', '⬇️ Legado Download Center'),
    'downloadList.legadoTitle': row('🏛️ 开源阅读及其分支', '🏛️ 開源閱讀及其分支', '🏛️ Legado & Forks'),
    'downloadList.thirdPartyTitle': row('🎀 第三方阅读软件', '🎀 第三方閱讀軟件', '🎀 Third-Party Apps'),
    'downloadList.showAll': row('显示所有分支版本', '顯示所有分支版本', 'Show all forks versions'),
    'downloadList.moreLink': row('更多平台更多软件，详见：', '更多平台更多軟件，詳見：', 'For more platforms and apps, see: '),
    'downloadList.moreBtn': row('📚 软件合集', '📚 軟件合集', '📚 App Collection'),
    'downloadList.copyright': row(
        '本页面仅为软件聚合下载，应用版权归原作者所有',
        '本頁面僅為軟件聚合下載，應用版權歸原作者所有',
        'This page is for aggregation only. Copyright belongs to the original authors.',
    ),

    'downloadCard.changelog': row('更新内容', '更新內容', 'Changelog'),
    'downloadCard.prerelease': row('(预发布版)', '(預發布版)', '(Pre-release)'),
    'downloadCard.goWeb': row('前往网页端下载', '前往網頁端下載', 'View on Web to Download'),
    'downloadCard.collapse': row('收起部分版本 🔼', '收起部分版本 🔼', 'Collapse Versions 🔼'),
    'downloadCard.expand': row('展开更多版本 ({count}+) 🔽', '展開更多版本 ({count}+) 🔽', 'Expand More Versions ({count}+) 🔽'),
    'downloadCard.expandOthers': row('展开其他版本 ({count}) 🔽', '展開其他版本 ({count}) 🔽', 'Show other versions ({count}) 🔽'),
    'downloadCard.manual': row('手动维护', '手動維護', 'Manual Registry'),
    'downloadCard.downloadNow': row('立即下载', '立即下載', 'Download Now'),

    'notFound.title': row('404', '404', '404'),
    'notFound.emoji': row('🐲💤', '🐲💤', '🐲💤'),
    'notFound.heading': row(
        '嘘！你走进了龙穴的深处……',
        '噓！你走進了龍穴的深處……',
        "Shh! You've wandered into the depths of the Dragon's Lair...",
    ),
    'notFound.desc.line1': row(
        '你在这错综复杂的龙穴迷路了',
        '你在這錯綜複雜的龍穴迷路了',
        "You've lost your way in this maze of a dragon's den.",
    ),
    'notFound.desc.line2Name': row('唐龙龙', '唐龍龍', 'Downey Rem'),
    'notFound.desc.line2Rest': row(
        '正在角落里打盹，尾巴尖还一晃一晃的',
        '正在角落裡打盹，尾巴尖還一晃一晃的',
        ' is dozing in the corner, his tail tip twitching.',
    ),
    'notFound.desc.line3': row(
        '趁他还没被你的脚步声吵醒，赶紧原路溜回去吧！',
        '趁他還沒被你的腳步聲吵醒，趕緊原路溜回去吧！',
        "Before you wake him, you'd better sneak back out!",
    ),
    'notFound.btnHome': row('🏰 逃回入口', '🏰 逃回入口', '🏰 Escape to Entrance'),
    'notFound.btnBack': row('🐾 回溯足迹', '🐾 回溯足跡', '🐾 Trace Steps Back'),
    'notFound.tip': row(
        '温馨提示：如果听到低沉的呼噜声，那是龙在做梦',
        '溫馨提示：如果聽到低沉的呼嚕聲，那是龍在做夢',
        "Tip: If you hear a low rumbling, that's just the dragon dreaming.",
    ),
    'notFound.wip.emoji': row('📝🐲', '📝🐲', '📝🐲'),
    'notFound.wip.heading': row('页面建设中', '頁面建設中', 'Work in Progress'),
    'notFound.wip.desc.line1': row(
        '此版本页面尚未编写完成。',
        '此版本頁面尚未編寫完成。',
        'This version is still being drafted.',
    ),
    'notFound.wip.desc.line2Name': row('唐龙龙', '唐龍龍', 'Downey Rem'),
    'notFound.wip.desc.line2Rest': row(
        '正在忙着翻译卷轴。',
        '正在忙著翻譯卷軸。',
        ' is busy translating the scrolls.',
    ),
    'notFound.wip.desc.line3': row(
        '你可以先查看简体中文版本！',
        '你可以先查看簡體中文版本！',
        'You can check the Simplified Chinese version for now!',
    ),
    'notFound.wip.btnHome': row('🀄️ 查看简体中文版', '🀄️ 查看簡體中文版', '🀄️ View Simplified Chinese'),

    'summarySponsor.title': row('投喂作者', '投餵作者', 'Sponsor'),
    'summarySponsor.name': row('唐尼瑞姆', '唐尼瑞姆', 'DowneyRem'),
    'summarySponsor.icon': row('🐲', '🐲', '🐲'),
    'summarySponsor.lead': row(
        ['如果书源帮到了你，欢迎投喂本龙', '你的鼓励是持续更新的动力～'],
        ['如果書源幫到了你，歡迎投餵本龍', '你的鼓勵是持續更新的動力～'],
        ['If this helped, consider buying this dragon a coffee!', 'Your support keeps the updates and fixes flying in~'],
    ),
    'summarySponsor.perksLead': row('你将获得：', '你將獲得：', "What you'll get:"),
    'summarySponsor.perks': row(
        ['加入书源反馈群', '赞助书源的上游开发者', '解锁部分幕后开发内容', '新功能意见优先反馈权'],
        ['加入書源反饋群', '贊助書源的上游開發者', '解鎖部分幕後開發內容', '新功能意見優先反饋權'],
        [
            'Your name on the public Thanks list',
            'Access to the exclusive feedback, testing group',
            'Supporting upstream developers of the project',
            'Unlock behind-the-scenes content',
            'Voting power on upcoming features',
        ],
    ),
    'summarySponsor.important': row(
        '投喂时，可在【留言】中留下【书源】和【你的ID/昵称】',
        '投餵時，可在【留言】中留下【書源】和【你的ID/暱稱】',
        'Feel free to leave your nickname and mention "PixivSource" in the message, so I can add you to the thanks list!',
    ),
    'summarySponsor.tipBefore': row(
        '如果暂时没有投喂的打算，可以去',
        '如果暫時沒有投餵的打算，可以去',
        'If you are not planning to donate now, you can support by ⭐️ starring the',
    ),
    'summarySponsor.tipLabel': row('GitHub', 'GitHub', 'GitHub repository'),
    'summarySponsor.tipAfter': row('帮本龙点个 ⭐️ Star', '幫本龍點個 ⭐️ Star', ''),
    'summarySponsor.repo': row(
        'https://github.com/DowneyRem/PixivSource',
        'https://github.com/DowneyRem/PixivSource',
        'https://github.com/DowneyRem/PixivSource',
    ),

    'importRedirect.title': row('🚀 一键导入 阅读资源', '🚀 一鍵匯入 閱讀資源', '🚀 One-Click Import'),
    'importRedirect.selectType': row('请选择导入类型', '請選擇匯入類型', 'Select Import Type'),
    'importRedirect.clear': row('清空内容', '清空內容', 'Clear'),
    'importRedirect.placeholder': row(
        '粘贴 http(s) 链接、legado:// 协议，或者直接粘贴书源 JSON 源码...',
        '粘貼 http(s) 鏈接、legado:// 協議，或者直接粘貼書源 JSON 源碼...',
        'Paste http(s) link, legado:// protocol, or copy-paste book source JSON code directly...',
    ),
    'importRedirect.jsonError': row(
        'JSON 格式错误，请检查后再导入',
        'JSON 格式錯誤，請檢查後再匯入',
        'Invalid JSON format, please verify before importing',
    ),
    'importRedirect.btnUpload': row(
        '⏳ 正在通过 Cloudflare 分流打包...',
        '⏳ 正在通過 Cloudflare 分流打包...',
        '⏳ Bundling via Cloudflare Workers...',
    ),
    'importRedirect.btnSubmit': row('确认导入至阅读', '確認匯入至閱讀', 'Confirm Import to Legado'),
    'importRedirect.redirectTitle': row('正在拉起阅读 App', '正在拉起閱讀 App', 'Launching Legado App'),
    'importRedirect.redirectDesc': row(
        '如果已安装开源阅读，应用将立即拉起...',
        '如果已安裝開源閱讀，應用將立即拉起...',
        'If you have Legado installed, it should launch automatically...',
    ),
    'importRedirect.manualRedirect': row(
        '没有反应？点击手动跳转',
        '沒有反應？點擊手動跳轉',
        'No response? Click here to redirect manually',
    ),
    'importRedirect.footer': row(
        '适配 开源阅读 3.0 及其兼容版本',
        '適配 開源閱讀 3.0 及其兼容版本',
        'Compatible with Legado 3.0 and its forks',
    ),
    'importRedirect.gatewayError': row(
        '云端数据流转通道建立失败，请检查网络或确认暗号凭证是否对齐。',
        '雲端數據流轉通道建立失敗，請檢查網絡或確認暗號憑證是否對齊。',
        'Cloudflare data tunnel failed. Please check your connection or token.',
    ),
    'importRedirect.noGateway': row(
        '未配置云端网关，暂时无法完成 JSON 解析托管。请直连引入 URL。',
        '未配置雲端網關，暫時無法完成 JSON 解析託管。請直連引入 URL。',
        'Cloud cloud gateway unconfigured. JSON code hosting is unavailable. Please use direct URL.',
    ),
    'importRedirect.types.importonline': row('自动', '自動', 'Auto'),
    'importRedirect.types.bookSource': row('书源', '書源', 'Book'),
    'importRedirect.types.rssSource': row('订阅源', '訂閱源', 'RSS'),
    'importRedirect.types.replaceRule': row('替换规则', '替換規則', 'Replace'),
    'importRedirect.types.textTocRule': row('目录规则', '目錄規則', 'TOC'),
    'importRedirect.types.httpTTS': row('朗读引擎', '朗讀引擎', 'TTS'),
    'importRedirect.types.theme': row('主题样式', '主題樣式', 'Theme'),
    'importRedirect.types.readConfig': row('阅读排版', '閱讀排版', 'Layout'),
    'importRedirect.types.book': row('添加书架', '添加書架', 'Bookshelf'),
}

export type UiMessageKey = keyof typeof uiMessages

const TRADITIONAL_REGIONS = new Set(['TW', 'HK', 'MO', '158', '344', '446'])

/**
 * 简体收成 zh-CN，繁体收成 zh-TW。
 * 港澳台走 zh-TW。带 Hant 的也走 zh-TW，带 Hans 的走 zh-CN。
 * 英文走 en-US。其余用站点默认 zh-CN。
 */
export function resolveUiLocale(lang: string): UiLocale {
    const subtags = lang.trim().replace(/_/g, '-').split('-').filter(Boolean)
    const language = subtags[0]?.toLowerCase() ?? ''
    if (!language) return 'zh-CN'
    if (language === 'en') return 'en-US'
    if (language !== 'zh') return 'zh-CN'

    let script: 'hans' | 'hant' | null = null
    let region = ''
    for (const subtag of subtags.slice(1)) {
        const lower = subtag.toLowerCase()
        if (lower === 'hans' || lower === 'chs') {
            script = 'hans'
            continue
        }
        if (lower === 'hant' || lower === 'cht') {
            script = 'hant'
            continue
        }
        if (/^[a-z]{2}$/i.test(subtag) || /^\d{3}$/.test(subtag)) {
            region = subtag.toUpperCase()
        }
    }

    if (TRADITIONAL_REGIONS.has(region)) return 'zh-TW'
    if (script === 'hant') return 'zh-TW'
    return 'zh-CN'
}

export function lookupUiMessage<K extends UiMessageKey>(
    locale: UiLocale,
    key: K,
): (typeof uiMessages)[K][UiLocale] {
    return uiMessages[key][locale]
}
