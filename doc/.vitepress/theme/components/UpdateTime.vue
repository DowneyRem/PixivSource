<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { useI18n } from '../utils/i18n'

const { page, frontmatter } = useData()
const { t, locale } = useI18n()

const timestamp = computed(() => frontmatter.value.lastUpdated || page.value.lastUpdated)
const showLastUpdated = computed(() => {
  if (frontmatter.value.lastUpdated === false) return false
  return !!timestamp.value
})
const dateStr = computed(() => timestamp.value ? new Date(timestamp.value).toLocaleDateString(locale.value) : '')
</script>

<template>
  <div v-if="showLastUpdated" class="LastUpdated">
    <p>{{ t('updateTime.label') }}: {{ dateStr }}</p>
  </div>
</template>

<style>
.LastUpdated {
  color: var(--vp-c-text-2);
}
</style>