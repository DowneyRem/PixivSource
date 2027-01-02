import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseGithubRepoPath, transformGithubRelease } from '../.vitepress/theme/utils/githubRelease.ts'
import { isNormalizedRelease } from '../.vitepress/theme/utils/releaseModel.ts'

describe('parseGithubRepoPath', () => {
    it('接受网页地址和 API 地址，并去掉 .git', () => {
        assert.equal(parseGithubRepoPath('https://github.com/Foo/Bar.git'), 'Foo/Bar')
        assert.equal(parseGithubRepoPath('https://api.github.com/repos/Foo/Bar/releases'), 'Foo/Bar')
        assert.equal(parseGithubRepoPath('https://gitee.com/Foo/Bar'), null)
    })
})

describe('transformGithubRelease', () => {
    it('丢掉源码包，正文交给渲染函数', () => {
        const release = transformGithubRelease({
            tag_name: 'v1.2.0',
            prerelease: false,
            published_at: '2026-01-02T00:00:00Z',
            body: 'hello',
            html_url: 'https://github.com/Foo/Bar/releases/tag/v1.2.0',
            assets: [
                { id: 1, name: 'app.apk', browser_download_url: 'https://example.com/app.apk', size: 10 },
                { id: 2, name: 'Source code (zip)', browser_download_url: 'https://example.com/src.zip', size: 20 },
                { name: 'source.tar.gz', browser_download_url: 'https://example.com/src.tgz', size: 30 },
            ],
        }, 'https://github.com/Foo/Bar', (source) => `md:${source}`)

        assert.equal(isNormalizedRelease(release), true)
        assert.equal(release.body, 'md:hello')
        assert.deepEqual(release.assets, [{
            id: 1,
            name: 'app.apk',
            browser_download_url: 'https://example.com/app.apk',
            size: 10,
        }])
    })
})
