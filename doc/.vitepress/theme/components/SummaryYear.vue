<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import SummaryLinks from './SummaryLinks.vue'
import SummarySponsor, { type SummarySponsorValue } from './SummarySponsor.vue'

type Stat = { title: string; note?: string }
type RecordItem = { label: string; value: string; detail?: string }
type Month = {
    label: string
    date?: string
    title: string
    version?: string
    text?: string
    muted?: boolean
}
type Thread = { index: string; title: string; text?: string }

export type YearSummaryData = {
    logo?: string
    year?: string
    yearAccent?: string
    heading?: string
    kicker?: string
    statsTitle?: string
    stats?: Stat[]
    recordsTitle?: string
    records?: RecordItem[]
    monthsTitle?: string
    months?: Month[]
    threadsTitle?: string
    threads?: Thread[]
    sponsor?: SummarySponsorValue
}

const props = defineProps<{ data?: YearSummaryData }>()
const { frontmatter } = useData()

const summary = computed(
    () => props.data ?? (frontmatter.value.SummaryYear as YearSummaryData | undefined)
)

const sponsor = computed(() => summary.value?.sponsor)

const logoSrc = computed(() => {
    const logo = summary.value?.logo
    if (!logo) return ''
    if (/^(?:[a-z]+:|\/\/)/i.test(logo)) return logo
    return withBase(logo)
})

const yearParts = computed(() => {
    const year = summary.value?.year ?? ''
    const accent = summary.value?.yearAccent ?? ''
    if (accent && year.endsWith(accent)) {
        return { prefix: year.slice(0, year.length - accent.length), accent }
    }
    return { prefix: year, accent: '' }
})
</script>

<template>
  <div v-if="summary" class="year-summary">
    <div class="sheet">
      <header class="masthead">
        <img v-if="logoSrc" :src="logoSrc" alt="" />
        <p v-if="summary.kicker" class="kicker"><b>{{ summary.kicker }}</b></p>
        <div class="mast">
          <p class="year">{{ yearParts.prefix }}<span v-if="yearParts.accent">{{ yearParts.accent }}</span></p>
          <h1>{{ summary.heading }}</h1>
        </div>
      </header>

      <template v-if="summary.stats?.length">
        <h2><em>✦</em>{{ summary.statsTitle }}</h2>
        <section class="stats">
          <div v-for="item in summary.stats" :key="item.title" class="stat">
            <b>{{ item.title }}</b>
            <span v-if="item.note">{{ item.note }}</span>
          </div>
        </section>
      </template>

      <template v-if="summary.records?.length">
        <h2><em>✦</em>{{ summary.recordsTitle }}</h2>
        <section class="records">
          <article v-for="item in summary.records" :key="item.label" class="record">
            <em>{{ item.label }}</em>
            <strong>{{ item.value }}</strong>
            <span v-if="item.detail">{{ item.detail }}</span>
          </article>
        </section>
      </template>

      <template v-if="summary.months?.length">
        <h2><em>✦</em>{{ summary.monthsTitle }}</h2>
        <section class="grid">
          <article
            v-for="item in summary.months"
            :key="item.label"
            class="stamp"
            :class="{ rest: item.muted }"
          >
            <div class="top">
              <span>{{ item.label }}</span>
              <span>{{ item.date }}</span>
            </div>
            <div class="theme">{{ item.title }}</div>
            <div v-if="item.version" class="ver">{{ item.version }}</div>
            <p v-if="item.text">{{ item.text }}</p>
          </article>
        </section>
      </template>

      <template v-if="summary.threads?.length">
        <h2><em>✦</em>{{ summary.threadsTitle }}</h2>
        <section class="works">
          <div v-for="item in summary.threads" :key="item.index" class="work">
            <i>{{ item.index }}</i>
            <div>
              <strong>{{ item.title }}</strong>
              <span v-if="item.text">{{ item.text }}</span>
            </div>
          </div>
        </section>
      </template>

      <SummaryLinks />
      <SummarySponsor :sponsor="sponsor" />
    </div>
  </div>
</template>

<style scoped>
.year-summary {
  --paper: #f4efe6;
  --card: #fffdf8;
  --ink: #1c1916;
  --muted: #6d645b;
  --blue: #0096fa;
  --blue-ink: #0a4f86;
  --pink: #e56b8a;
  --april: #efe8dc;
  --stamp: #3d3832;
  --rest: #8a8176;
  --shadow: rgba(28, 25, 22, 0.04);
  --card-line: rgba(28, 25, 22, 0.04);
  --dash: rgba(10, 79, 134, 0.28);
  --glow-pink: rgba(229, 107, 138, 0.16);
  --glow-blue: rgba(0, 150, 250, 0.08);
  width: 100%;
  color: var(--ink);
  background:
    radial-gradient(ellipse at 90% -10%, var(--glow-pink), transparent 42%),
    radial-gradient(ellipse at 0% 100%, var(--glow-blue), transparent 36%),
    var(--paper);
  font-family: "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif;
}

