<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { data as summaryByLocale, type SummaryIndexData } from './summaryIndex.data.ts'

const { localeIndex, page } = useData()

const indexData = computed(() => {
    const map = summaryByLocale as Record<string, SummaryIndexData | undefined>
    return map[localeIndex.value] ?? map.root
})

const localePrefix = computed(() => {
    const locale = localeIndex.value
    return locale && locale !== 'root' ? `/${locale}` : ''
})

const items = computed(() => indexData.value?.items ?? [])

const currentLink = computed(() => {
    const relativePath = page.value.relativePath.replace(/\\/g, '/')
    const match = relativePath.match(/(?:^|\/)Summary\/([^/]+)\.md$/)
    const name = match?.[1] ?? ''
    return name === 'index' ? '' : name
})

const summarySlug = (link: string) => {
    if (/^(?:[a-z]+:|\/\/)/i.test(link)) return ''
    const parts = link.split('/').filter(Boolean)
        .filter((part) => part !== 'Summary' && part !== 'zh-CN' && part !== 'zh-TW' && part !== 'en')
    return parts.at(-1) ?? ''
}

const isCurrent = (link: string | number) => summarySlug(String(link)) === currentLink.value

const indexHref = computed(() => withBase(`${localePrefix.value}/Summary`))

const href = (link: string | number) => {
    const value = String(link)
    if (/^(?:[a-z]+:|\/\/)/i.test(value)) return value
    return withBase(`${localePrefix.value}/Summary/${summarySlug(value)}`)
}
</script>

<template>
  <section v-if="items.length" class="summary-links">
    <h2 v-if="indexData?.listTitle && currentLink">
      <em>✦</em>
      <a v-if="currentLink" :href="indexHref">{{ indexData.listTitle }}</a>
      <template v-else>{{ indexData.listTitle }}</template>
    </h2>
    <div class="grid">
      <component
        :is="isCurrent(item.link) ? 'span' : 'a'"
        v-for="(item, index) in items"
        :key="item.link"
        class="link"
        :class="[`tone-${index % 4}`, { current: isCurrent(item.link) }]"
        :href="isCurrent(item.link) ? undefined : href(item.link)"
        :aria-current="isCurrent(item.link) ? 'page' : undefined"
      >
        <span class="year">{{ item.label }}</span>
        <span class="foot">
          <span class="count">{{ item.date }}</span>
          <span class="ver">{{ item.version }}</span>
        </span>
      </component>
    </div>
  </section>
</template>

<style scoped>
.summary-links,
.summary-links * { box-sizing: border-box; }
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
h2 a {
  color: inherit;
  text-decoration-line: underline;
  text-decoration-color: var(--blue);
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
}
h2 a:hover { color: var(--blue-ink); }
.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.link {
  position: relative;
  background: var(--stamp-bg, var(--card));
  border-radius: 22px;
  min-height: 148px;
  padding: 28px 22px;
  border: 1.5px dashed var(--stamp-line, var(--dash));
  box-shadow: 0 10px 0 var(--shadow);
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: inherit;
}
.tone-0 {
  --stamp-bg: #fdecef;
  --stamp-line: rgba(214, 92, 122, 0.42);
}
.tone-1 {
  --stamp-bg: #e8f3ff;
  --stamp-line: rgba(0, 120, 196, 0.36);
}
.tone-2 {
  --stamp-bg: #fff3df;
  --stamp-line: rgba(176, 116, 28, 0.38);
}
.tone-3 {
  --stamp-bg: #e8f6ee;
  --stamp-line: rgba(46, 122, 78, 0.34);
}
a.link:hover {
  border-color: var(--blue);
}
.link.current {
  border-style: solid;
  cursor: default;
}
.link .year {
  font-family: Bahnschrift, "Segoe UI", sans-serif;
  font-size: 40px;
  font-weight: 650;
  line-height: 1;
  letter-spacing: -1px;
  color: var(--ink);
}
.link .foot {
  position: absolute;
  left: 22px;
  right: 22px;
  bottom: 16px;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}
.link .count {
  color: var(--muted);
  font-size: 16px;
  font-weight: 700;
}
.link .ver {
  color: var(--blue);
  font-weight: 800;
  font-size: 18px;
  font-family: Bahnschrift, "Segoe UI", sans-serif;
}

@media (max-width: 640px) {
  h2 { margin-top: 32px; letter-spacing: 0.08em; font-size: 18px; }
  .grid { grid-template-columns: 1fr; }
  .link { min-height: 132px; }
  .link .year { font-size: 34px; }
}
</style>

<style>
html.dark .summary-links .tone-0 {
  --stamp-bg: #3a2a31;
  --stamp-line: rgba(255, 142, 171, 0.46);
}
html.dark .summary-links .tone-1 {
  --stamp-bg: #243246;
  --stamp-line: rgba(77, 178, 255, 0.46);
}
html.dark .summary-links .tone-2 {
  --stamp-bg: #3a3224;
  --stamp-line: rgba(232, 184, 108, 0.42);
}
html.dark .summary-links .tone-3 {
  --stamp-bg: #24362c;
  --stamp-line: rgba(140, 196, 154, 0.42);
}
</style>
