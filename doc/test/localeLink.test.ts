import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { localeLink } from '../.vitepress/nav/helpers.ts'

const root = localeLink('root')
const tw = localeLink('zh-TW')
const en = localeLink('en')

describe('localeLink', () => {
    it('给站内路径补上对应语言前缀', () => {
        assert.equal(root('Download'), '/Download')
        assert.equal(root('/Download'), '/Download')
        assert.equal(tw('Download'), '/zh-TW/Download')
        assert.equal(tw('/Summary/2026'), '/zh-TW/Summary/2026')
        assert.equal(en('QuickStart'), '/en/QuickStart')
    })

    it('空路径不带尾斜杠，根路径带尾斜杠', () => {
        assert.equal(root(''), '/')
        assert.equal(root('/'), '/')
        assert.equal(tw(''), '/zh-TW')
        assert.equal(tw('/'), '/zh-TW/')
        assert.equal(en(''), '/en')
        assert.equal(en('/'), '/en/')
    })

    it('外链、协议和锚点保持原样', () => {
        assert.equal(root('https://downeyrem.pages.dev/'), 'https://downeyrem.pages.dev/')
        assert.equal(tw('//cdn.example/a'), '//cdn.example/a')
        assert.equal(en('mailto:a@b.com'), 'mailto:a@b.com')
        assert.equal(root('legado:import'), 'legado:import')
        assert.equal(tw('#section'), '#section')
    })

    it('合并重复斜杠，并保留路径自己的尾斜杠', () => {
        assert.equal(root('a//b'), '/a/b')
        assert.equal(tw('/a//b/'), '/zh-TW/a/b/')
        assert.equal(en('Download/'), '/en/Download/')
    })
})
