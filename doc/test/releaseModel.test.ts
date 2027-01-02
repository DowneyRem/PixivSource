import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isNormalizedRelease, parseReleaseCacheEntry } from '../.vitepress/theme/utils/releaseModel.ts'

const release = {
    tag_name: '1.0.0',
    prerelease: false,
    published_at: '2026-01-02T00:00:00Z',
    body: '<p>ok</p>',
    html_url: 'https://github.com/Foo/Bar/releases/tag/1.0.0',
    assets: [{
        id: 1,
        name: 'app.apk',
        browser_download_url: 'https://example.com/app.apk',
        size: 3,
    }],
}

describe('parseReleaseCacheEntry', () => {
    it('只接受清洗后的发行列表', () => {
        const parsed = parseReleaseCacheEntry(JSON.stringify({ time: 10, ttl: 20, data: [release] }))
        assert.equal(parsed?.time, 10)
        assert.equal(parsed?.ttl, 20)
        assert.equal(parsed?.data[0].tag_name, '1.0.0')
        assert.equal(isNormalizedRelease(parsed?.data[0]), true)
    })

    it('坏数据和缺字段当成没有缓存', () => {
        assert.equal(parseReleaseCacheEntry('not json'), null)
        assert.equal(parseReleaseCacheEntry('{"time":1,"ttl":2,"data":[{"tag_name":"1.0"}]}'), null)
        assert.equal(parseReleaseCacheEntry('{"time":1,"ttl":2,"data":"release"}'), null)
        assert.equal(parseReleaseCacheEntry('{"time":"1","ttl":2,"data":[]}'), null)
    })
})
