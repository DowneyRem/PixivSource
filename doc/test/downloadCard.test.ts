import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc'

const source = readFileSync(
    new URL('../.vitepress/theme/components/DownloadCard.vue', import.meta.url),
    'utf8',
)
const { descriptor } = parse(source, { filename: 'DownloadCard.vue' })
const script = compileScript(descriptor, { id: 'download-card' })
const template = compileTemplate({
    source: descriptor.template?.content ?? '',
    filename: 'DownloadCard.vue',
    id: 'download-card',
    compilerOptions: {
        bindingMetadata: script.bindings,
    },
})

describe('DownloadCard', () => {
    it('props 有类型，手写更新日志不再直接 v-html', () => {
        assert.equal(template.errors.length, 0)
        assert.equal(source.includes('type: Object'), false)
        assert.match(source, /defineProps<\{/)
        assert.match(source, /release\?: NormalizedRelease \| null/)
        assert.equal(source.includes('cardItem.changelog'), false)
        assert.equal(source.includes('v-html="cardItem.changelog"'), false)
        assert.match(source, /v-html="displayRelease\.body"/)
        assert.deepEqual(
            [...source.matchAll(/v-html="([^"]+)"/g)].map((match) => match[1]),
            ['displayRelease.body'],
        )
    })
})