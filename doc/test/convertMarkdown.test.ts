import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Converter } from 'opencc-js'
import { convertMarkdown } from '../scripts/ConvertChinese.js'

const tw = Converter({ from: 'cn', to: 'twp' })
const scriptPath = fileURLToPath(new URL('../scripts/ConvertChinese.js', import.meta.url))

describe('convertMarkdown', () => {
    it('转换正文和 frontmatter 的值，链接改到繁体路由', () => {
        const source = [
            '---',
            'title: 软件设置',
            'link: /Download',
            'description: 默认网络',
            '---',
            '',
            '正文软件',
        ].join('\n')

        assert.equal(
            convertMarkdown(source, 'Download.md'),
            [
                '---',
                `title:${tw(' 软件设置')}`,
                'link: /zh-TW/Download',
                `description:${tw(' 默认网络')}`,
                '---',
                '',
                tw('正文软件'),
            ].join('\n')
        )
    })

    it('frontmatter 链接保留引号和列表缩进，外链不加工', () => {
        const source = [
            '---',
            'link: "/Summary/2026"',
            'items:',
            '  - link: /Download',
            '  - link: https://example.com/软件',
            '  - link: legado:import',
            '---',
        ].join('\n')

        const out = convertMarkdown(source, 'index.md')
        assert.match(out, /^link: "\/zh-TW\/Summary\/2026"$/m)
        assert.match(out, /^ {2}- link: \/zh-TW\/Download$/m)
        assert.match(out, /^ {2}- link: https:\/\/example\.com\/软件$/m)
        assert.match(out, /^ {2}- link: legado:import$/m)
    })

    it('不转换代码块、行内代码、链接地址和 HTML 属性', () => {
        const source = [
            '```js',
            'const name = "软件"',
            '```',
            '使用 `软件` 完成设置',
            '',
            '    软件 = 1',
            '',
            '看[软件说明](./pic/软件.png)。',
            '<img src="./pic/软件.png" alt="软件图片">',
        ].join('\n')

        assert.equal(
            convertMarkdown(source, 'Summary/2026.md'),
            [
                '```js',
                'const name = "软件"',
                '```',
                `${tw('使用 ')}` + '`软件`' + tw(' 完成设置'),
                '',
                '    软件 = 1',
                '',
                `${tw('看[软件说明')}](../../zh-CN/pic/软件.png)${tw('。')}`,
                '<img src="../pic/软件.png" alt="软件图片">',
            ].join('\n')
        )
    })

    it('根目录的 Markdown 图片指向共享的 zh-CN 图', () => {
        assert.equal(
            convertMarkdown('![图](./pic/软件.png)', 'Download.md'),
            `${tw('![图')}](../zh-CN/pic/软件.png)`
        )
    })

    it('Tab 缩进的列表仍要转换', () => {
        assert.equal(convertMarkdown('\n\t- 软件\n', 'A.md'), `\n${tw('\t- 软件')}\n`)
    })

    it('去掉 BOM，并保留 CRLF', () => {
        assert.equal(convertMarkdown('\uFEFF软件\r\n', 'A.md'), `${tw('软件')}\r\n`)
    })

    it('frontmatter 未闭合时抛出源文件路径', () => {
        assert.throws(
            () => convertMarkdown('---\ntitle: 软件\n', 'Summary/2026.md'),
            /frontmatter 未闭合: Summary\/2026\.md/
        )
    })
})

describe('ConvertChinese 入口', () => {
    it('被导入时不执行整库转换', () => {
        const fileUrl = new URL('../scripts/ConvertChinese.js', import.meta.url).href
        const result = spawnSync(
            process.execPath,
            ['--input-type=module', '-e', `import { convertMarkdown } from ${JSON.stringify(fileUrl)}; if (typeof convertMarkdown !== 'function') process.exit(2)`],
            { encoding: 'utf8' }
        )

        assert.equal(result.status, 0, result.stderr)
        assert.equal(result.stdout.includes('开始执行简转繁'), false)
    })

    it('直接执行时进入转换并在源目录缺失时失败', () => {
        const emptyDir = mkdtempSync(join(tmpdir(), 'convert-chinese-'))
        try {
            const result = spawnSync(process.execPath, [scriptPath], {
                cwd: emptyDir,
                encoding: 'utf8',
            })

            assert.equal(result.status, 1, result.stdout + result.stderr)
            assert.match(result.stdout, /开始执行简转繁/)
            assert.match(result.stderr, /源目录不存在: doc\/zh-CN/)
        } finally {
            rmSync(emptyDir, { recursive: true, force: true })
        }
    })
})
