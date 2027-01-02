import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, describe, it } from 'node:test'
import { getBuildEndHook } from '../.vitepress/buildEndConfig.ts'
import { pageRoutesFile } from '../.vitepress/routesPlugin.ts'

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

describe('buildEnd page routes', () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixiv-routes-'))

    after(() => {
        fs.rmSync(outDir, { recursive: true, force: true })
    })

    it('把 collectHtmlRoutes 的结果写成 JSON，并用来生成 _redirects', () => {
        fs.mkdirSync(path.join(outDir, 'en'), { recursive: true })
        fs.mkdirSync(path.join(outDir, 'Summary'), { recursive: true })
        fs.writeFileSync(path.join(outDir, 'index.html'), '')
        fs.writeFileSync(path.join(outDir, 'Download.html'), '')
        fs.writeFileSync(path.join(outDir, '404.html'), '')
        fs.writeFileSync(path.join(outDir, 'en', 'Download.html'), '')
        fs.writeFileSync(path.join(outDir, 'Summary', 'index.html'), '')

        getBuildEndHook(false)({ outDir } as never)

        const routes = JSON.parse(fs.readFileSync(path.join(outDir, pageRoutesFile), 'utf8')) as string[]
        assert.deepEqual(routes, ['/', '/404', '/Download', '/Summary/', '/en/Download'])

        const redirects = fs.readFileSync(path.join(outDir, '_redirects'), 'utf8')
        for (const route of routes) {
            const lower = route.toLowerCase()
            if (lower !== route) {
                assert.match(
                    redirects,
                    new RegExp(`^${escapeRegExp(lower)}  ${escapeRegExp(route)}  301$`, 'm')
                )
            }
            if (route.length > 1 && route.endsWith('/')) {
                assert.match(
                    redirects,
                    new RegExp(`^${escapeRegExp(route.slice(0, -1))}  ${escapeRegExp(route)}  301$`, 'm')
                )
            }
        }

        const headers = fs.readFileSync(path.join(outDir, '_headers'), 'utf8')
        assert.match(headers, new RegExp(`/${escapeRegExp(pageRoutesFile)}\\n  Cache-Control: no-cache`))
        assert.match(headers, /\/Download\n {2}Cache-Control: no-cache, no-store, must-revalidate/)
        assert.match(headers, /\/\*\.html\n {2}Cache-Control: no-cache, no-store, must-revalidate/)
    })
})
