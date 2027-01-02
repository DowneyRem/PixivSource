import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc'

const source = readFileSync(
    new URL('../.vitepress/theme/components/NotFound.vue', import.meta.url),
    'utf8',
)
const { descriptor } = parse(source, { filename: 'NotFound.vue' })
const script = compileScript(descriptor, { id: 'not-found' })
const template = compileTemplate({
    source: descriptor.template?.content ?? '',
    filename: 'NotFound.vue',
    id: 'not-found',
    compilerOptions: {
        bindingMetadata: script.bindings,
    },
})

describe('NotFound', () => {
    it('返回按钮调用脚本里的 goBack，不访问组件实例上的 window', () => {
        assert.equal(template.errors.length, 0)
        assert.equal(template.code.includes('window'), false)
        assert.match(template.code, /goBack/)
        assert.match(script.content, /globalThis\.history\.back\(/)
        assert.equal(source.includes('v-html'), false)
        assert.equal(template.code.includes('innerHTML'), false)
        assert.match(source, /<strong>/)
    })

    it('颜色跟主题变量走，不再写死色值', () => {
        for (const hex of ['#5d9b9d', '#4a9a6e', '#4a8284']) {
            assert.equal(source.includes(hex), false, hex)
        }
        assert.equal(source.includes('style="'), false)
        assert.equal(source.includes(':style'), false)
        assert.match(source, /var\(--vp-c-brand-1\)/)
        assert.match(source, /var\(--vp-c-green-1\)/)
        assert.match(source, /var\(--vp-c-text-1\)/)
        assert.match(source, /var\(--vp-c-text-2\)/)
    })
})
