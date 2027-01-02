import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { shouldMountGiscus } from '../.vitepress/theme/utils/giscus.ts'

describe('shouldMountGiscus', () => {
    it('缺省和显式打开都挂载', () => {
        assert.equal(shouldMountGiscus({}), true)
        assert.equal(shouldMountGiscus({ comment: undefined }), true)
        assert.equal(shouldMountGiscus({ comment: true }), true)
        assert.equal(shouldMountGiscus({ layout: 'doc', comment: 1 }), true)
    })

    it('false、0、空字符串和 null 都不挂载', () => {
        assert.equal(shouldMountGiscus({ comment: false }), false)
        assert.equal(shouldMountGiscus({ comment: 0 }), false)
        assert.equal(shouldMountGiscus({ comment: '' }), false)
        assert.equal(shouldMountGiscus({ comment: null }), false)
    })

    it('首页不挂载，即使 comment 为真', () => {
        assert.equal(shouldMountGiscus({ layout: 'home' }), false)
        assert.equal(shouldMountGiscus({ layout: 'home', comment: true }), false)
    })
})
