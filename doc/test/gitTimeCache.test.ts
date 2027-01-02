import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
    GIT_TIMESTAMP_CACHE_VERSION,
    GIT_TIMESTAMP_PREFIX,
    type GitTimestampCache,
    parseDeletedPaths,
    parseGitTimestampCache,
    parseNameOnlyLog,
    resolveGitTimestamps,
} from '../.vitepress/gitTimeCache.ts'

const head = 'abc1234'
const next = 'b'.repeat(40)

const cache = (commit: string, timestamps: Record<string, number>): GitTimestampCache => ({
    version: GIT_TIMESTAMP_CACHE_VERSION,
    head: commit,
    timestamps,
})

describe('parseNameOnlyLog', () => {
    it('留下每个路径第一次出现的时间，并跳过无效时间', () => {
        const stdout = [
            `${GIT_TIMESTAMP_PREFIX}2000`,
            'doc\\zh-CN\\A.md',
            'doc/zh-CN/A.md',
            `${GIT_TIMESTAMP_PREFIX}0`,
            'doc/skip.md',
            `${GIT_TIMESTAMP_PREFIX}nope`,
            'doc/skip-too.md',
            `${GIT_TIMESTAMP_PREFIX}1000`,
            'doc/zh-CN/B.md',
            `${GIT_TIMESTAMP_PREFIX}1500`,
            'doc/zh-CN/A.md',
            'doc/zh-CN/C.md',
        ].join('\r\n')

        assert.deepEqual([...parseNameOnlyLog(stdout)], [
            ['doc/zh-CN/A.md', 2_000_000],
            ['doc/zh-CN/B.md', 1_000_000],
            ['doc/zh-CN/C.md', 1_500_000],
        ])
    })
})

describe('parseDeletedPaths', () => {
    it('按 NUL 拆开，只留 doc/ 下的路径', () => {
        assert.deepEqual(
            parseDeletedPaths('other.md\0doc\\zh-CN\\A.md\0\0doc/zh-CN/B.md\0'),
            ['doc/zh-CN/A.md', 'doc/zh-CN/B.md']
        )
    })
})

describe('parseGitTimestampCache', () => {
    it('丢掉坏掉的缓存和不是正数的时间', () => {
        assert.equal(parseGitTimestampCache(null), null)
        assert.equal(parseGitTimestampCache('nope'), null)
        assert.equal(parseGitTimestampCache([]), null)
        assert.equal(parseGitTimestampCache({ version: 2, head, timestamps: {} }), null)
        assert.equal(parseGitTimestampCache({ version: 1, head: 'abc', timestamps: {} }), null)
        assert.equal(parseGitTimestampCache({ version: 1, head, timestamps: null }), null)

        assert.deepEqual(parseGitTimestampCache({
            version: 1,
            head,
            timestamps: {
                'doc/ok.md': 10,
                'doc/zero.md': 0,
                'doc/neg.md': -1,
                'doc/nan.md': Number.NaN,
                'doc/str.md': '10',
                'doc/inf.md': Number.POSITIVE_INFINITY,
            },
        }), {
            version: GIT_TIMESTAMP_CACHE_VERSION,
            head,
            timestamps: { 'doc/ok.md': 10 },
        })
    })
})

describe('resolveGitTimestamps', () => {
    const stored = { 'doc/a.md': 1000, 'doc/b.md': 2000 }
    const full = new Map([['doc/full.md', 9]])

    it('HEAD 没变时复用缓存，不写回', () => {
        const saved = cache(head, { 'doc/a.md': 1000 })
        const resolved = resolveGitTimestamps({
            head,
            cache: saved,
            ancestor: true,
            incremental: { updates: new Map([['doc/a.md', 9]]), deleted: ['doc/a.md'] },
            full,
        })

        assert.equal(resolved.persist, false)
        assert.deepEqual([...resolved.timestamps], [['doc/a.md', 1000]])
        resolved.timestamps.set('doc/a.md', 5)
        assert.equal(saved.timestamps['doc/a.md'], 1000)
    })

    it('祖先范围内合并增量，并删掉已删除的路径', () => {
        const saved = cache(head, stored)
        const resolved = resolveGitTimestamps({
            head: next,
            cache: saved,
            ancestor: true,
            incremental: {
                updates: new Map([['doc/a.md', 3000], ['doc/c.md', 4000]]),
                deleted: ['doc/a.md', 'doc/missing.md'],
            },
            full,
        })

        assert.equal(resolved.persist, true)
        assert.deepEqual([...resolved.timestamps], [
            ['doc/b.md', 2000],
            ['doc/c.md', 4000],
        ])
        assert.equal(saved.timestamps['doc/a.md'], 1000)
    })

    it('增量失败或历史被改写时退回全量', () => {
        const failed = resolveGitTimestamps({
            head: next,
            cache: cache(head, stored),
            ancestor: true,
            incremental: null,
            full,
        })
        const rewritten = resolveGitTimestamps({
            head: next,
            cache: cache(head, stored),
            ancestor: false,
            incremental: { updates: new Map([['doc/c.md', 1]]), deleted: [] },
            full,
        })

        assert.equal(failed.persist, true)
        assert.equal(failed.timestamps, full)
        assert.equal(rewritten.persist, true)
        assert.equal(rewritten.timestamps, full)
    })

    it('head 不是提交哈希时不写缓存', () => {
        const resolved = resolveGitTimestamps({
            head: 'not-a-commit',
            cache: cache(head, stored),
            ancestor: true,
            incremental: { updates: new Map(), deleted: [] },
            full,
        })

        assert.equal(resolved.persist, false)
        assert.equal(resolved.timestamps, full)
    })

    it('没有缓存时用全量结果', () => {
        const resolved = resolveGitTimestamps({
            head: next,
            cache: null,
            ancestor: false,
            incremental: null,
            full,
        })

        assert.equal(resolved.persist, true)
        assert.equal(resolved.timestamps, full)
    })
})
