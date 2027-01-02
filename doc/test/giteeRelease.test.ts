import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseGiteeRepoPath, giteeReleaseTag, transformGiteeRelease } from '../.vitepress/theme/utils/giteeRelease.ts'
import { isNormalizedRelease } from '../.vitepress/theme/utils/releaseModel.ts'

describe('giteeReleaseTag', () => {
    it('beta 标签显示发行名里的版本，链接仍用 beta', () => {
        assert.deepEqual(
            giteeReleaseTag('beta', 'legado_app_3.26.122502'),
            { rawTag: 'beta', displayTag: '3.26.122502' }
        )
    })

    it('普通标签保持原样', () => {
        assert.deepEqual(
            giteeReleaseTag('3.26.070423', 'legado_app_3.26.070423'),
            { rawTag: '3.26.070423', displayTag: '3.26.070423' }
        )
    })
})

describe('parseGiteeRepoPath', () => {
    it('接受网页地址和 API 地址', () => {
        assert.equal(parseGiteeRepoPath('https://gitee.com/lyc486/legado-E'), 'lyc486/legado-E')
        assert.equal(
            parseGiteeRepoPath('https://gitee.com/api/v5/repos/lyc486/legado-E/releases'),
            'lyc486/legado-E',
        )
        assert.equal(parseGiteeRepoPath('https://github.com/Foo/Bar'), null)
    })
})

describe('transformGiteeRelease', () => {
    it('beta 显示版本号，链接仍指向 beta，并丢掉源码包', () => {
        const release = transformGiteeRelease({
            tag_name: 'beta',
            name: 'legado_app_3.26.122502',
            prerelease: false,
            created_at: '2026-12-25T00:00:00Z',
            body: 'notes',
            assets: [
                {
                    name: 'legado_测试版.apk',
                    browser_download_url: 'https://gitee.com/app.apk',
                    updated_at: '2026-12-20T00:00:00Z',
                },
                {
                    name: 'Source code (zip)',
                    browser_download_url: 'https://gitee.com/src.zip',
                    updated_at: '2026-12-26T00:00:00Z',
                },
            ],
        }, 'https://gitee.com/lyc486/legado-E', (source) => `md:${source}`)

        assert.equal(isNormalizedRelease(release), true)
        assert.equal(release.tag_name, '3.26.122502')
        assert.equal(release.prerelease, true)
        assert.equal(release.published_at, '2026-12-26T00:00:00Z')
        assert.equal(release.body, 'md:notes')
        assert.equal(release.html_url, 'https://gitee.com/lyc486/legado-E/releases/tag/beta')
        assert.deepEqual(release.assets, [{
            id: 'https://gitee.com/app.apk',
            name: 'legado_测试版.apk',
            browser_download_url: 'https://gitee.com/app.apk',
            size: null,
        }])
    })
})
