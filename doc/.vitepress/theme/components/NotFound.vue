<script setup lang="ts">
import { withBase, useRouter, useData, useRoute } from 'vitepress'
import { computed, onMounted, ref } from 'vue'
import { pageRoutesFile } from '../../routesPlugin'
import { useI18n } from '../utils/i18n'

const { t } = useI18n()
const router = useRouter();
const route = useRoute();
const { site } = useData();

const pageRoutes = ref<string[]>([])

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === 'string')

onMounted(async () => {
  try {
    const response = await fetch(withBase(`/${pageRoutesFile}`), { cache: 'no-store' })
    if (!response.ok) return
    const data: unknown = await response.json()
    if (isStringArray(data)) pageRoutes.value = data
  } catch {
    // 开发服务器没有 buildEnd 写出的路由表
  }
})

const localePrefixes = computed(() => {
  const prefixes = new Set<string>();
  for (const locale of Object.values(site.value.locales || {})) {
    const link = typeof locale.link === 'string' ? locale.link : '';
    const prefix = link.replace(/^\/+|\/+$/g, '');
    if (prefix) prefixes.add(prefix);
  }
  return [...prefixes].sort((a, b) => b.length - a.length);
});

const stripLocalePrefix = (path: string) => {
  for (const prefix of localePrefixes.value) {
    if (path === `/${prefix}` || path.startsWith(`/${prefix}/`)) {
      return path.slice(prefix.length + 1) || '/';
    }
  }
  return path;
};

const isMultiLangPath = computed(() =>
  localePrefixes.value.some(prefix =>
    route.path === `/${prefix}` || route.path.startsWith(`/${prefix}/`)
  )
);

const simplifiedPath = computed(() => {
  let path = stripLocalePrefix(route.path);
  if (!path || path === '/') return '/';
  if (!path.startsWith('/')) path = '/' + path;
  return path.replace(/\/+$/, '') || '/';
});

