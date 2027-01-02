import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseGiteeRepoPath, giteeReleaseTag } from '../.vitepress/theme/utils/giteeRelease.ts'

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
