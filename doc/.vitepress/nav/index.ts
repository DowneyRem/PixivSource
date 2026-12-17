import * as zhCN from './zh-CN'
import * as zhTW from './zh-TW'
import * as en from './en'
import { validateLocaleNavigation } from './validate'

validateLocaleNavigation('root', 'zh-CN', zhCN.nav, zhCN.sidebar)
validateLocaleNavigation('zh-TW', 'zh-TW', zhTW.nav, zhTW.sidebar)
validateLocaleNavigation('en', 'en', en.nav, en.sidebar)

export const localeNav = {
    root: { nav: zhCN.nav, sidebar: zhCN.sidebar },
    'zh-TW': { nav: zhTW.nav, sidebar: zhTW.sidebar },
    en: { nav: en.nav, sidebar: en.sidebar },
} as const
