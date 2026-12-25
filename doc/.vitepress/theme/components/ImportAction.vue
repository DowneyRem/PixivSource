<script setup lang="ts">
import { computed } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import { useI18n } from '../utils/i18n'

const props = defineProps({
    actions: { type: Array, default: null },
    title: { type: String, default: '' }
})

const { frontmatter } = useData()
const route = useRoute()

const messages = {
    'zh-CN': {
        import: { title: '⚡️ 快速导入' },
        download: { title: '🚀 一键导入' }
    },
    'zh-TW': {
        import: { title: '⚡️ 快速匯入' },
        download: { title: '🚀 一鍵匯入' }
    },
    en: {
        import: { title: '⚡️ Quick Import' },
        download: { title: '🚀 One-Click Import' }
    },
}

const { t, lang } = useI18n(messages)

const pageType = computed(() => {
    const path = route.path.toLowerCase()
    return path.includes('download') ? 'download' : 'import'
})

const computedTitle = computed(() => {
    if (props.title) return props.title
    return t.value[pageType.value]?.title || t.value.import.title
})

const computedLink = computed(() => {
    const currentLang = lang.value || 'zh-CN'
    const shortLang = currentLang.split('-')[0]

    if (shortLang === 'zh' && currentLang !== 'zh-CN') return `/${currentLang}/Import`
    if (shortLang === 'en') return `/en/Import`
    if (shortLang !== 'zh') return `/${shortLang}/Import`
    return `/Import`
})

const computedActions = computed(() => props.actions || frontmatter.value.actions || [])
</script>

<template>
  <div v-if="computedActions.length > 0" class="legado-actions-outer">
    <div class="legado-card main-mode">
      <div class="legado-header">
        <a :href="withBase(computedLink)" class="header-title-link">
          <span class="header-title">{{ computedTitle }}</span>
        </a>
      </div>

      <div class="actions-container">
        <a
            v-for="action in computedActions"
            :key="action.link"
            :href="withBase(action.link)"
            :target="action.target"
            class="action-btn alt"
        >
          <span class="btn-text">{{ action.text }}</span>
        </a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.legado-actions-outer {
  max-width: 640px;
  margin: 32px auto;
  width: 100%;
}

.legado-card {
  background: var(--vp-c-bg-elevated);
  border: 1px solid var(--vp-c-brand-soft);
  border-radius: 20px;
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.2);
  padding: 24px;
  box-sizing: border-box;
}

.legado-header {
  display: flex;
  margin-bottom: 20px;
}

.header-title-link {
  text-decoration: none !important;
}

.header-title-link:hover .header-title {
  color: var(--vp-c-brand-1);
}

.header-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--vp-c-text-2);
  transition: color 0.25s ease;
}

.actions-container {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 16px;
  justify-content: center;
}

/* 默认状态下所有按钮使用 alt 样式 */
.action-btn.alt {
  background-color: var(--vp-button-alt-bg);
  color: var(--vp-button-alt-text);
  border: 1px solid var(--vp-button-alt-border);
}

/* 仅当鼠标悬浮（正下方）时，该按钮切换为 brand 颜色 */
.action-btn.alt:hover {
  background-color: var(--vp-c-brand-1) !important;
  color: var(--vp-button-brand-text) !important;
  border-color: var(--vp-c-brand-1) !important;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 22px;
  border-radius: 14px;
  text-decoration: none !important;
  transition: background-color 0.25s, color 0.25s, border-color 0.25s, transform 0.25s ease;
  white-space: nowrap;
  flex-shrink: 0;
}

.btn-text {
  font-size: 15px;
  font-weight: 700;
}

.action-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

@media (max-width: 480px) {
  .legado-card {
    padding: 20px 16px;
  }
  .actions-container {
    gap: 12px 12px;
  }
  .action-btn {
    padding: 10px 18px;
    font-size: 14px;
  }
}
</style>