.sheet {
  box-sizing: border-box;
  width: min(1080px, 100%);
  margin: 0 auto;
  padding: 56px 60px 48px;
}
.sheet * { box-sizing: border-box; }
.masthead {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-bottom: 6px;
}
.masthead img {
  width: 240px;
  height: auto;
  display: block;
  filter: drop-shadow(0 10px 16px rgba(28, 25, 22, 0.1));
}
.mast { margin-top: 14px; }
.year {
  margin: 0;
  font-size: 92px;
  line-height: 0.86;
  font-weight: 600;
  letter-spacing: -3px;
  color: var(--ink);
  font-family: Bahnschrift, "Segoe UI", sans-serif;
}
.year span { color: var(--blue); }
h1 {
  margin: 4px 0 0;
  font-size: 60px;
  line-height: 1.05;
  font-weight: 800;
  letter-spacing: 0.06em;
  margin-right: -0.06em;
  color: var(--ink);
  border: 0;
}
.kicker {
  margin: -6px 0 0;
  font-size: 22px;
  font-weight: 600;
  color: var(--muted);
}
.kicker b { color: var(--blue-ink); font-weight: 700; }
.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.stat {
  background: var(--card);
  border-radius: 18px;
  padding: 20px 24px 18px;
  box-shadow: 0 8px 0 var(--shadow);
  border: 1px solid var(--card-line);
}
.stat b {
  display: block;
  font-size: 32px;
  line-height: 1.2;
  font-weight: 800;
  color: var(--ink);
}
.stat span {
  display: block;
  margin-top: 6px;
  font-size: 18px;
  color: var(--muted);
}
.records {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.record {
  background: var(--card);
  border-radius: 18px;
  padding: 16px 18px 14px;
  border: 1px solid var(--card-line);
}
.record em {
  font-style: normal;
  font-size: 15px;
  font-weight: 700;
  color: var(--pink);
  letter-spacing: 0.08em;
}
.record strong {
  display: block;
  margin-top: 4px;
  font-size: 26px;
  line-height: 1.2;
}
.record span {
  display: block;
  margin-top: 4px;
  font-size: 16px;
  line-height: 1.45;
  color: var(--muted);
}
h2 {
  margin: 40px 0 16px;
  font-size: 22px;
  letter-spacing: 0.16em;
  font-weight: 800;
  color: var(--ink);
  border: 0;
  padding: 0;
}
h2 em {
  font-style: normal;
  color: var(--pink);
  margin-right: 8px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.stamp {
  background: var(--card);
  border-radius: 22px;
  padding: 18px 18px 16px;
  min-height: 196px;
  border: 1.5px dashed var(--dash);
  box-shadow: 0 10px 0 var(--shadow);
  display: flex;
  flex-direction: column;
}
.stamp .top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  color: var(--muted);
  font-size: 16px;
  font-weight: 700;
}
.stamp .theme {
  margin: 8px 0 0;
  font-size: 30px;
  font-weight: 800;
  letter-spacing: 0.02em;
  line-height: 1.25;
}
.stamp .ver {
  margin-top: 6px;
  color: var(--blue);
  font-weight: 800;
  font-size: 16px;
  font-family: Bahnschrift, "Segoe UI", sans-serif;
}
.stamp p {
  margin: 10px 0 0;
  font-size: 16px;
  line-height: 1.45;
  color: var(--stamp);
}
.stamp.rest { background: var(--april); border-style: dotted; }
.stamp.rest .theme { color: var(--rest); }
.works { display: flex; flex-direction: column; gap: 12px; }
.work {
  display: grid;
  grid-template-columns: 72px 1fr;
  gap: 14px;
  align-items: center;
  background: var(--card);
  border-radius: 18px;
  padding: 14px 18px;
  border: 1px solid var(--card-line);
}
.work i {
  font-style: normal;
  font-family: Bahnschrift, "Segoe UI", sans-serif;
  font-size: 28px;
  font-weight: 800;
  color: var(--blue);
}
.work strong { font-size: 20px; }
.work span {
  display: block;
  margin-top: 4px;
  color: var(--muted);
  font-size: 16px;
  line-height: 1.45;
}
@media (max-width: 900px) {
  .sheet { padding: 40px 28px 36px; }
  .masthead img { width: 200px; }
  .year { font-size: 76px; }
  h1 { font-size: 48px; }
  .grid { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 640px) {
  .sheet { padding: 28px 16px 32px; }
  .masthead img { width: 168px; }
  .year { font-size: 64px; }
  h1 { font-size: 40px; letter-spacing: 0.04em; }
  .kicker { font-size: 18px; }
  h2 { margin-top: 32px; letter-spacing: 0.08em; font-size: 18px; }
  .stats,
  .records,
  .grid { grid-template-columns: 1fr; }
  .stamp { min-height: 0; }
  .stat b { font-size: 26px; }
  .record strong { font-size: 22px; }
  .work { grid-template-columns: 52px 1fr; }
}
</style>

<style>
html.dark .year-summary {
  --paper: var(--vp-c-bg);
  --card: var(--vp-c-bg-soft);
  --ink: var(--vp-c-text-1);
  --muted: var(--vp-c-text-2);
  --blue: #4db2ff;
  --blue-ink: #8ec8ff;
  --pink: #ff8eab;
  --april: var(--vp-c-bg-alt);
  --stamp: var(--vp-c-text-2);
  --rest: var(--vp-c-text-3);
  --shadow: rgba(0, 0, 0, 0.35);
  --card-line: var(--vp-c-divider);
  --dash: rgba(142, 200, 255, 0.35);
  --glow-pink: rgba(255, 142, 171, 0.1);
  --glow-blue: rgba(77, 178, 255, 0.08);
}
</style>