const normalizeRoutePath = (path: string) => {
  let raw = path.split(/[?#]/)[0] || '/';
  try {
    raw = decodeURI(raw);
  } catch {}
  const clean = raw
      .replace(/\/{2,}/g, '/')
      .replace(/(^|\/)index$/i, '$1')
      .replace(/\/+$/, '');
  return clean ? (clean.startsWith('/') ? clean : `/${clean}`) : '/';
};

const pageRouteSet = computed(() => new Set(
  pageRoutes.value.map(normalizeRoutePath).filter(path => path !== '/404')
));

const shouldShowWip = computed(() => {
  if (!isMultiLangPath.value) return false;
  return pageRouteSet.value.has(normalizeRoutePath(simplifiedPath.value));
});

const wip = computed(() => ({
  emoji: t('notFound.wip.emoji'),
  heading: t('notFound.wip.heading'),
  desc: {
    line1: t('notFound.wip.desc.line1'),
    line2: t('notFound.wip.desc.line2'),
    line3: t('notFound.wip.desc.line3'),
  },
  btnHome: t('notFound.wip.btnHome'),
}))

const goHome = () => {
  const path = shouldShowWip.value ? simplifiedPath.value || '/' : '/';
  router.go(withBase(path));
};

// 模板里的 window 会编成组件实例上的属性。history 留在脚本里，点的是浏览器全局。
const goBack = () => {
  globalThis.history.back();
};
</script>

<template>
  <div class="dragon-404" :class="{ 'is-wip': shouldShowWip }">
    <div class="panel">
      <div class="mark">
        <p class="code" aria-hidden="true">{{ shouldShowWip ? 'WIP' : t('notFound.title') }}</p>
        <div class="emoji" aria-hidden="true">{{ shouldShowWip ? wip.emoji : t('notFound.emoji') }}</div>
      </div>

      <h1 class="heading">
        {{ shouldShowWip ? wip.heading : t('notFound.heading') }}
      </h1>

      <p class="desc">
        {{ shouldShowWip ? wip.desc.line1 : t('notFound.desc.line1') }}<br>
        <span v-html="shouldShowWip ? wip.desc.line2 : t('notFound.desc.line2')"></span><br>
        {{ shouldShowWip ? wip.desc.line3 : t('notFound.desc.line3') }}
      </p>

      <div class="actions">
        <button type="button" class="btn btn-primary" @click="goHome">
          {{ shouldShowWip ? wip.btnHome : t('notFound.btnHome') }}
        </button>
        <button type="button" class="btn btn-secondary" @click="goBack">
          {{ t('notFound.btnBack') }}
        </button>
      </div>

      <p v-if="!shouldShowWip" class="tip">
        {{ t('notFound.tip') }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.dragon-404 {
  --nf-accent: var(--vp-c-brand-1);
  --nf-fill: var(--vp-button-brand-bg);
  --nf-fill-hover: var(--vp-button-brand-hover-bg);
  --nf-on-fill: var(--vp-button-brand-text);
  --nf-soft: color-mix(in srgb, var(--vp-c-brand-1) 14%, transparent);

  width: 100%;
  min-height: calc(100vh - var(--vp-nav-height));
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-base);
}

.dragon-404.is-wip {
  --nf-accent: var(--vp-c-green-1);
  --nf-fill: var(--vp-c-green-1);
  --nf-fill-hover: var(--vp-c-green-2);
  --nf-soft: var(--vp-c-green-soft);
}

.dark .dragon-404.is-wip {
  --nf-fill: var(--vp-c-green-3);
  --nf-fill-hover: var(--vp-c-green-2);
}

.panel {
  text-align: center;
  padding: 40px 20px;
}

.mark {
  position: relative;
  display: inline-block;
  margin-bottom: 20px;
}

.code {
  margin: 0;
  font-size: clamp(4.5rem, 18vw, 7.5rem);
  font-weight: 700;
  line-height: 1;
  color: var(--nf-accent);
  opacity: 0.25;
}

.dragon-404.is-wip .mark {
  font-size: clamp(5rem, 20vw, 8.5rem);
}

.dragon-404.is-wip .code {
  font-family: "Arial Black", "Segoe UI Black", "Helvetica Neue", sans-serif;
  font-size: 1em;
}

.emoji {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: clamp(2.25rem, 8vw, 3.75rem);
  line-height: 1;
}

.dragon-404.is-wip .emoji {
  top: auto;
  bottom: 0;
  width: 1.35em;
  height: auto;
  font-size: 0.78em;
  text-align: center;
  transform: translateX(-50%);
}

.heading {
  margin: 0 0 2.5rem;
  color: var(--nf-accent);
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.4;
}

.desc {
  max-width: 32rem;
  margin: 0 auto 1.875rem;
  font-size: 1.1em;
  line-height: 1.8;
  color: var(--vp-c-text-1);
}

.desc :deep(strong) {
  color: var(--vp-c-text-1);
  font-weight: 600;
}

.actions {
  display: flex;
  gap: 15px;
  justify-content: center;
  flex-wrap: wrap;
}

.btn {
  border-radius: 50px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.3s, color 0.3s, box-shadow 0.3s, transform 0.3s, border-color 0.3s;
}

.btn:focus-visible {
  outline: 2px solid var(--nf-accent);
  outline-offset: 3px;
}

.btn-primary {
  padding: 12px 25px;
  border: none;
  background: var(--nf-fill);
  color: var(--nf-on-fill);
  box-shadow: 0 4px 15px color-mix(in srgb, var(--nf-fill) 35%, transparent);
}

.btn-primary:hover {
  transform: scale(1.05);
  background: var(--nf-fill-hover);
  box-shadow: 0 6px 20px color-mix(in srgb, var(--nf-fill) 50%, transparent);
}

.btn-secondary {
  padding: 10px 23px;
  border: 2px solid var(--nf-accent);
  background: transparent;
  color: var(--nf-accent);
}

.btn-secondary:hover {
  background: var(--nf-soft);
}

.tip {
  margin: 3.125rem 0 0;
  font-size: 0.9em;
  font-style: italic;
  color: var(--vp-c-text-2);
}

@media (prefers-reduced-motion: reduce) {
  .btn-primary:hover {
    transform: none;
  }
}
</style>
