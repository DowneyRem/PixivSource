import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
    isTranslatingPage,
    localePrefixesFromLocales,
    normalizeRoutePath,
    stripLocalePrefix,
    toSimplifiedPath,
} from '../.vitepress/theme/utils/notFoundPath.ts'

const locales = {
    root: { label: '简体中文', link: '/' },
    'zh-TW': { link: '/zh-TW/' },
    en: { link: '/en/' },
    custom: { link: '/zh' },
}
const prefixes = localePrefixesFromLocales(locales)

describe('localePrefixesFromLocales', () => {
    it('丢掉根语言，长前缀排在短前缀前面', () => {
        assert.deepEqual(localePrefixesFromLocales(undefined), [])
        assert.deepEqual(prefixes, ['zh-TW', 'en', 'zh'])
    })
})

describe('stripLocalePrefix', () => {
    it('按更长的前缀剥离，根地址回到 /', () => {
        assert.equal(stripLocalePrefix('/zh-TW/Download', prefixes), '/Download')
        assert.equal(stripLocalePrefix('/zh/Download', prefixes), '/Download')
        assert.equal(stripLocalePrefix('/zh-TW', prefixes), '/')
        assert.equal(stripLocalePrefix('/en', prefixes), '/')
        assert.equal(stripLocalePrefix('/Download', prefixes), '/Download')
        assert.equal(toSimplifiedPath('/zh-TW/Summary/', prefixes), '/Summary')
    })
})

describe('normalizeRoutePath', () => {
    it('去掉查询、重复斜杠、尾斜杠和末尾 index，并解码路径', () => {
        assert.equal(normalizeRoutePath('/Download?x=1#y'), '/Download')
        assert.equal(normalizeRoutePath('//Download/'), '/Download')
        assert.equal(normalizeRoutePath('/Summary/index'), '/Summary')
        assert.equal(normalizeRoutePath('/Summary/INDEX'), '/Summary')
        assert.equal(normalizeRoutePath('%E4%B8%8B%E8%BD%BD'), '/下载')
        assert.equal(normalizeRoutePath('%'), '/%')
        assert.equal(normalizeRoutePath(''), '/')
    })
})

describe('isTranslatingPage', () => {
    const routes = ['/Download', '/Summary/index', '/下载', '/404']

    it('简体已有这篇才显示翻译中', () => {
        assert.equal(isTranslatingPage('/Download', prefixes, routes), false)
        assert.equal(isTranslatingPage('/en/Download', prefixes, routes), true)
        assert.equal(isTranslatingPage('/zh-TW/Summary/', prefixes, routes), true)
        assert.equal(isTranslatingPage('/en/Missing', prefixes, routes), false)
        assert.equal(isTranslatingPage('/en/404', prefixes, routes), false)
        assert.equal(isTranslatingPage('/zh-TW/%E4%B8%8B%E8%BD%BD', prefixes, routes), true)
        assert.equal(isTranslatingPage('/en/Download?x=1', prefixes, routes), true)
        assert.equal(isTranslatingPage('/en//Download', prefixes, routes), true)
    })
})
