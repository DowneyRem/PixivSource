import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
    collectMaxTimestamp,
    extractIncludePaths,
    getTimestampForRelativePath,
    resolveIncludeToDocRelative,
    resolvePageRelativePath,
} from '../.vitepress/docTimestamp.ts'

const readFiles = (files: Record<string, string>) => (path: string) => files[path] ?? null

describe('extractIncludePaths', () => {
    it('提取路径并去掉行范围，重复调用结果不变', () => {
        const content = [
            '<!--@include: ./CommonDownload.md-->',
            '<!--@include: ./CommonSuffix.md{1,10}-->',
            '<!--@include:   ../Common.md   -->',
            '正文',
        ].join('\n')

        const expected = ['./CommonDownload.md', './CommonSuffix.md', '../Common.md']
        assert.deepEqual(extractIncludePaths(content), expected)
        assert.deepEqual(extractIncludePaths(content), expected)
    })
})

describe('resolveIncludeToDocRelative', () => {
    it('把相对路径解析到 doc/ 内', () => {
        assert.equal(
            resolveIncludeToDocRelative('zh-CN/AddNovels.md', './CommonAddNovels.md'),
            'zh-CN/CommonAddNovels.md'
        )
        assert.equal(
            resolveIncludeToDocRelative('zh-CN/Summary/2026.md', '../Common.md'),
            'zh-CN/Common.md'
        )
        assert.equal(
            resolveIncludeToDocRelative('zh-CN/AddNovels.md', 'CommonAddNovels.md{1,5}'),
            'zh-CN/CommonAddNovels.md'
        )
    })

    it('忽略锚点、协议、绝对结果和跳出 doc/ 的路径', () => {
        assert.equal(resolveIncludeToDocRelative('zh-CN/Foo.md', ''), null)
        assert.equal(resolveIncludeToDocRelative('zh-CN/Foo.md', '#section'), null)
        assert.equal(resolveIncludeToDocRelative('zh-CN/Foo.md', 'https://example.com/a.md'), null)
        assert.equal(resolveIncludeToDocRelative('/zh-CN/Foo.md', 'Bar.md'), null)
        assert.equal(resolveIncludeToDocRelative('zh-CN/Foo.md', '../../secret.md'), null)
    })
})

describe('getTimestampForRelativePath', () => {
    const timestamps = new Map([
        ['doc/zh-CN/Download.md', 1000],
        ['doc/zh-TW/Download.md', 3000],
        ['doc/en/Download.md', 2000],
    ])

    it('优先用文件自己的时间，繁体页没有记录时回退到简体', () => {
        assert.equal(getTimestampForRelativePath(timestamps, 'zh-CN/Download.md'), 1000)
        assert.equal(getTimestampForRelativePath(timestamps, 'zh-TW/Download.md'), 3000)
        assert.equal(getTimestampForRelativePath(timestamps, 'zh-TW/QuickStart.md'), null)
        assert.equal(
            getTimestampForRelativePath(
                new Map([['doc/zh-CN/QuickStart.md', 4000]]),
                'zh-TW/QuickStart.md'
            ),
            4000
        )
        assert.equal(getTimestampForRelativePath(timestamps, 'en/Missing.md'), null)
    })
})

describe('resolvePageRelativePath', () => {
    it('把公开 URL 还原成源文件，默认语言补回 zh-CN', () => {
        assert.equal(resolvePageRelativePath('/'), 'zh-CN/index.md')
        assert.equal(resolvePageRelativePath('https://pixivsource.pages.dev/'), 'zh-CN/index.md')
        assert.equal(resolvePageRelativePath('/Download'), 'zh-CN/Download.md')
        assert.equal(resolvePageRelativePath('/Summary/'), 'zh-CN/Summary/index.md')
        assert.equal(resolvePageRelativePath('/zh-TW/Download'), 'zh-TW/Download.md')
        assert.equal(resolvePageRelativePath('/en/Download'), 'en/Download.md')
        assert.equal(resolvePageRelativePath('/zh-CN/Download'), 'zh-CN/Download.md')
    })
})

