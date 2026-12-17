<script setup lang="ts">
import Giscus, { type AvailableLanguage, type Repo, type Theme } from '@giscus/vue'
import { useData, useRoute } from 'vitepress'
import { computed } from 'vue'

const REPO: Repo = 'DowneyRem/PixivSource'
const REPO_ID = 'MDEwOlJlcG9zaXRvcnkzNTQyNDk4OTc='
const CATEGORY = 'General'
const CATEGORY_ID = 'DIC_kwDOFR1sqc4C0ryo'

const GISCUS_LANGS: Record<string, AvailableLanguage> = {
    'zh-CN': 'zh-CN',
    'zh-TW': 'zh-CN',
    'en-US': 'en',
    en: 'en'
}

/**
 * 生成 Giscus 讨论串键：格式与 pathname 映射一致，
 * 但让 /zh-TW/ 页面复用对应简体页面的讨论串。
 */
const getGiscusDiscussionTerm = (pathname: string): string => {
    const normalizedPathname = pathname.replace(/\/zh-TW(?=\/|$)/, '')
    if (normalizedPathname.length < 2) return 'index'
    return normalizedPathname.substring(1).replace(/\.\w+$/, '')
}

const { frontmatter, isDark, lang } = useData()
const route = useRoute()

const visible = computed(() => {
    if (frontmatter.value.layout === 'home') return false
    return frontmatter.value.comment === undefined || Boolean(frontmatter.value.comment)
})

const term = computed(() => {
    const routePath = route.path
    return getGiscusDiscussionTerm(typeof window === 'undefined' ? routePath : window.location.pathname)
})

const giscusLang = computed<AvailableLanguage>(() => GISCUS_LANGS[lang.value] ?? 'zh-CN')
const giscusTheme = computed<Theme>(() => (isDark.value ? 'transparent_dark' : 'light'))
</script>

<template>
    <div v-if="visible" id="giscus" class="giscus-comments">
        <Giscus
            :key="`${route.path}:${giscusLang}`"
            id="comment"
            :repo="REPO"
            :repo-id="REPO_ID"
            :category="CATEGORY"
            :category-id="CATEGORY_ID"
            mapping="specific"
            :term="term"
            :lang="giscusLang"
            :theme="giscusTheme"
            reactions-enabled="1"
            input-position="bottom"
            loading="lazy"
        />
    </div>
</template>

<style scoped>
.giscus-comments {
    height: auto;
    margin-top: 40px;
    border-top: 1px solid var(--vp-c-divider);
    padding-top: 20px;
}
</style>
