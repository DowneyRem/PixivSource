<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { useI18n } from '../utils/i18n'

const { page, frontmatter } = useData()

const messages = {
  'zh-CN': '更新时间',
  'zh-TW': '更新時間',
  'zh-HK': '更新時間',
  'en-US': 'Last Updated',
  'ja-JP': '最終更新',
  en: 'Last Updated',
  zh: '更新时间',
}

const { t: label, lang } = useI18n(messages)

const timestamp = computed(() => frontmatter.value.lastUpdated || page.value.lastUpdated)
const showLastUpdated = computed(() => {
  if (frontmatter.value.lastUpdated === false) return false
  return !!timestamp.value
})
const dateStr = computed(() => timestamp.value ? new Date(timestamp.value).toLocaleDateString(lang.value) : '')
</script>

<template>
  <div v-if="showLastUpdated" class="LastUpdated">
    <p>{{ label }}: {{ dateStr }}</p>
  </div>
</template>

<style>
.LastUpdated {
  color: var(--vp-c-text-2);
}
</style>