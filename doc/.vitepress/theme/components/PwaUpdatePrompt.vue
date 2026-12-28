<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { useI18n } from '../utils/i18n'

const { needRefresh, updateServiceWorker } = useRegisterSW()
const dismissed = ref(false)

watch(needRefresh, (v) => { if (v) dismissed.value = false })

const messages = {
  'zh-CN': {
      message: '发现新版本，是否立即刷新？',
      refresh: '立即刷新',
      close: '暂不更新'
  },
  'zh-TW': {
      message: '發現新版本，是否立即重新整理？',
      refresh: '立即重新整理',
      close: '暫不更新'
  },
  'en-US': {
      message: 'A new version is available. Refresh now?',
      refresh: 'Refresh',
      close: 'Later'
  },
  zh: {
      message: '发现新版本，是否立即刷新？',
      refresh: '立即刷新',
      close: '暂不更新'
  },
  en: {
      message: 'A new version is available. Refresh now?',
      refresh: 'Refresh',
      close: 'Later'
  },
}

const { t } = useI18n(messages)
const refresh = () => updateServiceWorker(true)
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
    /* 文案换行后条会变高。底边放在两个圆形按钮的中点，再下移半个自身高度，刷新按钮保持竖直居中 */
    bottom: 85px;
    translate: 0 50%;
    max-width: none;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    font-size: 13px;
  }

  .pwa-update-refresh,
  .pwa-update-close {
    align-self: center;
  }
}
</style>
