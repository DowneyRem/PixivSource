<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import SummaryLinks from './SummaryLinks.vue'
import type { SummaryIndexData } from './summaryIndex.data.ts'

const { frontmatter } = useData()

const page = computed(
    () => frontmatter.value.summaryIndex as SummaryIndexData | undefined
)

const logoSrc = computed(() => {
    const logo = page.value?.logo
    if (!logo) return ''
    if (/^(?:[a-z]+:|\/\/)/i.test(logo)) return logo
    return withBase(logo)
})
</script>

<template>
  <div v-if="page" class="year-summary">
    <div class="sheet">
      <header class="masthead">
        <img v-if="logoSrc" :src="logoSrc" alt="" />
        <p v-if="page.kicker" class="kicker"><b>{{ page.kicker }}</b></p>
        <div class="mast">
          <h1>{{ page.heading }}</h1>
        </div>
      </header>

      <SummaryLinks />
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
  --stamp: #3d3832;
  --shadow: rgba(28, 25, 22, 0.04);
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
  padding: 4px 60px 48px;
}
.sheet :deep(.summary-links) {
  margin-top: 28px;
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

@media (max-width: 900px) {
  .sheet { padding: 0 28px 36px; }
  .masthead img { width: 200px; }
  h1 { font-size: 48px; }
}
@media (max-width: 640px) {
  .sheet { padding: 0 16px 32px; }
  .masthead img { width: 168px; }
  h1 { font-size: 40px; letter-spacing: 0.04em; }
  .kicker { font-size: 18px; }
}
</style>
