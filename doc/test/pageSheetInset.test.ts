import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { pageSheetInset, pageSheetPadding } from '../.vitepress/theme/utils/pageSheetInset.ts'

const sheetSources = ['SummaryYear.vue', 'SummaryIndex.vue'].map((name) =>
    readFileSync(new URL(`../.vitepress/theme/components/${name}`, import.meta.url), 'utf8'),
)

describe('pageSheetInset', () => {
    it('宽屏按 1080 内容盒两侧留白', () => {
        assert.equal(pageSheetPadding(1440), 60)
        assert.equal(pageSheetInset(1440, 1440), (1440 - 1080) / 2 + 60)
        assert.equal(pageSheetInset(1080, 1200), 60)
    })

    it('900 和 640 跟总结页 sheet 的左右 padding 同一档', () => {
        assert.equal(pageSheetPadding(900), 28)
        assert.equal(pageSheetPadding(901), 60)
        assert.equal(pageSheetPadding(640), 16)
        assert.equal(pageSheetInset(800, 800), 28)
        assert.equal(pageSheetInset(600, 600), 16)
    })

    it('总结页 sheet 仍是这组宽度和左右留白', () => {
        for (const source of sheetSources) {
            assert.match(source, /width:\s*min\(1080px,\s*100%\)/)
            assert.match(source, /padding:\s*\S+\s+60px\s/)
            assert.match(source, /@media \(max-width:\s*900px\)[\s\S]*?padding:\s*\S+\s+28px\s/)
            assert.match(source, /@media \(max-width:\s*640px\)[\s\S]*?padding:\s*\S+\s+16px\s/)
        }
    })
})
