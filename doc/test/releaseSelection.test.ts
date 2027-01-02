import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareReleaseVersion, getTargetRelease, parseReleaseVersion } from '../.vitepress/theme/utils/releaseSelection.ts'

/** Gitee legado-E：预览版版本号更高，正式版里 3.26.070423 最新。 */
const legadoE = [
    { tag_name: '3.26.122502', prerelease: true },
    { tag_name: '3.26.070423', prerelease: false },
    { tag_name: '3.26.030717', prerelease: false },
    { tag_name: '3.26.030223', prerelease: false },
    { tag_name: '3.26.021623', prerelease: false },
    { tag_name: '3.26.013122', prerelease: false },
    { tag_name: '3.26.012900', prerelease: false },
    { tag_name: '3.26.011319', prerelease: false },
    { tag_name: '3.25.122405', prerelease: false },
    { tag_name: '3.25.120923', prerelease: false },
]

describe('parseReleaseVersion', () => {
    it('读出点分版本号', () => {
        assert.deepEqual(parseReleaseVersion('3.26.070423'), [3, 26, 70423])
        assert.deepEqual(parseReleaseVersion('legado_app_3.26.030717'), [3, 26, 30717])
        assert.equal(parseReleaseVersion('beta'), null)
    })

    it('按数字而不是字符串比较', () => {
        const newer = parseReleaseVersion('3.26.122502')
        const stable = parseReleaseVersion('3.26.070423')
        const older = parseReleaseVersion('3.25.122405')
        assert.ok(newer && stable && older)
        assert.ok(compareReleaseVersion(newer, stable) > 0)
        assert.ok(compareReleaseVersion(stable, older) > 0)
    })
})

describe('getTargetRelease', () => {
    it('正式版里选取版本号最新的一条', () => {
        assert.equal(getTargetRelease(legadoE, { prerelease: false })?.tag_name, '3.26.070423')
    })

    it('列表倒序时仍然选中同一个正式版', () => {
        assert.equal(
            getTargetRelease([...legadoE].reverse(), { prerelease: false })?.tag_name,
            '3.26.070423',
        )
    })

    it('打开预发布时把预览版的版本号也算进去', () => {
        assert.equal(getTargetRelease(legadoE, { prerelease: true })?.tag_name, '3.26.122502')
    })

    it('第一条没有版本号时沿用接口顺序', () => {
        const releases = [
            { tag_name: 'nightly', prerelease: true },
            { tag_name: '1.0.0', prerelease: false },
        ]
        assert.equal(getTargetRelease(releases, { prerelease: true })?.tag_name, 'nightly')
    })

    it('空列表没有选中项', () => {
        assert.equal(getTargetRelease([], { prerelease: false }), null)
        assert.equal(getTargetRelease(null, { prerelease: false }), null)
    })
})
