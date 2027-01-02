import { execFile } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import {
    collectMaxTimestamp,
    normalizePath,
} from './docTimestamp'

const execFileAsync = promisify(execFile)

type GitInfo = {
    repoRoot: string | null
    timestamps: Map<string, number>
}

const GIT_TIMESTAMP_PREFIX = '__VITEPRESS_GIT_TIMESTAMP__'

let gitInfoPromise: Promise<GitInfo> | null = null
const lastUpdatedDisabledCache = new Map<string, boolean>()

// 单次构建内缓存文件内容（提取 @include 和判断 lastUpdated: false 时复用）
const fileContentCache = new Map<string, string | null>()

// 单次构建内缓存有效更新时间（避免同一文件被多次作为顶层或 include 时重复递归）
const effectiveTimestampCache = new Map<string, number | null>()

/**
 * 一次 `git log` 批量读取 doc/ 下每个文件的最近提交时间（毫秒）。
 * 返回的路径均为仓库根目录相对路径，统一使用 `/`。
 */
export const loadGitInfo = (): Promise<GitInfo> => {
    if (!gitInfoPromise) {
        gitInfoPromise = (async () => {
            const timestamps = new Map<string, number>()
            let repoRoot: string | null = null

            try {
                const { stdout } = await execFileAsync(
                    'git',
                    ['rev-parse', '--show-toplevel'],
                    { windowsHide: true, timeout: 5000 }
                )
                repoRoot = normalizePath(stdout.trim())
            } catch {
                return { repoRoot: null, timestamps }
            }

            if (!repoRoot) return { repoRoot: null, timestamps }

            try {
                const { stdout } = await execFileAsync(
                    'git',
                    [
                        '-c',
                        'core.quotepath=false',
                        'log',
                        `--format=${GIT_TIMESTAMP_PREFIX}%ct`,
                        '--name-only',
                        '--',
                        'doc'
                    ],
                    {
                        cwd: repoRoot,
                        windowsHide: true,
                        timeout: 30000,
                        maxBuffer: 32 * 1024 * 1024
                    }
                )

                let currentTimestamp: number | null = null
                for (const rawLine of stdout.split(/\r?\n/)) {
                    const line = normalizePath(rawLine.trim())
                    if (!line) continue

                    if (line.startsWith(GIT_TIMESTAMP_PREFIX)) {
                        const seconds = Number(line.slice(GIT_TIMESTAMP_PREFIX.length))
                        currentTimestamp = Number.isFinite(seconds) && seconds > 0
                            ? seconds * 1000
                            : null
                    } else if (currentTimestamp && !timestamps.has(line)) {
                        timestamps.set(line, currentTimestamp)
                    }
                }
            } catch (error) {
                console.warn('⚠️  批量读取 Git 提交时间失败，将跳过 Git 更新时间:', (error as Error).message)
            }

            return { repoRoot, timestamps }
        })()
    }

    return gitInfoPromise
}

/** 单次构建内缓存读取文件内容 */
const readFileCached = (repoRoot: string | null, relativePath: string): string | null => {
    const key = normalizePath(relativePath)
    if (fileContentCache.has(key)) {
        return fileContentCache.get(key)!
    }

    if (!repoRoot) {
        fileContentCache.set(key, null)
        return null
    }

    try {
        const filePath = `${normalizePath(repoRoot)}/doc/${key}`
        const content = fs.readFileSync(filePath, 'utf8')
        fileContentCache.set(key, content)
        return content
    } catch {
        fileContentCache.set(key, null)
        return null
    }
}

export const isLastUpdatedDisabled = (repoRoot: string | null, relativePath: string): boolean => {
    if (lastUpdatedDisabledCache.has(relativePath)) {
        return lastUpdatedDisabledCache.get(relativePath)!
    }

    let disabled = false
    const content = readFileCached(repoRoot, relativePath)
    if (content) {
        const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)?.[1] ?? ''
        disabled = /^lastUpdated\s*:\s*['"]?false['"]?\s*(?:#.*)?$/m.test(frontmatter)
    }

    lastUpdatedDisabledCache.set(relativePath, disabled)
    return disabled
}

/**
 * 对外接口：获取页面的有效更新时间（自身 + 所有递归被包含文件中的最大值）
 * 带缓存，单次构建内相同路径只计算一次
 */
export const getEffectiveTimestamp = (
    timestamps: Map<string, number>,
    relativePath: string,
    repoRoot: string | null
): number | null => {
    const key = normalizePath(relativePath)
    if (effectiveTimestampCache.has(key)) {
        return effectiveTimestampCache.get(key)!
    }
    const result = collectMaxTimestamp(
        timestamps,
        relativePath,
        (path) => readFileCached(repoRoot, path)
    )
    effectiveTimestampCache.set(key, result)
    return result
}

// 页面 Git 修改时间补丁（zh-TW 无自身 Git 历史时使用对应 zh-CN 页面时间）
// 同时考虑页面中所有递归 @include 文件的修改时间，取最大值
export async function transformPageData(pageData: any) {
    if (!pageData.frontmatter) pageData.frontmatter = {}

    const { relativePath } = pageData
    if (typeof relativePath === 'string') {
        if (pageData.frontmatter.lastUpdated !== false) {
            if (pageData.frontmatter.lastUpdated instanceof Date) {
                pageData.lastUpdated = +pageData.frontmatter.lastUpdated
            } else {
                const { repoRoot, timestamps } = await loadGitInfo()
                const time = getEffectiveTimestamp(timestamps, relativePath, repoRoot)

                if (time) {
                    pageData.lastUpdated = time
                    pageData.frontmatter = { ...pageData.frontmatter, lastUpdated: time }
                } else if (Number.isNaN(pageData.lastUpdated)) {
                    pageData.lastUpdated = undefined
                }
            }
        }
    }
}
