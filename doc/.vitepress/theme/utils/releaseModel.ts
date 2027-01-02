/** GitHub / Gitee 发行列表清洗后的结构。缓存里只存这一份。 */

export type RawReleaseAsset = {
    id?: string | number
    name?: string
    browser_download_url?: string
    size?: number | null
    updated_at?: string
}

export type RawRelease = {
    tag_name?: string
    name?: string
    prerelease?: boolean
    published_at?: string | null
    created_at?: string | null
    body?: string | null
    html_url?: string
    assets?: RawReleaseAsset[] | null
}

export type ReleaseAsset = {
    id: string | number
    name: string
    browser_download_url: string
    size: number | null
}

export type NormalizedRelease = {
    tag_name: string
    prerelease: boolean
    published_at: string | null
    body: string
    html_url: string
    assets: ReleaseAsset[]
}

export const isRawRelease = (value: unknown): value is RawRelease =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const isReleaseAsset = (value: unknown): value is ReleaseAsset => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    const asset = value as Record<string, unknown>
    const idOk = typeof asset.id === 'string' || typeof asset.id === 'number'
    const sizeOk = asset.size === null || typeof asset.size === 'number'
    return idOk
        && typeof asset.name === 'string'
        && typeof asset.browser_download_url === 'string'
        && sizeOk
}

export const isNormalizedRelease = (value: unknown): value is NormalizedRelease => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    const release = value as Record<string, unknown>
    const publishedOk = release.published_at === null || typeof release.published_at === 'string'
    return typeof release.tag_name === 'string'
        && typeof release.prerelease === 'boolean'
        && publishedOk
        && typeof release.body === 'string'
        && typeof release.html_url === 'string'
        && Array.isArray(release.assets)
        && release.assets.every(isReleaseAsset)
}

export type ReleaseCacheEntry = {
    time: number
    ttl: number
    data: NormalizedRelease[]
}

/** 读 localStorage 之前先确认是清洗后的发行列表。坏数据当成没有缓存。 */
export const parseReleaseCacheEntry = (raw: string): ReleaseCacheEntry | null => {
    try {
        const entry: unknown = JSON.parse(raw)
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null
        const record = entry as Record<string, unknown>
        if (typeof record.time !== 'number' || !Number.isFinite(record.time)) return null
        if (typeof record.ttl !== 'number' || !Number.isFinite(record.ttl)) return null
        if (!Array.isArray(record.data) || !record.data.every(isNormalizedRelease)) return null
        return { time: record.time, ttl: record.ttl, data: record.data }
    } catch {
        return null
    }
}
