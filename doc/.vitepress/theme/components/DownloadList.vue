<script setup lang="ts">
/**
 * DownloadList.vue
 * 软件下载页面组件，负责：
 * - 从 frontmatter.legadoRepos / thirdPartyRepos 读取下载卡片配置
 * - 并发拉取 GitHub / Gitee API Release 数据（支持翻页、重试、过期缓存兜底）
 * - 提供「显示全部」全局开关
 * - 将格式化后的数据 + getDownloadUrl 函数传递给 DownloadCard 子组件
 *
 * 与 DownloadCard.vue 配合使用，放置在同一目录下即可。
 *
 * frontmatter 格式：
 * legadoRepos:
 *   - name: 阅读 Sigma
 *     desc: 极致阅读体验
 *     icon: /img/LegadoSigma.png
 *     link: https://github.com/Luoyacheng/legado-E
 *     recommend: plus_releaseS    # 推荐关键词（匹配 asset 文件名）
 *     show_assets: 2              # 默认折叠后显示几个
 *     prerelease: false           # 取最新正式版还是最新预发布版
 *     hide: true                  # 不展开「显示所有」时隐藏
 *
 * # 如需直链卡片，url 字段替代 link：
 * - name: 某 APK
 *   desc: 说明
 *   icon: /img/xxx.png
 *   url: https://example.com/xxx.apk
 *   label: 立即下载
 *   version: "3.26"
 *   date: "2025/01/01"
 *   size: "12.3 MB"
 *   recommend: true
 */

