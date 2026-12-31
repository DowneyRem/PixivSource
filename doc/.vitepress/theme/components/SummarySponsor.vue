<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { useI18n } from '../utils/i18n'
import DragonChat from './DragonChat.vue'
import Sponsor from './Sponsor.vue'
export type SummarySponsorCopy = {
    title?: string
    name?: string
    icon?: string
    lead?: string[]
    perksLead?: string
    perks?: string[]
    important?: string
    tipBefore?: string
    tipLabel?: string
    tipAfter?: string
    repo?: string
}

export type SummarySponsorValue = boolean | SummarySponsorCopy

const props = defineProps<{ sponsor?: SummarySponsorValue }>()

const messages = {
    'zh-CN': {
        title: '投喂作者',
        name: '唐尼瑞姆',
        icon: '🐲',
        lead: ['如果书源帮到了你，欢迎投喂本龙', '你的鼓励是持续更新的动力～'],
        perksLead: '你将获得：',
        perks: ['加入书源反馈群', '赞助书源的上游开发者', '解锁部分幕后开发内容', '新功能意见优先反馈权'],
        important: '投喂时，可在【留言】中留下【书源】和【你的ID/昵称】',
        tipBefore: '如果暂时没有投喂的打算，可以去',
        tipLabel: 'GitHub',
        tipAfter: '帮本龙点个 ⭐️ Star',
        repo: 'https://github.com/DowneyRem/PixivSource',
    },
    'zh-TW': {
        title: '投餵作者',
        name: '唐尼瑞姆',
        icon: '🐲',
        lead: ['如果書源幫到了你，歡迎投餵本龍', '你的鼓勵是持續更新的動力～'],
        perksLead: '你將獲得：',
        perks: ['加入書源反饋群', '贊助書源的上游開發者', '解鎖部分幕後開發內容', '新功能意見優先反饋權'],
        important: '投餵時，可在【留言】中留下【書源】和【你的ID/暱稱】',
        tipBefore: '如果暫時沒有投餵的打算，可以去',
        tipLabel: 'GitHub',
        tipAfter: '幫本龍點個 ⭐️ Star',
        repo: 'https://github.com/DowneyRem/PixivSource',
    },
    'en-US': {
        title: 'Sponsor',
        name: 'DowneyRem',
        icon: '🐲',
        lead: ['If this helped, consider buying this dragon a coffee!', 'Your support keeps the updates and fixes flying in~'],
        perksLead: "What you'll get:",
        perks: [
            'Your name on the public Thanks list',
            'Access to the exclusive feedback, testing group',
            'Supporting upstream developers of the project',
            'Unlock behind-the-scenes content',
            'Voting power on upcoming features',
        ],
        important: 'Feel free to leave your nickname and mention "PixivSource" in the message, so I can add you to the thanks list!',
        tipBefore: 'If you are not planning to donate now, you can support by ⭐️ starring the',
        tipLabel: 'GitHub repository',
        tipAfter: '',
        repo: 'https://github.com/DowneyRem/PixivSource',
    },
}

const { t } = useI18n(messages)
const { localeIndex } = useData()

const visible = computed(() => props.sponsor !== false)

const copy = computed(() => {
    const custom = props.sponsor && typeof props.sponsor === 'object' ? props.sponsor : {}
    const base = t.value
    const merged = { ...base }
    for (const key of Object.keys(custom) as (keyof SummarySponsorCopy)[]) {
        const value = custom[key]
        if (value !== undefined && value !== '') merged[key] = value as never
    }
    return merged
})

const sponsorHref = computed(() => {
    const locale = localeIndex.value
    const prefix = locale && locale !== 'root' ? `/${locale}` : ''
    return withBase(`${prefix}/Sponsor`)
})
</script>

<template>
  <section v-if="visible" id="Sponsor" class="summary-sponsor">
    <h2>
      <em>✦</em>
      <a :href="sponsorHref">{{ copy.title }}</a>
    </h2>

    <div class="stack">
      <DragonChat compact :name="copy.name" :icon="copy.icon">
        <strong v-for="line in copy.lead" :key="line">{{ line }}<br></strong>
        <div v-if="copy.perks?.length" class="quote-area">
          {{ copy.perksLead }}<br>
          <template v-for="perk in copy.perks" :key="perk">
            · <strong>{{ perk }}</strong><br>
          </template>
        </div>
      </DragonChat>

      <Sponsor :qrs="[]" />

<!--      <p v-if="copy.important" class="note important"><strong>{{ copy.important }}</strong></p>-->
      <p v-if="copy.tipLabel" class="note tip">
        <strong>
          {{ copy.tipBefore }}
          <a :href="copy.repo" target="_blank" rel="noopener noreferrer">{{ copy.tipLabel }}</a>
          {{ copy.tipAfter }}
        </strong>
      </p>
    </div>
  </section>
</template>

<style scoped>
.summary-sponsor,
.summary-sponsor * { box-sizing: border-box; }

h2 {
  margin: 40px 0 16px;
  font-size: 22px;
  letter-spacing: 0.16em;
  font-weight: 800;
  color: var(--ink, var(--vp-c-text-1));
  border: 0;
  padding: 0;
}
h2 em {
  font-style: normal;
  color: var(--pink, #e56b8a);
  margin-right: 8px;
}
h2 a {
  color: inherit;
  text-decoration-line: underline;
  text-decoration-color: var(--blue, #0096fa);
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
}
h2 a:hover { color: var(--blue-ink, #0a4f86); }

.stack {
  width: min(600px, 100%);
  margin: 0 auto;
}

.note {
  margin: 14px 0 0;
  padding: 14px 16px;
  border-radius: 16px;
  background: var(--card, var(--vp-c-bg-soft));
  border: 1px solid var(--card-line, rgba(28, 25, 22, 0.08));
  font-size: 16px;
  line-height: 1.55;
  color: var(--ink, var(--vp-c-text-1));
}
.note.important { border-color: var(--dash, rgba(10, 79, 134, 0.28)); }
.note a {
  color: var(--blue, #0096fa);
  font-weight: 800;
  text-decoration: none;
}
.note a:hover { text-decoration: underline; }

@media (max-width: 640px) {
  h2 { margin-top: 32px; letter-spacing: 0.08em; font-size: 18px; }
  .note { font-size: 15px; }
}
</style>
