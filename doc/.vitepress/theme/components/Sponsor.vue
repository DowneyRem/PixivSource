<script setup>
import { computed } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import { useI18n } from '../utils/i18n'

const messages = {
    'zh-CN': {afdian: '爱发电', alipay: '支付宝转账', wechat: '微信赞赏',},
    'zh-TW': {afdian: '愛發電', alipay: '支付寶轉帳', wechat: '微信讚賞',},
    'en-US': {afdian: 'Afdian', alipay: 'Alipay', wechat: 'WeChat Reward',},
    zh: { afdian: '爱发电', alipay: '支付宝转账', wechat: '微信赞赏' },
    en: { afdian: 'Afdian', alipay: 'Alipay', wechat: 'WeChat Reward' },
}

const { t } = useI18n(messages)
const { site } = useData()
const route = useRoute()

const isSponsorPage = computed(() => {
    const base = site.value.base || '/'
    let path = route.path || '/'
    if (base !== '/' && path.startsWith(base)) {
        path = `/${path.slice(base.length)}`
    }
    path = path.replace(/\.html$/, '').replace(/\/+$/, '') || '/'
    return /(?:^|\/)Sponsor$/i.test(path)
})

const assetSrc = (src) => {
    if (!src) return ''
    if (/^(?:[a-z]+:|\/\/|data:)/i.test(src)) return src
    const normalized = src.startsWith('/') ? src : `/${String(src).replace(/^\.\//, '')}`
    return withBase(normalized)
}

const defaultLinks = computed(() => [
    { text: t.value.afdian, icon: '❤️', url: 'https://afdian.com/a/DowneyRem', color: '#946ce6' },
    { text: 'GitHub Sponsors', icon: '🐙', url: 'https://github.com/sponsors/DowneyRem', color: '#000000' },
])

const defaultQrs = computed(() => [
    { name: t.value.alipay, image: './img/SponsorAlipay.png', logo: './img/Alipay.svg' },
    { name: t.value.wechat, image: './img/SponsorWechatReward.png', logo: './img/WechatPay.svg' },
])

const props = defineProps({
    // 独立定义的链接按钮
    links: {
        type: Array,
    },
    // 独立定义的二维码卡片
    qrs: {
        type: Array,
    }
})

const resolvedLinks = computed(() => props.links ?? defaultLinks.value)
const resolvedQrs = computed(() => {
    if (props.qrs) return props.qrs
    return isSponsorPage.value ? defaultQrs.value : []
})
</script>


<template>
  <div class="sponsor-wrapper">
    <div v-if="resolvedLinks.length" class="links-container">
      <a
          v-for="(link, index) in resolvedLinks"
          :key="'link-' + index"
          :href="link.url"
          target="_blank"
          class="sponsor-btn"
          :style="{ '--btn-color': link.color || '#946ce6' }"
      >
        <span class="icon">{{ link.icon }}</span> &nbsp; {{ link.text }}
      </a>
    </div>

    <div v-if="resolvedQrs.length" class="qrs-container">
      <div
          v-for="(qr, index) in resolvedQrs"
          :key="'qr-' + index"
          class="qr-card"
      >
        <div class="qr-header">
          <img v-if="qr.logo" :src="assetSrc(qr.logo)" class="qr-logo" />
          <span class="qr-title">{{ qr.name }}</span>
        </div>
        <div class="qr-body">
          <img :src="assetSrc(qr.image)" :alt="qr.name" class="qr-image" />
        </div>
        <p v-if="qr.desc" class="qr-desc">{{ qr.desc }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sponsor-wrapper {
  margin: 2rem 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
}

/* 按钮组样式 */
.links-container {
  display: flex;
  justify-content: center;
  gap: 1rem;
  flex-wrap: wrap;
  width: 100%;
}

.sponsor-btn {
  text-decoration: none !important;
  display: flex;
  align-items: center;
  padding: 10px 24px;
  background-color: var(--btn-color);
  color: #fff !important;
  border-radius: 50px;
  font-weight: 600;
  font-size: 14px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  transition: all 0.3s ease;
}

.sponsor-btn:hover {
  transform: translateY(-2px);
  filter: brightness(1.1);
  box-shadow: 0 6px 15px rgba(0,0,0,0.15);
}

/* 二维码卡片样式 */
.qrs-container {
  display: flex;
  justify-content: center;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.qr-card {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 16px;
  width: 200px;
  text-align: center;
  transition: border-color 0.3s;
}

.qr-card:hover {
  border-color: var(--vp-c-brand-1);
}

.qr-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-bottom: 12px;
}

.qr-logo { width: 18px; height: 18px; }
.qr-title { font-size: 13px; font-weight: 600; color: var(--vp-c-text-1); }

.qr-image {
  width: 100%;
  border-radius: 8px;
  background: white;
  padding: 4px;
}

.qr-desc {
  margin-top: 8px;
  font-size: 11px;
  color: var(--vp-c-text-2);
}

.thanks-text {
  color: var(--vp-c-text-3);
  font-size: 0.85rem;
  font-style: italic;
}

/* 深色模式修正 */
:deep(.dark) .qr-image {
  filter: brightness(0.9);
}
</style>