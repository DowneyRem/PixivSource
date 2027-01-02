import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { UI_LOCALES, lookupUiMessage, resolveUiLocale, uiMessages } from '../.vitepress/theme/i18n/messages.ts'

describe('uiMessages', () => {
    it('每条只保留站点已有的三种 locale', () => {
        for (const [key, row] of Object.entries(uiMessages)) {
            assert.deepEqual(
                Object.keys(row).sort(),
                [...UI_LOCALES].sort(),
                key,
            )
        }
    })

    it('没有 ja-JP、zh-HK 这类站点不存在的语言', () => {
        const banned = ['ja-JP', 'zh-HK', 'zh-Hant', 'ja']
        for (const row of Object.values(uiMessages)) {
            for (const code of banned) {
                assert.equal(code in row, false)
            }
        }
    })

    it('繁体和港澳台走 zh-TW，简体走 zh-CN', () => {
        assert.equal(resolveUiLocale('zh-CN'), 'zh-CN')
        assert.equal(resolveUiLocale('zh-Hans'), 'zh-CN')
        assert.equal(resolveUiLocale('zh-Hans-CN'), 'zh-CN')
        assert.equal(resolveUiLocale('zh-SG'), 'zh-CN')
        assert.equal(resolveUiLocale('zh'), 'zh-CN')
        assert.equal(resolveUiLocale('zh-TW'), 'zh-TW')
        assert.equal(resolveUiLocale('zh-HK'), 'zh-TW')
        assert.equal(resolveUiLocale('zh-MO'), 'zh-TW')
        assert.equal(resolveUiLocale('zh-Hant'), 'zh-TW')
        assert.equal(resolveUiLocale('zh-Hant-HK'), 'zh-TW')
        assert.equal(resolveUiLocale('zh-Hant-CN'), 'zh-TW')
        assert.equal(resolveUiLocale('zh-Hans-TW'), 'zh-TW')
        assert.equal(resolveUiLocale('zh_HK'), 'zh-TW')
        assert.equal(resolveUiLocale('ZH-tw'), 'zh-TW')
        assert.equal(resolveUiLocale('en-US'), 'en-US')
        assert.equal(resolveUiLocale('en'), 'en-US')
        assert.equal(resolveUiLocale('ja-JP'), 'zh-CN')
        assert.equal(resolveUiLocale(''), 'zh-CN')
    })

    it('保留手写繁体，不把短句收成简转繁', () => {
        assert.equal(lookupUiMessage('zh-TW', 'pwa.refresh'), '立即重新整理')
        assert.equal(lookupUiMessage('zh-TW', 'teamGroups.sponsor'), '贊助')
        assert.equal(lookupUiMessage('zh-TW', 'updateTime.label'), '更新時間')
        assert.equal(lookupUiMessage('en-US', 'teamGroups.sponsor'), 'Sponsor')
        assert.equal(lookupUiMessage('zh-CN', 'downloadList.title'), '⬇️ 开源阅读 软件下载')
        assert.equal(lookupUiMessage('en-US', 'importRedirect.title'), '🚀 One-Click Import')
        assert.equal(lookupUiMessage('zh-TW', 'notFound.desc.line2Rest'), '正在角落裡打盹，尾巴尖還一晃一晃的')
        assert.equal(lookupUiMessage('zh-CN', 'summarySponsor.perks').length, 4)
        assert.equal(lookupUiMessage('en-US', 'summarySponsor.perks').length, 5)
    })
})
