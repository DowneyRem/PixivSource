import type { PageData } from 'vitepress'
import { execFile } from 'child_process'
import fs from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { promisify } from 'util'
import { collectMaxTimestamp, normalizePath } from './docTimestamp'
import {
    GIT_TIMESTAMP_CACHE_VERSION,
    GIT_TIMESTAMP_PREFIX,
    type GitTimestampCache,
    type GitTimestampIncremental,
    isCommitHash,
    parseDeletedPaths,
    parseGitTimestampCache,
    parseNameOnlyLog,
    resolveGitTimestamps,
} from './gitTimeCache.ts'

const execFileAsync = promisify(execFile)

export type GitInfo = {
    repoRoot: string | null
    timestamps: Map<string, number>
}

const cachePath = join(dirname(fileURLToPath(import.meta.url)), 'cache', 'git-timestamps.json')

let gitInfoPromise: Promise<GitInfo> | null = null
const lastUpdatedDisabledCache = new Map<string, boolean>()
const fileContentCache = new Map<string, string | null>()
const effectiveTimestampCache = new Map<string, number | null>()

const gitArgs = (args: string[]) => [
    '--no-pager',
    '-c', 'core.quotepath=false',
    '-c', 'i18n.logOutputEncoding=utf-8',
    ...args
]

const git = async (repoRoot: string, args: string[], timeout = 15000) => {
    const { stdout } = await execFileAsync('git', gitArgs(args), {
        cwd: repoRoot,
        windowsHide: true,
        timeout,
        maxBuffer: 32 * 1024 * 1024,
        encoding: 'utf8'
    })
    return stdout
}

const messageOf = (error: unknown) => error instanceof Error ? error.message : String(error)

const readNameOnlyLog = (repoRoot: string, revision: string | null) => git(
    repoRoot,
    [
        'log',
        ...(revision ? [revision] : []),
        `--format=${GIT_TIMESTAMP_PREFIX}%ct`,
        '--name-only',
        '--',
        'doc'
    ],
    30000
).then(parseNameOnlyLog)

const readDeletedPaths = async (repoRoot: string, from: string, to: string) => {
    const stdout = await git(repoRoot, [
        'diff',
        '--name-only',
        '-z',
        '--diff-filter=D',
        from,
        to,
        '--',
        'doc'
    ])
    return parseDeletedPaths(stdout)
}

const readCache = (): GitTimestampCache | null => {
    try {
        return parseGitTimestampCache(JSON.parse(fs.readFileSync(cachePath, 'utf8')))
    } catch {
        return null
    }
}

const writeCache = (cache: GitTimestampCache) => {
    const tempPath = `${cachePath}.${process.pid}.tmp`
    try {
        fs.mkdirSync(dirname(cachePath), { recursive: true })
        fs.writeFileSync(tempPath, JSON.stringify(cache))
        fs.rmSync(cachePath, { force: true })
        fs.renameSync(tempPath, cachePath)
    } catch (error) {
        fs.rmSync(tempPath, { force: true })
        console.warn('⚠️  写入 Git 时间缓存失败:', messageOf(error))
    }
}

const isAncestor = async (repoRoot: string, ancestor: string, head: string) => {
    try {
        await git(repoRoot, ['merge-base', '--is-ancestor', ancestor, head], 5000)
        return true
    } catch {
        return false
    }
}

/**
 * 缓存命中且 HEAD 没变时直接读 doc/.vitepress/cache。
 * HEAD 往前走、且缓存提交仍是祖先时，只扫这段新提交，结果与逐个
 * `git log -1 --format=%ct -- <file>` 相同。历史被改写时退回全量 log。
 */
