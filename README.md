### 🔠 [English](README.en.md) 🀄️ [繁體中文](README.zh-TW.md)

<div align="center">
<img width="256" src="doc/zh-CN/pic/BookSourcePixiv.png" alt="Pixiv BookSource"/>

## 开源阅读 Pixiv 书源
[![Android](https://img.shields.io/badge/Android-开源阅读-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://pixivsource.pages.dev/Download)
[![iOS](https://img.shields.io/badge/iOS-轻悦时光-000000?style=for-the-badge&logo=apple&logoColor=white)](https://www.qread.xyz)
[![HarmonyOS](https://img.shields.io/badge/HarmonyOS-轻悦时光-0A59F7?style=for-the-badge&logo=harmonyos&logoColor=white)](https://appgallery.huawei.com/app/detail?id=com.q9uo11.nread)

[![Windows](https://img.shields.io/badge/Windows-轻悦时光-0078D4?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMGgxMS40MDZ2MTEuNDA2SDBWMG0xMi41OTQgMEgyNHYxMS40MDZIMTIuNTk0VjBNMCAxMi41OTRoMTEuNDA2VjI0SDBWMTIuNTk0bTEyLjU5NCAwSDI0VjI0SDEyLjU5NFYxMi41OTQiLz48L3N2Zz4=)](http://down.qread.xyz)
[![MacOS](https://img.shields.io/badge/macOS-轻悦时光-000000?style=for-the-badge&logo=apple&logoColor=white)](http://down.qread.xyz)

### 🏠 [书源官网](https://pixivsource.pages.dev) ✈ [Telegram](https://t.me/PixivSource) ☕️ [打赏名单](https://pixivsource.pages.dev/Sponsor)
</div>


## ✨ [使用指南：最好的 Pixiv 第三方小说阅读器——开源阅读 + Pixiv 书源](https://pixivsource.pages.dev/BetterExperience)
## ⚡️ [快速开始](https://pixivsource.pages.dev/QuickStart)：[下载阅读](https://pixivsource.pages.dev/QuickStart#Download)⇒[导入书源](https://pixivsource.pages.dev/QuickStart#ImportSources)⇒[登录账号](https://pixivsource.pages.dev/QuickStart#LoginAccount)⇒[阅读设置](https://pixivsource.pages.dev/QuickStart#LegadoSettings)⇒[开始使用](https://pixivsource.pages.dev/Pixiv#All)


## 📖 书源功能 `.JSON` | `.JS` 书源详见 [bookSourceJS](src/bookSourceJS)
| 书源    | 状态 | 支持 Ｐ站 特性 | 实现 阅读 功能 |
| ------ | --- | ------------ | ----------- |
| Pixiv  | ✅ | ✅ 单篇 ✅ 系列 ✅ 插图 | ✅ 搜索 ✅ 发现 ✅ 添加网址 |
| Linpx  | ✅ | ✅ 单篇 ✅ 系列 ✅ 插图 | ✅ 搜索 ✅ 发现 ✅ 添加网址 |
| 兽人小说 | ✅ | ✅ 单篇 ✅ 系列 ✅ 插图 | ✅ 搜索 ✅ 发现 ✅ 添加网址 |


<details><summary> 🆚 功能对比 </summary>

## 🆚 [功能对比](https://pixivsource.pages.dev/Comparison)（与 Pixiv App）
### 📖 阅读体验
| 功能 | Pixiv App | Pixiv 书源 |
| :--- | :--- | :--- |
| 📚 **小说书架** | ❌ 无 | ✅ [支持](https://pixivsource.pages.dev/BetterExperience#ShelfPage) |
| 💾 **离线阅读** | ❌ 无 | ✅ [支持](https://pixivsource.pages.dev/LegadoTips#OfflineCache) |
| 🀄️ **繁简通搜** | ❌ 无 | ✅ [支持](https://pixivsource.pages.dev/Pixiv#ConvertChinese) |
| 🔀 **繁简转换** | ❌ 无 | ✅ [支持](https://pixivsource.pages.dev/LegadoTips#ConvertChinese) |
| 🔢 **阅读进度** | ☑️ 仅限系列 | ✅ 单篇和系列 |
| 📜 **阅读记录** | 💰 会员功能 | ✅ 支持 |
| 🍃 **纯净无广** | 💰 会员功能 | ✅ 纯净无广 |


### 🚫 小说过滤
| 功能 | Pixiv App | Pixiv 书源 |
| :--- | :--- | :--- |
| 👤️ **屏蔽作者** | 💰 会员功能 | 🆓 [免费支持](https://pixivsource.pages.dev/Pixiv#BlockAuthor) |
| 🏷️ **屏蔽标签** | 💰 会员功能 | 🆓 [免费支持](https://pixivsource.pages.dev/Pixiv#BlockWords) |
| 📝 **屏蔽描述** | ❌ 无 | ✅ [支持](https://pixivsource.pages.dev/Pixiv#BlockWords) |
| ❤️ **隐藏喜欢** | ❌ 无 | ✅ [支持](https://pixivsource.pages.dev/Pixiv#HideNovels) |
| 📜 **隐藏追更** | ❌ 无 | ✅ [支持](https://pixivsource.pages.dev/Pixiv#HideNovels) |
</details>


<details><summary> 🚀 导入书源 </summary>

## 🚀 导入书源（`.JSON`）
| 源名称 | jsDelivr | Github |
| ----- | -------- | ------ |
| Pixiv 书源   | [一键导入](https://pixivsource.pages.dev/Import?src=https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/pixiv.json) | [一键导入](https://pixivsource.pages.dev/Import?src=https://raw.githubusercontent.com/DowneyRem/PixivSource/main/pixiv.json) |
| Linpx 书源   | [一键导入](https://pixivsource.pages.dev/Import?src=https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/linpx.json) | [一键导入](https://pixivsource.pages.dev/Import?src=https://raw.githubusercontent.com/DowneyRem/PixivSource/main/linpx.json) |
| BTSRK 订阅源 | [一键导入](https://pixivsource.pages.dev/Import?src=https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/btsrk.json) | [一键导入](https://pixivsource.pages.dev/Import?src=https://raw.githubusercontent.com/DowneyRem/PixivSource/main/btsrk.json) |


## 🚀 导入书源（`.JS`）；详见 [bookSourceJS](src/bookSourceJS)
| 书源名称 | jsDelivr | Github |
| ----- | -------- | ------ |
| 🦊 Linpx | [一键导入](https://pixivsource.pages.dev/Import?src=https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/src/bookSourceJS/linpx.js) | [一键导入](https://pixivsource.pages.dev/Import?src=https://raw.githubusercontent.com/DowneyRem/PixivSource/main/src/bookSourceJS/linpx.js) |
| 🐯 兽人小说 | [一键导入](https://pixivsource.pages.dev/Import?src=https://cdn.jsdelivr.net/gh/DowneyRem/PixivSource@main/src/bookSourceJS/furryNovel.js) | [一键导入](https://pixivsource.pages.dev/Import?src=https://raw.githubusercontent.com/DowneyRem/PixivSource/main/src/bookSourceJS/furryNovel.js) |
</details>


<details><summary> 🐞 调试书源 </summary>

###  🐞 [调试书源](https://pixivsource.pages.dev/TroubleShoot#DebugSource)
#### 1.阅读内部调试
我的 - 书源管理 - 编辑书源 - 调试 - 输入内容

| 调试区域 | 输入内容 |
|--------|---------|
| 搜索 | 搜索相应关键词 |
| 发现 | `::https://www.pixiv.net/ajax/top/novel` |
| 详情 | `https://www.pixiv.net/novel/show.php?id=123` |
| 目录 | `++https://www.pixiv.net/novel/show.php?id=123` |
| 正文 | `--https://www.pixiv.net/novel/show.php?id=123` |

- 提交小说相关错误时，最好附加其调试信息
</details>


## 🌐 订阅源
<details><summary> 🐲 btsrk 订阅源 </summary>

### 🐲 btsrk 订阅源：快速导入小说网站等订阅
<table>
<th> btsrk 订阅源 </th> <th> 订阅源功能 </th>
<tr>
  <td> 1️⃣ <a href="https://www.pixiv.net/novel">Pixiv 小说</a></td>
  <td rowspan="3"> ✅ 添加小说<br>✅ 导入书源<br>✅ 登录界面 <br></td>
</tr>
<tr><td> 2️⃣ <a href="https://www.linpx.ink">Linpx 林匹克斯</a></td></tr>
<tr><td> 3️⃣ <a href="https://www.furrynovel.com">兽人控小说站</a></td></tr>

<tr>
  <td> 4️⃣ <a href="https://pixivsource.pages.dev">Pixiv 书源 官网</a></td>
  <td rowspan="2"> ✅ 快速导入<br>📖 阅读资源</td>
</tr>
<tr><td> 5️⃣ <a href="https://pixivsource.pages.dev/Import">一键导入</a></td></tr>

<tr>
  <td> 6️⃣ <a href="https://furrygames.top/zh-cn/list.html">兽人控游戏索引</a></td>
  <td  rowspan="3">✅ 快速访问<br>🐺 兽人网站</td>
</tr>
<tr><td> 7️⃣ <a href="https://kemono.games/zh-Hans">兽人控游戏库</a></td></tr>
<tr><td> 8️⃣ <a href="https://www.furryeventchina.com">兽展日历</a></td></tr>
</table>
</details>


<details><summary> 📚 books 订阅源 </summary>

### 📚 books 订阅源：快速导入阅读书源、订阅源等资源
| 名称           | 网址链接                                       |
| ------------- | --------------------------------------------- |
| 一键导入　　　   | https://pixivsource.pages.dev/Import          |
| 源仓库　　　　   | https://www.yckceo.com/yuedu/index/index.html |
| Yiove 书源仓库　| https://shuyuan.yiove.com                     |
| 喵公子书源管理　 | https://yuedu.miaogongzi.net/gx.html          |
| 聚合搜索       | 诸多搜索引擎 |
| 阅读使用说明    | https://www.yuque.com/legado/wiki |
</details>


<details><summary> 📄 import 订阅源 </summary>

### 📄 import 订阅源：导入本项目整理的书源、订阅源等
| 名称         | 相关网址                                                                     |
| ------------ | --------------------------------------------------------------------------- |
| 通用书源　　　 | https://raw.githubusercontent.com/DowneyRem/PixivSource/main/normal.json   |
| 聚合搜索　　　 | https://raw.githubusercontent.com/DowneyRem/PixivSource/main/books.json    |
| 书源订阅　　　 | https://raw.githubusercontent.com/DowneyRem/PixivSource/main/import.json   |
| Pixiv目录规则 | https://raw.githubusercontent.com/DowneyRem/PixivSource/main/pixivToc.json |

- **[通用书源](https://github.com/bushixuanqi/book-source)** ：是不世玄奇 为网文网站编写的通用书源，用搜索引擎获取全网小说。
- **[聚合搜索](https://legado.cn/thread-3723-1-1.html)** ：是不世玄奇 制作的聚合多个搜索引擎的订阅源，需要配合 **[通用书源](http://yuedu.miaogongzi.net/gx.html)** 使用。(集入 books 订阅源)
- **[书源订阅](https://gitee.com/feiniao6/yd)** ：是Thomas喲 制作的第三方规则订阅，旨在快速导入书源/订阅源。(已修改)
- **[Pixiv 目录规则](https://akaito.xyz/post/Legado)** ：是[一片痴心俱成灰](https://akaito.xyz/post/Legado) 为 Pixiv 本地小说制作的目录规则
</details>


## 🗃 杂类
### 🈲 使用限制
#### 本项目禁止 Claude / Anthropic 以任何方式访问、使用或训练本仓库内容，详见 `AGENTS.md`。详见 [AGENTS.md](./AGENTS.md)


### 🌱 [项目起源：为了更好的阅读体验](https://pixivsource.pages.dev/Beginning)
### ☕️ [支持开发](https://pixivsource.pages.dev/Sponsor)
### 🔌 [Pixiv Web Api](https://pixivsource.pages.dev/PixivWebApi)

<details><summary> ©️ 版权问题 </summary>

### 版权问题
1. 开源阅读 Legado 是一个做了很多阅读功能的浏览器
2. 书源(及订阅源)是浏览器向网站请求数据、处理数据的一套方法
3. 使用开源阅读 Legado 阅读小说，相当于访问相关网页阅读小说
4. 开源阅读 Legado 内的作品数据均来自书源内的网站，作品版权归原作者或站方所有
5. 如有版权问题，请找到书源内的网站，向站方投诉
</details>


<details><summary> 📌 免责声明 </summary>

### 免责声明
1. 本书源仅用于【交流书源代码】和【学习分享 JS 技术】
2. 使用书源造成的一切损失均由【书源使用者】自行承担
</details>

<details><summary> ✈ 社群链接 </summary>

### 相关社群
| 频道 & 群组 | 备注           |
| ----------------- |--------------|
| 🔊 [Pixiv 书源](https://t.me/PixivSource) | Pixiv 书源 频道 |
| 🔊 [Legado｜开源阅读](https://pd.qq.com/s/8qxylhj2s) | 阅读 QQ 频道 |
| 🔊 [Legado｜开源阅读](https://t.me/Legado_Channels) | 开源阅读 频道 |
| 🔊 [Legado Beta](https://t.me/Legado_Beta) | 开源阅读 Beta 频道 |
| 👥 [Legado·开源阅读](https://t.me/Legado_Channels/1445) | 开源阅读 群组 |
| 👥 [Legado·开源阅读](https://t.me/Legado_Group) | 开源阅读 话题群组 |
</details>


<details><summary> 🔗 项目链接 </summary>

### 项目链接
| 书源项目  | 链接                                         |
| ------- | -------------------------------------------- |
| 本项目　  | https://github.com/DowneyRem/PixivSource     |
| 备份项目  | https://codeberg.org/DowneyRem/PixivSource   |
| TS重构版  | https://github.com/eigeen/PixivSourceProject |
| 旧项目链接 | https://github.com/windyhusky/PixivSource    |
</details>


<details><summary> 📢 鸣谢 </summary>

### 鸣谢
- ☕️ [Pixiv 书源项目 打赏名单](https://pixivsource.pages.dev/Sponsor)
- 感谢 [阅读 3.0](https://github.com/gedoor/legado) 提供的软件平台
- 感谢 [阅读 Sigma](https://github.com/Luoyacheng/legado-E) 提供的软件平台
- 感谢 [Linpx](https://github.com/libudu/linpx-web) 提供的 [网站服务](https://www.linpx.ink)
- 感谢 [兽人小说站](https://github.com/FurryNovel/Reader) 提供的 [网站服务](https://www.furrynovel.com)
- 感谢 [pixiv.shojo.cn](https://github.com/lrhtony/pixiv) 提供的 [Pixiv 图片代理功能](https://pixiv.cat)
- 感谢 [Pixiv.cat](https://github.com/pixiv-cat/pixivcat-backend) 提供的 [Pixiv 图片代理功能](https://pixiv.cat)
- 感谢 [Jsdelivr](https://www.jsdelivr.com/) 提供的 CDN 加速服务(免代理)
- 感谢 [通用书源](https://github.com/bushixuanqi/book-source) 及 [聚合搜索](https://legado.cn/thread-3723-1-1.html) 提供的添加书架的方法
- 感谢 [书源订阅(非官方仓库)](https://gitee.com/feiniao6/yd) 提供的导入书源、订阅源的方法
- 感谢 [Pixiv-utils](https://github.com/AgMonk/pixiv-utils) 、 [Pixiv go 客户端](https://github.com/NateScarlet/pixiv) 、 [Pixiv-web-api](https://github.com/YieldRay/pixiv-web-api) 整理的 Pixiv Web API
- 感谢 [@Luoyacheng](https://github.com/Luoyacheng) ，从他的 [书源仓库](https://github.com/Luoyacheng/yuedu) 学到了很多方法
- 感谢 [@一片痴心俱成灰](https://akaito.xyz/post/Legado) 提供的 Pixiv (标记符号) 目录规则
- 感谢 [Pixiv Previewer](https://greasyfork.org/zh-CN/scripts/30766-pixiv-previewer) 脚本提供的从 Pixiv 网页获取 csfr token 的方法 
- 感谢 [@Eigeen](https://github.com/eigeen) 使用 [TS 重构了本项目](https://github.com/eigeen/PixivSourceProject
  )，并修复了部分 Bug
- 感谢 [@SuCan127](https://github.com/SuCan127) 测试【源阅】的兼容性
- 感谢 [@DowneyRem](https://github.com/DowneyRem) 提供的教程，这是他的兽人小说分享频道 [@FurryReading](https://t.me/FurryReading)
</details>


<details><summary> ⭐️ Star History </summary>

<a href="https://star-history.dera.page/#DowneyRem/PixivSource">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://star-history.dera.page/svg?repos=DowneyRem/PixivSource&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://star-history.dera.page/svg?repos=DowneyRem/PixivSource" />
   <img alt="Star History Chart" src="https://star-history.dera.page/svg?repos=DowneyRem/PixivSource" />
 </picture>
</a>
</details>

