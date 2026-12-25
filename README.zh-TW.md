### 🔠 [English](README.en.md) 🀄️ [简体中文](README.md)

<div align="center">
<img width="256" src="doc/zh-TW/pic/BookSourcePixiv.png" alt="Pixiv BookSource"/>

## 開源閱讀 Pixiv 書源
[![Android](https://img.shields.io/badge/Android-開源閱讀-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://pixivsource.pages.dev/Download)
[![iOS](https://img.shields.io/badge/iOS-輕閲時光-000000?style=for-the-badge&logo=apple&logoColor=white)](https://www.qread.xyz)
[![Windows](https://img.shields.io/badge/Windows-輕閲時光-0078D4?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMGgxMS40MDZ2MTEuNDA2SDBWMG0xMi41OTQgMEgyNHYxMS40MDZIMTIuNTk0VjBNMCAxMi41OTRoMTEuNDA2VjI0SDBWMTIuNTk0bTEyLjU5NCAwSDI0VjI0SDEyLjU5NFYxMi41OTQiLz48L3N2Zz4=)](http://down.qread.xyz)
[![MacOS](https://img.shields.io/badge/macOS-輕閲時光-000000?style=for-the-badge&logo=apple&logoColor=white)](http://down.qread.xyz)

### 🏠 [書源官網](https://pixivsource.pages.dev) ✈️ [Telegram](https://t.me/PixivSource) ☕️ [打賞名單](https://pixivsource.pages.dev/zh-TW/Sponsor)
</div>


## ✨ [使用指南：最好的 Pixiv 第三方小說閱讀器——開源閱讀 + Pixiv 書源](https://pixivsource.pages.dev/zh-TW/BetterExperience)
## ⚡️ [快速開始](https://pixivsource.pages.dev/zh-TW/QuickStart)：[下載閱讀](https://pixivsource.pages.dev/zh-TW/QuickStart#Download)⇒[匯入書源](https://pixivsource.pages.dev/zh-TW/QuickStart#ImportSources)⇒[登入賬號](https://pixivsource.pages.dev/zh-TW/QuickStart#LoginAccount)⇒[閱讀設定](https://pixivsource.pages.dev/zh-TW/QuickStart#LegadoSettings)⇒[開始使用](https://pixivsource.pages.dev/zh-TW/Pixiv#All)


## 📖 書源功能 
| 書源    | 狀態 | 支援 Ｐ站 特性 | 實現 閱讀 功能 |
| ------ | --- | ------------ | ----------- |
| Pixiv  | ✅ | ✅ 單篇 ✅ 系列 ✅ 插圖 | ✅ 搜尋 ✅ 發現 ✅ 新增網址 |
| Linpx  | ✅ | ✅ 單篇 ✅ 系列 ✅ 插圖 | ✅ 搜尋 ✅ 發現 ✅ 新增網址 |
| 獸人小說 | ✅ | ✅ 單篇 ✅ 系列 ✅ 插圖 | ✅ 搜尋 ✅ 發現 ✅ 新增網址 |


<details><summary> 🆚 功能對比 </summary>

## 🆚 [功能對比](https://pixivsource.pages.dev/zh-TW/Comparison)（與 Pixiv App）
### 📖 閱讀體驗
| 功能 | Pixiv App | Pixiv 書源 |
| :--- | :--- | :--- |
| 📚 **小說書架** | ❌ 無 | ✅ 支援 |
| 💾 **離線閱讀** | ❌ 無 | ✅ 支援 |
| ⏹️ **首行縮排** | ❌ 無 | ✅ 支援 |
| 🀄️ **繁簡通搜** | ❌ 無 | ✅ 支援 |
| 🔀 **繁簡轉換** | ❌ 無 | ✅ 支援（軟體功能） |
| 🔢 **閱讀進度** | ☑️ 僅限系列 | ✅ 單篇和系列 |
| 📜 **閱讀記錄** | 💰 會員功能 | ✅ 支援（軟體功能） |
| 🍃 **純淨無廣** | 💰 會員功能 | ✅ 純淨無廣 |


### 🚫 小說過濾
| 功能 | Pixiv App | Pixiv 書源 |
|------|-----------|-----------|
| 🙅‍♂️ **遮蔽作者** | 💰 會員功能 | 🆓 免費支援 |
| 🏷️ **遮蔽標籤** | 💰 會員功能 | 🆓 免費支援 |
| 📝 **遮蔽描述** | ❌ 無 | ✅ 支援 |
| ❤️ **隱藏喜歡** | ❌ 無 | ✅ 支援 |
| 📜 **隱藏追更** | ❌ 無 | ✅ 支援 |
</details>


<details><summary> 🐞 除錯書源 </summary>

###  🐞 除錯書源
#### 1.閱讀內部除錯
我的 - 書源管理 - 編輯書源 - 除錯 - 輸入內容

| 除錯區域 | 輸入內容 |
|--------|---------|
| 搜尋 | 搜尋相應關鍵詞 |
| 發現 | `::https://www.pixiv.net/ajax/top/novel` |
| 詳情 | `https://www.pixiv.net/novel/show.php?id=123` |
| 目錄 | `++https://www.pixiv.net/novel/show.php?id=123` |
| 正文 | `--https://www.pixiv.net/novel/show.php?id=123` |

- 提交 小說相關錯誤時，最好附加其除錯資訊
</details>


## 🌐 訂閱源
<details><summary> 🐲 btsrk 訂閱源 </summary>

### 🐲 btsrk 訂閱源：快速匯入小說網站等訂閱
<table>
<th> btsrk 訂閱源 </th> <th> 訂閱源功能 </th>
<tr>
  <td><a href="https://www.pixiv.net/novel"> 1️⃣ Pixiv 小說</a></td>
  <td rowspan="3"> ✅ 新增小說<br>✅ 匯入書源<br>✅ 登入介面 <br></td>
</tr>
<tr><td><a href="https://www.linpx.ink"> 2️⃣ Linpx 林匹克斯</a></td></tr>
<tr><td><a href="https://www.furrynovel.com"> 3️⃣ 獸人控小說站</a></td></tr>

<tr>
  <td><a href="https://pixivsource.pages.dev"> 4️⃣ Pixiv 書源 官網</a></td>
  <td rowspan="2"> ✅ 快速匯入<br>📖 閱讀資源</td>
</tr>
<tr><td><a href="https://pixivsource.pages.dev/Import"> 5️⃣ 一鍵匯入</a></td></tr>

<tr>
  <td><a href="https://furrygames.top/zh-cn/list.html"> 6️⃣ 獸人控遊戲索引</a></td>
  <td  rowspan="4">✅ 快速訪問<br>🐺 獸人網站</td>
</tr>
<tr><td><a href="https://kemono.games/zh-Hans"> 7️⃣ 獸人控遊戲庫</a></td></tr>
<tr><td><a href="https://www.furryeventchina.com"> 8️⃣ 獸展日曆</a></td></tr>
<tr><td><a href="https://www.furryfusion.net"> 9️⃣ 獸聚彙總</a></td></tr>
</table>
</details>


<details><summary> 📚 books 訂閱源 </summary>

### 📚 books 訂閱源：快速匯入閱讀書源、訂閱源等資源
| 名稱           | 網址連結                                       |
| ------------- | --------------------------------------------- |
| 一鍵匯入　　　   | https://pixivsource.pages.dev/Import          |
| 源倉庫　　　　   | https://www.yckceo.com/yuedu/index/index.html |
| Yiove 書源倉庫　| https://shuyuan.yiove.com                     |
| 喵公子書源管理　 | https://yuedu.miaogongzi.net/gx.html          |
| 聚合搜尋       | 諸多搜尋引擎 |
| 閱讀使用說明    | https://www.yuque.com/legado/wiki |
</details>


<details><summary> 📄 import 訂閱源 </summary>

### 📄 import 訂閱源 （非本專案的其他資源）
- import 訂閱源：匯入本專案整理的書源、訂閱源等

| 名稱         | 相關網址                                                                     |
| ----------- | --------------------------------------------------------------------------- |
| 通用書源　　　 | https://raw.githubusercontent.com/DowneyRem/PixivSource/main/normal.json   |
| 聚合搜尋　　　 | https://raw.githubusercontent.com/DowneyRem/PixivSource/main/books.json    |
| 書源訂閱　　　 | https://raw.githubusercontent.com/DowneyRem/PixivSource/main/import.json   |
| Pixiv目錄規則 | https://raw.githubusercontent.com/DowneyRem/PixivSource/main/pixivToc.json |

- **[通用書源](https://github.com/bushixuanqi/book-source)** ：是不世玄奇 為網文網站編寫的通用書源，用搜索引擎獲取全網小說。
- **[聚合搜尋](https://legado.cn/thread-3723-1-1.html)** ：是不世玄奇 製作的聚合多個搜尋引擎的訂閱源，需要配合 **[通用書源](http://yuedu.miaogongzi.net/gx.html)** 使用。(集入 books 訂閱源)
- **[書源訂閱](https://gitee.com/feiniao6/yd)** ：是Thomas喲 製作的第三方規則訂閱，旨在快速匯入書源/訂閱源。(已修改)
- **[Pixiv 目錄規則](https://akaito.xyz/post/Legado)** ：是[一片痴心俱成灰](https://akaito.xyz/post/Legado) 為 Pixiv 本地小說製作的目錄規則
</details>


## 🗃 雜類
### 🈲 使用限制
#### 本項目禁止 Claude / Anthropic 以任何方式存取、使用或訓練本倉庫內容，詳見 `AGENTS.md`。詳見 [AGENTS.md](./AGENTS.md)


### 🌱 [專案起源：為了更好的閱讀體驗](https://pixivsource.pages.dev/zh-TW/Beginning)
### ☕️ [支援開發](https://pixivsource.pages.dev/zh-TW/Sponsor)

<details><summary> ©️ 版權問題 </summary>

### 版權問題
1. 開源閱讀 Legado 是一個做了很多閱讀功能的瀏覽器
2. 書源(及訂閱源)是瀏覽器向網站請求資料、處理資料的一套方法
3. 使用開源閱讀 Legado 閱讀小說，相當於訪問相關網頁閱讀小說
4. 開源閱讀 Legado 內的作品資料均來自書源內的網站，作品版權歸原作者或站方所有
5. 如有版權問題，請找到書源內的網站，向站方投訴
</details>


<details><summary> 📌 免責宣告 </summary>

### 免責宣告
1. 本書源僅用於【交流書原始碼】和【學習分享 JS 技術】
2. 使用書源造成的一切損失均由【書源使用者】自行承擔
</details>

<details><summary> ✈️ 社群連結 </summary>

### 相關社群
| 頻道 & 群組 | 備註           |
| ----------------- |--------------|
| 🔊 [Pixiv 書源](https://t.me/PixivSource) | Pixiv 書源 頻道 |
| 🔊 [Legado｜開源閱讀](https://pd.qq.com/s/8qxylhj2s) | 閱讀 QQ 頻道 |
| 🔊 [Legado｜開源閱讀](https://t.me/Legado_Channels) | 開源閱讀 頻道 |
| 🔊 [Legado Beta](https://t.me/Legado_Beta) | 開源閱讀 Beta 頻道 |
| 👥 [Legado·開源閱讀](https://t.me/Legado_Channels/1445) | 開源閱讀 群組 |
| 👥 [Legado·開源閱讀](https://t.me/Legado_Group) | 開源閱讀 話題群組 |
</details>


<details><summary> 🔗 專案連結 </summary>

### 專案連結
| 書源專案  | 連結                                         |
| ------- | -------------------------------------------- |
| 本專案　  | https://github.com/DowneyRem/PixivSource     |
| 備份專案  | https://codeberg.org/DowneyRem/PixivSource   |
| TS重構版  | https://github.com/eigeen/PixivSourceProject |
| 舊專案連結 | https://github.com/windyhusky/PixivSource    |
</details>


<details><summary> 📢 鳴謝 </summary>

### 鳴謝
- ☕️ [Pixiv 書源專案 打賞名單](https://pixivsource.pages.dev/zh-TW/Sponsor)
- 感謝 [閱讀 3.0](https://github.com/gedoor/legado) 提供的軟體平臺
- 感謝 [閱讀 Sigma](https://github.com/Luoyacheng/legado-E) 提供的軟體平臺
- 感謝 [Linpx](https://github.com/libudu/linpx-web) 提供的 [網站服務](https://www.linpx.ink)
- 感謝 [獸人小說站](https://github.com/FurryNovel/Reader) 提供的 [網站服務](https://www.furrynovel.com)
- 感謝 [pixiv.shojo.cn](https://github.com/lrhtony/pixiv) 提供的 [Pixiv 圖片代理功能](https://pixiv.cat)
- 感謝 [Pixiv.cat](https://github.com/pixiv-cat/pixivcat-backend) 提供的 [Pixiv 圖片代理功能](https://pixiv.cat)
- 感謝 [Jsdelivr](https://www.jsdelivr.com/) 提供的 CDN 加速服務(免代理)
- 感謝 [通用書源](https://github.com/bushixuanqi/book-source) 及 [聚合搜尋](https://legado.cn/thread-3723-1-1.html) 提供的新增書架的方法
- 感謝 [書源訂閱(非官方倉庫)](https://gitee.com/feiniao6/yd) 提供的匯入書源、訂閱源的方法
- 感謝 [Pixiv-utils](https://github.com/AgMonk/pixiv-utils) 、 [Pixiv go 客戶端](https://github.com/NateScarlet/pixiv) 、 [Pixiv-web-api](https://github.com/YieldRay/pixiv-web-api) 整理的 Pixiv Web API
- 感謝 [@Luoyacheng](https://github.com/Luoyacheng) ，從他的 [書源倉庫](https://github.com/Luoyacheng/yuedu) 學到了很多方法
- 感謝 [@一片痴心俱成灰](https://akaito.xyz/post/Legado) 提供的 Pixiv (標記符號) 目錄規則
- 感謝 [Pixiv Previewer](https://greasyfork.org/zh-CN/scripts/30766-pixiv-previewer) 指令碼提供的從 Pixiv 網頁獲取 csfr token 的方法 
- 感謝 [@Eigeen](https://github.com/eigeen) 使用 [TS 重構了本專案](https://github.com/eigeen/PixivSourceProject
  )，並修復了部分 Bug
- 感謝 [@SuCan127](https://github.com/SuCan127) 測試【源閱】的相容性
- 感謝 [@DowneyRem](https://github.com/DowneyRem) 提供的教程，這是他的獸人小說分享頻道 [@FurryReading](https://t.me/FurryReading)
</details>

