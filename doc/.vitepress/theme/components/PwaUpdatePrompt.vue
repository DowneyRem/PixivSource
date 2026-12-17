<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { useRegisterSW } from 'virtual:pwa-register/vue'

const { needRefresh, updateServiceWorker } = useRegisterSW()
const { lang } = useData()

const dismissed = ref(false)

// 后续出现新的更新时，重新允许显示提示
watch(needRefresh, (available) => {
  if (available) dismissed.value = false
})

const i18n: Record<string, { message: string; refresh: string; close: string }> = {
  zh: {
    message: '发现新版本，是否立即刷新？',
    refresh: '立即刷新',
    close: '暂不更新'
  },
  'zh-TW': {
    message: '發現新版本，是否立即重新整理？',
    refresh: '立即重新整理',
    close: '暫不更新'
  },
  en: {
    message: 'A new version is available. Refresh now?',
    refresh: 'Refresh',
    close: 'Later'
  }
}

const t = computed(() => {
  const currentLang = lang.value || ''
  const shortLang = currentLang.slice(0, 2)
  return i18n[currentLang] || i18n[shortLang] || i18n['en']
})

const refresh = () => {
  updateServiceWorker(true)
}
</script>

<template>
  <Transition name="pwa-update-fade">
    <div v-if="needRefresh && !dismissed" class="pwa-update-prompt" role="status" aria-live="polite">
      <span class="pwa-update-message">{{ t.message }}</span>
      <button type="button" class="pwa-update-refresh" @click="refresh">{{ t.refresh }}</button>
      <button type="button" class="pwa-update-close" :aria-label="t.close" @click="dismissed = true">×</button>
    </div>
  </Transition>
</template>

<style scoped>
.pwa-update-prompt {
  position: fixed;
  right: 96px; /* 两个圆形按钮占 20-80px，再留 16px 间距 */
  bottom: 60px; /* 与两个圆形按钮的整体中心对齐 */
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: calc(100vw - 112px);
  padding: 12px 16px;
  background-color: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  box-shadow: var(--vp-shadow-3);
  color: var(--vp-c-text-1);
  font-size: 14px;
}

.pwa-update-message {
  min-width: 0;
}

.pwa-update-refresh {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 6px;
  background-color: var(--vp-c-brand-1);
  color: #fff;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 0.2s;
}

.pwa-update-refresh:hover {
  background-color: var(--vp-c-brand-2);
}

.pwa-update-close {
  flex-shrink: 0;
  padding: 0 4px;
  color: var(--vp-c-text-2);
  font-size: 18px;
  line-height: 1;
}

.pwa-update-close:hover {
  color: var(--vp-c-text-1);
}

.pwa-update-fade-enter-active,
.pwa-update-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.pwa-update-fade-enter-from,
.pwa-update-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (max-width: 640px) {
  .pwa-update-prompt {
    left: 16px;
    right: 96px;
    bottom: 60px;
    max-width: none;
    gap: 8px;
    padding: 10px 12px;
    font-size: 13px;
  }
}
</style>
