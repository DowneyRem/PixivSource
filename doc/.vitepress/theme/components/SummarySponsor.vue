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

const { t } = useI18n()
const { localeIndex } = useData()

const visible = computed(() => props.sponsor !== false)

const copy = computed(() => {
    const custom = props.sponsor && typeof props.sponsor === 'object' ? props.sponsor : {}
    const base = {
        title: t('summarySponsor.title'),
        name: t('summarySponsor.name'),
        icon: t('summarySponsor.icon'),
        lead: [...t('summarySponsor.lead')],
        perksLead: t('summarySponsor.perksLead'),
        perks: [...t('summarySponsor.perks')],
        important: t('summarySponsor.important'),
        tipBefore: t('summarySponsor.tipBefore'),
        tipLabel: t('summarySponsor.tipLabel'),
        tipAfter: t('summarySponsor.tipAfter'),
        repo: t('summarySponsor.repo'),
    }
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
