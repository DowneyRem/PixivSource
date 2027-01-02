const isPrerelease = (release: unknown) =>
    Boolean(release && typeof release === 'object' && (release as { prerelease?: boolean }).prerelease)

/** 从标签里取出第一段点分版本，例如 3.26.070423。 */
export const parseReleaseVersion = (tag: unknown): number[] | null => {
    const match = String(tag ?? '').match(/\d+(?:\.\d+)+/)
    if (!match) return null
    return match[0].split('.').map((part) => Number(part))
}

export const compareReleaseVersion = (left: readonly number[], right: readonly number[]) => {
    const length = Math.max(left.length, right.length)
    for (let index = 0; index < length; index++) {
        const diff = (left[index] ?? 0) - (right[index] ?? 0)
        if (diff) return diff
    }
    return 0
}

/**
 * 在发行列表里选一条。
 * 要预发布时看全部，否则只看正式版。
 * 第一条能解析出版本号时，取版本号最大的那条；否则沿用接口顺序的第一条。
 */
export const getTargetRelease = <T extends { tag_name?: unknown; prerelease?: boolean }>(
    releases: readonly T[] | null | undefined,
    item: { prerelease?: boolean } | null | undefined,
): T | null => {
    if (!releases?.length) return null

    const pool = item?.prerelease ? releases : releases.filter((release) => !isPrerelease(release))
    const candidates = pool.length ? pool : releases
    const firstVersion = parseReleaseVersion(candidates[0]?.tag_name)
    if (!firstVersion) return candidates[0]

    let best = candidates[0]
    let bestVersion = firstVersion
    for (const release of candidates.slice(1)) {
        const version = parseReleaseVersion(release?.tag_name)
        if (version && compareReleaseVersion(version, bestVersion) > 0) {
            best = release
            bestVersion = version
        }
    }
    return best
}