import { computed, onMounted, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import DownloadCard from './DownloadCard.vue'
import { useI18n } from '../utils/i18n'
import {
  resolveRepoMeta,
  transformReleases,
  fetchAllReleases,
  getTargetRelease,
  readCache,
  readStaleCache,
  writeCache,
  CACHE_TTL,
  type NormalizedRelease,
} from '../utils/releases'

type RepoItem = {
  link?: string
  github?: string
  url?: string
  hide?: boolean
  prerelease?: boolean
}

const { frontmatter, localeIndex } = useData()
const { t, locale } = useI18n()

// ---------- 配置读取 ----------
const asRepoList = (value: unknown): RepoItem[] =>
    Array.isArray(value) ? value.filter((item): item is RepoItem => Boolean(item) && typeof item === 'object') : []

const legadoList = computed(() => asRepoList(frontmatter.value.legadoRepos))
const thirdPartyList = computed(() => asRepoList(frontmatter.value.thirdPartyRepos))

// ---------- 全局开关 ----------
const showAllRepos = ref(false)
const useGithubProxy = ref(false)
const isZhCN = computed(() => locale.value === 'zh-CN')

// ---------- 下载加速配置 ----------
const GITHUB_PROXY = 'https://githubdl.furry.pub/'

const getDownloadUrl = (originalUrl?: string) => {
  if (!originalUrl || typeof originalUrl !== 'string') return ''

  if (!useGithubProxy.value) return originalUrl

  // 匹配所有 GitHub 相关链接
  if (originalUrl.includes('github.com') || originalUrl.includes('api.github.com')) {
    let cleanUrl = originalUrl
    if (cleanUrl.startsWith('https://')) {
      cleanUrl = cleanUrl.slice(8)
    }
    return GITHUB_PROXY + cleanUrl
  }

  return originalUrl
}

// ---------- 按需过滤卡片列表 ----------
const visibleLegadoList = computed(() =>
    showAllRepos.value ? legadoList.value : legadoList.value.filter(item => !item.hide)
)
const visibleThirdPartyList = computed(() =>
    showAllRepos.value ? thirdPartyList.value : thirdPartyList.value.filter(item => !item.hide)
)
const visibleRepoList = computed(() => [...visibleLegadoList.value, ...visibleThirdPartyList.value])

const moreLink = computed(() => {
  const locale = localeIndex.value
  return withBase(locale && locale !== 'root' ? `/${locale}/Legado` : '/Legado')
})

// ---------- API 数据存储 ----------
const releaseMap = ref<Record<string, NormalizedRelease[]>>({})
const loadingMap = ref<Record<string, boolean>>({})

const getRepoKey = (item?: RepoItem | null) => item?.link || item?.github || ''

// ---------- 取目标 Release ----------
const getTargetReleaseForItem = (repoItem: RepoItem) => {
  const releases = releaseMap.value[getRepoKey(repoItem)]
  return getTargetRelease(releases, repoItem)
}

// ---------- 拉取 Release ----------
const fetchRepoRelease = async (repoItem: RepoItem) => {
  const repoKey = getRepoKey(repoItem)
  if (!repoKey) return
  if (releaseMap.value[repoKey] || loadingMap.value[repoKey]) return

  const meta = resolveRepoMeta(repoKey)
  if (!meta) return

  const cacheKey = meta.apiUrl
  const cached = readCache(cacheKey)
  if (cached) {
    releaseMap.value[repoKey] = cached
    return
  }

  loadingMap.value[repoKey] = true

  try {
    const rawData = await fetchAllReleases(meta.apiUrl)
    const releases = transformReleases(rawData, meta.platform, meta.webUrl)

    writeCache(cacheKey, releases, CACHE_TTL[meta.platform] || CACHE_TTL.github)
    releaseMap.value[repoKey] = releases
  } catch (error) {
    console.error(`[DownloadList] 拉取失败: ${repoKey}`, error)
    const stale = readStaleCache(cacheKey)
    if (stale) releaseMap.value[repoKey] = stale
  } finally {
    loadingMap.value[repoKey] = false
  }
}

// 仅请求当前可见卡片；展开“显示所有”时再懒加载隐藏分支
const fetchVisibleReleases = () => {
  for (const item of visibleRepoList.value) {
    void fetchRepoRelease(item)
  }
}

onMounted(fetchVisibleReleases)
watch(visibleRepoList, fetchVisibleReleases)
</script>

<template>
  <div class="vp-download-container">
    <h1 class="vp-h1">{{ t('downloadList.title') }}</h1>

    <div class="category-section" v-if="visibleLegadoList.length">
      <h2 class="category-title">{{ t('downloadList.legadoTitle') }}</h2>
      <div class="global-filter-bar">
        <label class="filter-checkbox-label">
          <input v-model="showAllRepos" type="checkbox" class="filter-checkbox" />
          <span class="checkbox-custom-text">{{ t('downloadList.showAll') }}</span>
        </label>
        <label class="filter-checkbox-label" v-if="isZhCN">
          <input v-model="useGithubProxy" type="checkbox" class="filter-checkbox proxy-checkbox" />
          <span class="checkbox-custom-text">启用 GitHub 加速</span>
        </label>
      </div>

      <div class="download-grid">
        <DownloadCard
            v-for="(item, index) in visibleLegadoList"
            :key="getRepoKey(item) || item.url || `legado-${index}`"
            :item="item"
            :release="getTargetReleaseForItem(item)"
            :loading="!!loadingMap[getRepoKey(item)]"
            :get-download-url="getDownloadUrl"
        />
      </div>
    </div>

    <div class="category-section" v-if="visibleThirdPartyList.length">
      <h2 class="category-title">{{ t('downloadList.thirdPartyTitle') }}</h2>
      <div class="download-grid">
        <DownloadCard
            v-for="(item, index) in visibleThirdPartyList"
            :key="getRepoKey(item) || item.url || `third-${index}`"
            :item="item"
            :release="getTargetReleaseForItem(item)"
            :loading="!!loadingMap[getRepoKey(item)]"
            :get-download-url="getDownloadUrl"
        />
      </div>
    </div>
  </div>

  <div class="bottom-info-banner">
    <p class="more-link-text">
      {{ t('downloadList.moreLink') }}
      <a :href="moreLink" class="banner-link"><span>{{ t('downloadList.moreBtn') }}</span></a>
    </p>
    <p class="copyright-text">{{ t('downloadList.copyright') }}</p>
  </div>
</template>

<style scoped>
.vp-download-container { margin-top: 2rem; width: 100%; }

.vp-h1 {
  font-size: 30px;
  font-weight: 800;
  text-align: center;
  display: block;
  margin: 0 auto 32px;
  padding-top: 40px;
}

.global-filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  align-items: center;
  margin-bottom: 1.5rem;
  padding: 12px 16px;
  background-color: var(--vp-c-bg-alt);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.filter-checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.filter-checkbox {
  width: 16px;
  height: 16px;
  accent-color: var(--vp-c-brand-1);
  cursor: pointer;
}

.proxy-checkbox {
  accent-color: #f38020;
}

.checkbox-custom-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
  display: flex;
  align-items: center;
  gap: 6px;
}

.download-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 1.5rem;
}

.download-grid :deep(.download-card) {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
}

.bottom-info-banner {
  margin-top: 1rem;
  margin-bottom: 1rem;
  padding: 1.5rem;
  text-align: center;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
}

.more-link-text {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  margin: 0 0 12px 0 !important;
}

.banner-link {
  color: var(--vp-c-brand-1) !important;
  text-decoration: none !important;
  font-weight: 700;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s ease;
  display: inline-block;
}

.banner-link:hover {
  color: var(--vp-c-brand-2) !important;
  background-color: var(--vp-c-brand-dimm);
  transform: translateY(-1px);
}

.copyright-text {
  font-size: 0.85rem;
  color: var(--vp-c-text-3);
  margin: 0 !important;
  letter-spacing: 0.5px;
}

@media (max-width: 580px) {
  .global-filter-bar { flex-direction: column; align-items: flex-start; gap: 0.8rem; }
}
</style>