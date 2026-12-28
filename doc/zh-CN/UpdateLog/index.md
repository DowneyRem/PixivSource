---
layout: doc
title: 更新日志 - Pixiv 书源版本历史
description: PixivSource 书源更新记录：互动功能、搜索作者、重写排行榜、高并发优化、收藏追更评论等互动功能……历次版本的功能变更与问题修复说明。

#sidebar: false
#aside: false
#editLink: false
#lastUpdated: false
#prev: false
#next: false
#comment: false
#friendLink: false

head:
  - - meta
    - name: keywords
      content: PixivSource 更新日志, Pixiv 书源更新记录, PixivSource 版本历史, Linpx 书源更新记录, FurryNovel 书源更新记录, Pixiv 书源版本, PixivSource changelog
  - - meta
    - property: og:title
      content: 更新日志 - Pixiv 书源版本历史
  - - meta
    - property: og:description
      content: PixivSource 书源更新记录：互动功能、搜索作者、重写排行榜、高并发优化、收藏追更评论等互动功能……历次版本的功能变更与问题修复说明。

repos:
  - name: PixivSource
    icon: /img/BookSourcePixiv.png
    desc: 最好的 Pixiv 小说阅读器
    link: https://github.com/DowneyRem/PixivSource
    prerelease: false
    recommend: pixiv
    show_assets: 1

---

<script setup>
import { computed } from "vue";
import { useData } from "vitepress";

const { page } = useData();
const pagePath = computed(() => page.value.relativePath.replace(/\.md$/, ""));
</script>


<div align="center">
<img width="256" src="../pic/BookSourcePixiv.png" alt="Pixiv BookSource"/>

# 📜 更新日志 📜
#### 🅿️ 开源阅读 Pixiv 书源
</div>


> [!WARNING]
> ⚠️ **你正在 GitHub 上浏览此文档， Github 文档可能不完整
> [网页版](https://pixivsource.pages.dev/UpdateLog)
> 内容更全面，排版更精美**


### ⚡️ 快速跳转 {#QuickJump}
<!--@include: CommonJump.md-->

### ✅ 书源兼容性 {#Compatibility}
`.JSON` / `.JS` 书源同步更新，**请优先使用最新版软件**
- **JSON 书源**：阅读及其分支、[轻悦时光](https://www.qread.xyz)
- **JS 书源**：[阅读 T](https://github.com/skybbk1001/legadoT/releases)、[阅读 Beta](https://github.com/legadoteam/legado/releases)、[阅读 NG](https://github.com/joestar817/legado_NG/releases)


### ⏱️ 近期更新 {#Latest}
<DownloadCard/>


<!--@include: CommonData.md-->


## ⚡️ 快速跳转 {#QuickJump2}
<!--@include: CommonJump.md-->