const loadTimestamps = async (repoRoot: string) => {
    const head = (await git(repoRoot, ['rev-parse', 'HEAD'], 5000)).trim()
    const cache = isCommitHash(head) ? readCache() : null

    if (cache?.head === head) {
        return resolveGitTimestamps({
            head,
            cache,
            ancestor: false,
            incremental: null,
            full: new Map(),
        }).timestamps
    }

    let ancestor = false
    let incremental: GitTimestampIncremental | null = null
    if (cache && await isAncestor(repoRoot, cache.head, head)) {
        ancestor = true
        try {
            incremental = {
                updates: await readNameOnlyLog(repoRoot, `${cache.head}..${head}`),
                deleted: await readDeletedPaths(repoRoot, cache.head, head),
            }
        } catch (error) {
            console.warn('⚠️  增量读取 Git 提交时间失败，改为全量扫描:', messageOf(error))
        }
    }

    const resolved = resolveGitTimestamps({
        head,
        cache,
        ancestor,
        incremental,
        full: incremental ? new Map() : await readNameOnlyLog(repoRoot, null),
    })
    if (resolved.persist) {
        writeCache({
            version: GIT_TIMESTAMP_CACHE_VERSION,
            head,
            timestamps: Object.fromEntries(resolved.timestamps),
        })
    }
    return resolved.timestamps
}

const readGitInfo = async (): Promise<GitInfo> => {
    let repoRoot: string | null = null
    try {
        const { stdout } = await execFileAsync('git', ['rev-parse', '--show-toplevel'], {
            windowsHide: true,
            timeout: 5000,
            encoding: 'utf8'
        })
        repoRoot = stdout.trim() || null
    } catch {
        return { repoRoot: null, timestamps: new Map() }
    }

    if (!repoRoot) return { repoRoot: null, timestamps: new Map() }

    try {
        return { repoRoot, timestamps: await loadTimestamps(repoRoot) }
    } catch (error) {
        console.warn('⚠️  批量读取 Git 提交时间失败，将跳过 Git 更新时间:', messageOf(error))
        return { repoRoot, timestamps: new Map() }
    }
}

export const loadGitInfo = () => {
    if (!gitInfoPromise) gitInfoPromise = readGitInfo()
    return gitInfoPromise
}

const readFileCached = (repoRoot: string | null, relativePath: string): string | null => {
    const key = normalizePath(relativePath)
    if (fileContentCache.has(key)) return fileContentCache.get(key) ?? null

    if (!repoRoot) {
        fileContentCache.set(key, null)
        return null
    }

    try {
        const content = fs.readFileSync(join(repoRoot, 'doc', key), 'utf8')
        fileContentCache.set(key, content)
        return content
    } catch {
        fileContentCache.set(key, null)
        return null
    }
}

export const isLastUpdatedDisabled = (repoRoot: string | null, relativePath: string) => {
    const key = normalizePath(relativePath)
    const cached = lastUpdatedDisabledCache.get(key)
    if (cached !== undefined) return cached

    const content = readFileCached(repoRoot, key)
    const frontmatter = content
        ? /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)?.[1] ?? ''
        : ''
    const disabled = /^lastUpdated\s*:\s*['"]?false['"]?\s*(?:#.*)?$/m.test(frontmatter)
    lastUpdatedDisabledCache.set(key, disabled)
    return disabled
}

export const getEffectiveTimestamp = (
    timestamps: Map<string, number>,
    relativePath: string,
    repoRoot: string | null
): number | null => {
    const key = normalizePath(relativePath)
    if (effectiveTimestampCache.has(key)) return effectiveTimestampCache.get(key) ?? null

    const result = collectMaxTimestamp(timestamps, key, path => readFileCached(repoRoot, path))
    effectiveTimestampCache.set(key, result)
    return result
}

// 页面 Git 修改时间。zh-TW 没有自身历史时用对应 zh-CN 页面，并计入嵌套 @include。
export async function transformPageData(pageData: PageData) {
    if (!pageData.frontmatter) pageData.frontmatter = {}

    const { relativePath } = pageData
    if (typeof relativePath !== 'string') return
    if (pageData.frontmatter.lastUpdated === false) return

    if (pageData.frontmatter.lastUpdated instanceof Date) {
        pageData.lastUpdated = +pageData.frontmatter.lastUpdated
        return
    }

    const { repoRoot, timestamps } = await loadGitInfo()
    const time = getEffectiveTimestamp(timestamps, relativePath, repoRoot)
    if (time) {
        pageData.lastUpdated = time
        pageData.frontmatter = { ...pageData.frontmatter, lastUpdated: time }
    } else if (Number.isNaN(pageData.lastUpdated)) {
        pageData.lastUpdated = undefined
    }
}
