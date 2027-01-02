import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseGithubRepoPath } from '../.vitepress/theme/utils/githubRelease.ts'

describe('parseGithubRepoPath', () => {
    it('接受网页地址和 API 地址，并去掉 .git', () => {
        assert.equal(parseGithubRepoPath('https://github.com/Foo/Bar.git'), 'Foo/Bar')
        assert.equal(parseGithubRepoPath('https://api.github.com/repos/Foo/Bar/releases'), 'Foo/Bar')
        assert.equal(parseGithubRepoPath('https://gitee.com/Foo/Bar'), null)
    })
})