describe('collectMaxTimestamp', () => {
    it('取页面自身和嵌套 @include 里的最大时间', () => {
        const files = {
            'zh-CN/QuickStart.md': '<!--@include: ./CommonDownload.md-->\n',
            'zh-CN/CommonDownload.md': '<!--@include: ./CommonSuffix.md{1,5}-->\n',
            'zh-CN/CommonSuffix.md': 'done\n',
        }
        const timestamps = new Map([
            ['doc/zh-CN/QuickStart.md', 1000],
            ['doc/zh-CN/CommonDownload.md', 5000],
            ['doc/zh-CN/CommonSuffix.md', 3000],
        ])

        assert.equal(
            collectMaxTimestamp(timestamps, 'zh-CN/QuickStart.md', readFiles(files)),
            5000
        )
    })

    it('页面自身更新时保留自身时间', () => {
        const files = {
            'zh-CN/QuickStart.md': '<!--@include: ./CommonDownload.md-->\n',
            'zh-CN/CommonDownload.md': 'done\n',
        }
        const timestamps = new Map([
            ['doc/zh-CN/QuickStart.md', 9000],
            ['doc/zh-CN/CommonDownload.md', 1000],
        ])

        assert.equal(
            collectMaxTimestamp(timestamps, 'zh-CN/QuickStart.md', readFiles(files)),
            9000
        )
    })

    it('中间文件没有时间时，仍会接着看更深层的 include', () => {
        const files = {
            'zh-CN/A.md': '<!--@include: ./B.md-->\n',
            'zh-CN/B.md': '<!--@include: ./C.md-->\n',
            'zh-CN/C.md': 'done\n',
        }
        const timestamps = new Map([['doc/zh-CN/C.md', 7000]])

        assert.equal(collectMaxTimestamp(timestamps, 'zh-CN/A.md', readFiles(files)), 7000)
    })

    it('繁体页回退到简体时间，并合并它包含的文件', () => {
        const files = {
            'zh-TW/QuickStart.md': '<!--@include: ./CommonDownload.md-->\n',
            'zh-TW/CommonDownload.md': 'done\n',
        }
        const timestamps = new Map([
            ['doc/zh-CN/QuickStart.md', 1000],
            ['doc/zh-CN/CommonDownload.md', 4000],
        ])

        assert.equal(
            collectMaxTimestamp(timestamps, 'zh-TW/QuickStart.md', readFiles(files)),
            4000
        )
    })

    it('忽略跳出 doc/ 的 include，找不到文件时只留自身时间', () => {
        const files = {
            'zh-CN/Foo.md': '<!--@include: ../../secret.md-->\n<!--@include: #section-->\n',
        }
        const timestamps = new Map([
            ['doc/zh-CN/Foo.md', 2000],
            ['doc/secret.md', 9999],
        ])

        assert.equal(collectMaxTimestamp(timestamps, 'zh-CN/Foo.md', readFiles(files)), 2000)
        assert.equal(collectMaxTimestamp(new Map(), 'zh-CN/Missing.md', readFiles({})), null)
    })

    it('循环 @include 停住', { timeout: 1000 }, () => {
        const files = {
            'zh-CN/A.md': '<!--@include: ./B.md-->\n',
            'zh-CN/B.md': '<!--@include: ./A.md-->\n',
        }
        const timestamps = new Map([
            ['doc/zh-CN/A.md', 1000],
            ['doc/zh-CN/B.md', 2000],
        ])

        assert.equal(collectMaxTimestamp(timestamps, 'zh-CN/A.md', readFiles(files)), 2000)
    })

    it('Windows 分隔符会先规范成同一条路径', () => {
        const files = {
            'zh-CN/QuickStart.md': '<!--@include: ./Common.md-->\n',
            'zh-CN/Common.md': 'done\n',
        }
        const timestamps = new Map([['doc/zh-CN/Common.md', 8000]])

        assert.equal(
            collectMaxTimestamp(timestamps, 'zh-CN\\QuickStart.md', readFiles(files)),
            8000
        )
    })
})
