import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { readFriendGroups } from '../.vitepress/theme/utils/friendLinkGroups.ts'

describe('readFriendGroups', () => {
    it('丢掉隐藏项和缺链接的项，保留名称和图标', () => {
        const groups = readFriendGroups([
            {
                title: '阅读',
                anchor: 'Application',
                items: [
                    { name: 'Sigma', link: 'https://example.com/a', icon: '/img/a.png', lang: 'zh' },
                    { name: '隐藏', link: 'https://example.com/b', hide: true },
                    { name: '缺链接' },
                ],
            },
            { title: '空', items: [] },
            { items: [{ name: '无标题', link: 'https://example.com/c' }] },
        ])

        assert.deepEqual(groups, [{
            title: '阅读',
            anchor: 'Application',
            items: [{ name: 'Sigma', link: 'https://example.com/a', icon: '/img/a.png', lang: 'zh' }],
        }])
    })
})
