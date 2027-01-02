import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, describe, it } from 'node:test'
import { injectPageStyles, linkSplitStyles, pageStyleHrefs, type StyleChunk } from '../.vitepress/cssChunks.ts'

const chunks: StyleChunk[] = [
    { file: 'DownloadCard.abc.css', markers: ['data-v-aaa'] },
    { file: 'GiscusComments.def.css', markers: ['data-v-bbb'] },
]

const theme = '<link rel="preload stylesheet" href="/assets/theme.BEuIirlF.css" as="style">'

describe('pageStyleHrefs', () => {
    it('只返回页面里出现过的组件样式', () => {
        const html = `${theme}<div data-v-aaa></div>`
        assert.deepEqual(pageStyleHrefs(html, chunks, '/assets/'), ['/assets/DownloadCard.abc.css'])
    })

    it('已经在 head 里的不再返回', () => {
        const html = `${theme}<link rel="preload stylesheet" href="/assets/DownloadCard.abc.css" as="style"><div data-v-aaa></div>`
        assert.deepEqual(pageStyleHrefs(html, chunks, '/assets/'), [])
    })

    it('GitHub Pages 的 base 前缀跟着主题 CSS 走', () => {
        const html = '<link rel="preload stylesheet" href="/PixivSource/assets/theme.BEuIirlF.css" as="style"><div data-v-bbb></div>'
        assert.deepEqual(
            pageStyleHrefs(html, chunks, '/PixivSource/assets/'),
            ['/PixivSource/assets/GiscusComments.def.css'],
        )
    })
})

describe('injectPageStyles', () => {
    it('插在主题 CSS 后面', () => {
        const html = `${theme}<link rel="preload stylesheet" href="/vp-icons.css" as="style">`
        const next = injectPageStyles(html, ['/assets/DownloadCard.abc.css'])
        assert.match(next, /theme\.BEuIirlF\.css" as="style"><link rel="preload stylesheet" href="\/assets\/DownloadCard\.abc\.css" as="style">/)
    })
})

describe('linkSplitStyles', () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixiv-css-'))

    after(() => {
        fs.rmSync(outDir, { recursive: true, force: true })
    })

    it('给用到组件的页面补 link，首页不带评论样式', () => {
        fs.mkdirSync(path.join(outDir, 'assets'))
        fs.writeFileSync(path.join(outDir, 'assets', 'theme.BEuIirlF.css'), '.theme{color:red}')
        fs.writeFileSync(path.join(outDir, 'assets', 'DownloadCard.abc.css'), '.card[data-v-aaa]{color:red}')
        fs.writeFileSync(path.join(outDir, 'assets', 'GiscusComments.def.css'), '.giscus[data-v-bbb]{color:red}')
        fs.writeFileSync(path.join(outDir, 'index.html'), `${theme}<div data-v-aaa></div>`)
        fs.writeFileSync(path.join(outDir, 'Pixiv.html'), `${theme}<div data-v-bbb></div>`)

        assert.equal(linkSplitStyles(outDir), 2)

        const home = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')
        const pixiv = fs.readFileSync(path.join(outDir, 'Pixiv.html'), 'utf8')
        assert.match(home, /DownloadCard\.abc\.css/)
        assert.doesNotMatch(home, /GiscusComments/)
        assert.match(pixiv, /GiscusComments\.def\.css/)
        assert.doesNotMatch(pixiv, /DownloadCard/)
    })
})
