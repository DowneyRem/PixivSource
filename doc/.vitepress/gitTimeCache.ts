import { normalizePath } from './docTimestamp.ts'

export const GIT_TIMESTAMP_PREFIX = '__VITEPRESS_GIT_TIMESTAMP__'
export const GIT_TIMESTAMP_CACHE_VERSION = 1 as const

export type GitTimestampCache = {
    version: typeof GIT_TIMESTAMP_CACHE_VERSION
    head: string
    timestamps: Record<string, number>
}

export type GitTimestampIncremental = {
    updates: Map<string, number>
    deleted: readonly string[]
}

export const isCommitHash = (value: string) => /^[0-9a-f]{7,64}$/i.test(value)

/** `git log --name-only` 的输出。同一路径只留最先出现的时间，也就是最新一次提交。 */
export const parseNameOnlyLog = (stdout: string) => {
    const timestamps = new Map<string, number>()
    let currentTimestamp: number | null = null

    for (const rawLine of stdout.split(/\r?\n/)) {
        const line = normalizePath(rawLine.trim())
        if (!line) continue

        if (line.startsWith(GIT_TIMESTAMP_PREFIX)) {
            const seconds = Number(line.slice(GIT_TIMESTAMP_PREFIX.length))
            currentTimestamp = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : null
        } else if (currentTimestamp && !timestamps.has(line)) {
            timestamps.set(line, currentTimestamp)
        }
    }

    return timestamps
}

/** `git diff -z --diff-filter=D` 的输出，只留 doc/ 下的路径。 */
export const parseDeletedPaths = (stdout: string) =>
    stdout.split('\0').map(normalizePath).filter(path => path.startsWith('doc/'))

export const parseGitTimestampCache = (parsed: unknown): GitTimestampCache | null => {
    if (!parsed || typeof parsed !== 'object') return null
    const record = parsed as Partial<GitTimestampCache>
    const head = record.head
    if (record.version !== GIT_TIMESTAMP_CACHE_VERSION || !head || !isCommitHash(head)) return null
    if (!record.timestamps || typeof record.timestamps !== 'object') return null

    const timestamps: Record<string, number> = {}
    for (const [path, time] of Object.entries(record.timestamps)) {
        if (typeof time === 'number' && Number.isFinite(time) && time > 0) timestamps[path] = time
    }
    return { version: GIT_TIMESTAMP_CACHE_VERSION, head, timestamps }
}

/**
 * HEAD 没变时复用缓存。
 * 缓存提交仍是祖先时合并增量，并删掉这段历史里删除的路径。
 * 增量失败或历史被改写时用全量结果。head 不是提交哈希时不写缓存。
 */
export const resolveGitTimestamps = (input: {
    head: string
    cache: GitTimestampCache | null
    ancestor: boolean
    incremental: GitTimestampIncremental | null
    full: Map<string, number>
}): { timestamps: Map<string, number>, persist: boolean } => {
    const cache = isCommitHash(input.head) ? input.cache : null

    if (cache?.head === input.head) {
        return { timestamps: new Map(Object.entries(cache.timestamps)), persist: false }
    }

    if (cache && input.ancestor && input.incremental) {
        const timestamps = new Map(Object.entries(cache.timestamps))
        for (const [path, time] of input.incremental.updates) timestamps.set(path, time)
        for (const path of input.incremental.deleted) timestamps.delete(path)
        return { timestamps, persist: true }
    }

    return { timestamps: input.full, persist: isCommitHash(input.head) }
}
