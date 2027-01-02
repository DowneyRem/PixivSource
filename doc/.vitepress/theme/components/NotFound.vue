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
  <div class="dragon-404-container">
    <div style="text-align: center; padding: 40px 20px; font-family: sans-serif;">

      <div style="position: relative; display: inline-block; margin-bottom: 20px;">
        <h1
            :style="{
            fontSize: '120px',
            margin: '0',
            color: shouldShowWip ? '#4a9a6e' : '#5d9b9d',
            opacity: 0.25,
            lineHeight: 1
          }"
        >
          {{ shouldShowWip ? 'WIP' : t('notFound.title') }}
        </h1>
        <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 60px;">
          {{ shouldShowWip ? wip.emoji : t('notFound.emoji') }}
        </div>
      </div>

      <h2 :style="{ color: shouldShowWip ? '#4a9a6e' : '#5d9b9d', marginTop: '0' }">
        {{ shouldShowWip ? wip.heading : t('notFound.heading') }}
      </h2>
      <br><br>

      <p style="font-size: 1.1em; line-height: 1.8; max-width: 500px; margin: 0 auto 30px; opacity: 0.8; color: var(--vp-c-text-1);">
        {{ shouldShowWip ? wip.desc.line1 : t('notFound.desc.line1') }}<br>
        <span v-html="shouldShowWip ? wip.desc.line2 : t('notFound.desc.line2')"></span><br>
        {{ shouldShowWip ? wip.desc.line3 : t('notFound.desc.line3') }}
      </p>

      <div style="display: flex; gap: 15px; justify-content: center; flex-wrap: wrap;">
        <button
            type="button"
            @click="goHome"
            class="btn-primary"
            :style="{ background: shouldShowWip ? '#4a9a6e' : '#5d9b9d' }"
        >
          {{ shouldShowWip ? wip.btnHome : t('notFound.btnHome') }}
        </button>
        <button type="button" @click="goBack" class="btn-secondary">
          {{ t('notFound.btnBack') }}
        </button>
      </div>

      <p v-if="!shouldShowWip" style="margin-top: 50px; font-size: 0.9em; opacity: 0.5; font-style: italic; color: var(--vp-c-text-2);">
        {{ t('notFound.tip') }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.dragon-404-container {
  width: 100%;
  min-height: calc(100vh - var(--vp-nav-height));
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--vp-c-bg);
}
.btn-primary {
  background: #5d9b9d;
  color: white;
  padding: 12px 25px;
  border: none;
  border-radius: 50px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 15px rgba(93, 155, 157, 0.3);
}
.btn-primary:hover {
  transform: scale(1.05);
  box-shadow: 0 6px 20px rgba(93, 155, 157, 0.5);
  background: #4a8284;
}
.btn-secondary {
  border: 2px solid #5d9b9d;
  background: transparent;
  color: #5d9b9d;
  padding: 10px 23px;
  border-radius: 50px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
}
.btn-secondary:hover {
  background: rgba(93, 155, 157, 0.1);
}
</style>