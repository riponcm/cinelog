<div align="center">
  <img src="demo/header.svg" alt="FilmLog" width="100%"/>
</div>

<div align="center">

[![CI](https://github.com/leafs2/filmlog-tdd/actions/workflows/ci.yml/badge.svg)](https://github.com/leafs2/filmlog-tdd/actions/workflows/ci.yml)
[![Powered by OMDb](https://img.shields.io/badge/API-OMDb-4a6fa5?style=flat-square)](https://www.omdbapi.com/)
[![React](https://img.shields.io/badge/Stack-React%20%2B%20Tailwind-0f1222?style=flat-square&logo=react&logoColor=61dafb)](https://react.dev/)
[![Tests](https://img.shields.io/badge/Tests-361%20unit%20%2B%2014%20E2E-2d6a4f?style=flat-square)](docs/testing/add-movie.md)

**給每位訪客使用的觀影清單與電影日誌。**
不需註冊、沒有後端，每個人的清單只存在自己的瀏覽器裡。

</div>

---

## 目錄

- [系統介紹](#系統介紹)
- [新增的功能：新增、編輯、刪除電影](#新增的功能新增編輯刪除電影)
- [軟體測試](#軟體測試)
- [技術架構](#技術架構)
- [開始使用](#開始使用)
- [資料格式](#資料格式)
- [專案結構](#專案結構)
- [出處](#出處)

---

## 系統介紹

FilmLog 讓任何拿到網址的人，都能建立自己的觀影紀錄。使用者只需要填寫個人的部分，例如評分、心得、和誰一起看；海報、類型、片長、IMDb 評分等資料，則由 OMDb API 自動帶入。

每位訪客都從空的清單開始。系統沒有帳號，清單存在各自瀏覽器的 `localStorage` 裡，所以只有本人看得到，也不需要資料庫。

> **注意：** 清單存在瀏覽器中，因此不會在裝置之間同步；清除瀏覽器的網站資料也會一併刪除清單。

### 基本功能

- **個人清單**：每位訪客各自一份，只存在自己的瀏覽器
- **自動帶入電影資料**：海報、片名、類型、國家、片長、IMDb 評分
- **依年份分組**：依上映年份由新到舊排列，可展開或收合
- **搜尋、篩選、排序**：可搜尋片名、同行者、心得與心情標籤；可依類型、國家、年份篩選；可依觀看日期、IMDb 評分、個人評分、年份或片名排序
- **統計**：總片數、平均 IMDb 評分與個人評分、重看次數、看過的類型數、總觀看時數
- **海報底片**：首頁的底片區會輪播最近看過的電影海報

---

## 新增的功能：新增、編輯、刪除電影

原本的模板只能讀取寫死的資料。這個分支（`feature/add-movie`）讓使用者可以直接在頁面上管理自己的清單。

### 新增電影：兩步驟視窗

清單右上角的「Add film」會開啟一個兩步驟的彈出視窗。在常見的筆電尺寸（1280 × 800 以上）下，兩個步驟都不需要捲動。

1. **找到電影**：輸入片名即時搜尋，結果附海報（停止輸入 350 毫秒後才送出請求，節省 API 額度）；也可以直接貼上 IMDb 網址或 ID。已經在清單中的電影會標示出來，無法重複新增。
2. **寫下你的紀錄**：

| 欄位 | 說明 |
|---|---|
| Your rating | 0～10 分，可以點星星，也可以直接輸入數字（最多一位小數） |
| Watched on | 觀看日期，不能晚於今天；也可以勾選「Can't remember」 |
| Times rewatched | 重看次數，0～99 |
| Cinema / Home | 在電影院或在家看 |
| Watched with | 同行者，或勾選「Watched alone」 |
| Moods | 點擊後展開標籤面板，可以從預設的心情標籤中挑選，也可以自己新增（最多 5 個） |
| Notes | 心得，最多 500 字 |

### 編輯與刪除

- 點擊清單中的任何一部電影，會打開同一個視窗的編輯模式，所有欄位都已帶入原本的內容。
- 編輯視窗同時顯示 IMDb 提供的類型，以及「View on IMDb」連結。
- 刪除前會先確認（「Keep it」或「Delete film」），避免誤刪。

### 類型與心情的區分

兩者都以標籤的形式呈現，容易混淆，所以從外觀到標題都做了區分：

- **類型**（來自 IMDb，例如 Action、Drama）：方角外框，放在「Film details」清單中。
- **心情**（使用者自己選的，例如 Nostalgic）：彩色膠囊，放在「Your moods」清單中。

### 錯誤處理與可用性

- **錯誤訊息會說明原因**：API key 無效、額度用完、網路中斷、查無此片，各自有不同的說明，不會全部顯示成「連線失敗」。
- **存檔失敗會告知使用者**：例如瀏覽器儲存空間已滿時，原本的資料不會被改動。
- **多個分頁不會互相覆蓋**：每次存檔前都會重新讀取，例如另一個分頁已刪除的電影不會被存回去。
- **鍵盤可完整操作**：視窗內的焦點會被鎖定，按 Esc 關閉，關閉後焦點回到原本的按鈕。
- **文字清楚可讀**：視窗內所有文字的對比度都達到 WCAG AA 標準（4.5:1）。
- **手機可用**：390px 寬的螢幕也不會左右溢出。

---

## 軟體測試

這個功能是以軟體測試為主題開發的：**每一個行為都先寫測試，再寫實作（TDD）**。完整的測試設計、每個 commit 的執行過程與結果，都記錄在 [`docs/testing/add-movie.md`](docs/testing/add-movie.md)。

### 測試策略：測試金字塔

| 層級 | 方法 | 測試對象 | 工具 | 數量 |
|---|---|---|---|---|
| 單元測試 | **等價劃分（EP）＋ 邊界值分析（BVA）** | 表單驗證規則、新增／編輯／刪除的邏輯 | Vitest | 361 個單元與整合測試 |
| 整合測試 | **以 MSW 模擬 OMDb** | 從畫面操作到 API、localStorage，再回到畫面的完整流程 | Testing Library、MSW | （同上） |
| E2E 測試 | **真實瀏覽器** | jsdom 看不到的部分：版面、對比度、鍵盤與焦點、重新整理後資料仍在 | Puppeteer | 14 個 |
| 持續整合 | **每次 push 自動執行** | 以上全部，加上 Lint、型別檢查、覆蓋率下限、Build | GitHub Actions | 2 個平行的 job |

- **EP ＋ BVA**：每個欄位都依規則劃分有效與無效的類別，並測試每個邊界的兩側，例如評分的 -0.1、0、10、10.1，以及心得的 499、500、501 字。全部以表格式測試撰寫，每個案例都有編號（如 `BVA-RATING-5`）。
- **測試替身**：OMDb 一律以 Stub、Fake 或 MSW 模擬，所以測試不需要網路，也不會消耗 API 額度；「今天」以參數傳入，測試結果不受執行日期影響。
- **E2E 使用假 key**：測試時以假的 API key build 網站，並在瀏覽器內攔截所有 OMDb 請求，開發者的真 key 不會被用到。

### 結果

| 項目 | 結果 |
|---|---|
| 單元＋整合測試 | 361 個全部通過（本分支新增 245 個），約 20 秒 |
| E2E 測試 | 14 個全部通過，在 macOS 與 Linux 上都驗證過，約 30 秒 |
| 覆蓋率 | Statements 98.7%、Branches 95.6%、Functions 98.5%、Lines 99.2% |
| 覆蓋率下限 | 95% / 90% / 95% / 95%，低於下限時 CI 會失敗 |
| 變異測試 | 共 92 個植入的錯誤，最後全部被測試抓到 |
| CI | 每次 push 約 1 分鐘，兩個 job 平行執行 |

### 開發過程（6 個 commit）

| Commit | 內容 | 測試重點 |
|---|---|---|
| 1 | 表單驗證規則 | EP ＋ BVA，80 個測試；變異測試 14 / 14 |
| 2 | 新增流程、OMDb 查詢與搜尋 | 用測試替身模擬各種失敗：查無此片、網路錯誤、存檔失敗、id 撞號；變異測試 15 / 15 |
| 3 | 兩步驟新增視窗、心情標籤、星星評分 | MSW 整合測試；量測文字對比度；39 個變異體中 38 個被殺死，存活的 1 個留給 E2E |
| 4 | 編輯、刪除，類型與心情的區分 | 服務層與整合測試；變異測試 14 / 14 |
| 5 | 真實瀏覽器測試 | Puppeteer E2E。植入 6 個只在瀏覽器才會出現的錯誤，jsdom 只抓到 1 個，E2E 全部抓到 |
| 6 | 持續整合 | GitHub Actions；植入 5 種錯誤，確認每一種都在預期的步驟被擋下 |

### 變異測試：檢驗測試本身

測試全部通過，不代表測試寫得好。因此每個 commit 都會**刻意在程式中植入錯誤**，例如把 `>` 改成 `>=`、拿掉刪除前的確認，再確認測試會失敗。如果測試仍然通過，就代表測試有漏洞，需要補上。

- Commit 3 有一個存活的變異體：在自訂心情欄按 Enter 會送出整張表單。jsdom 模擬不出這個瀏覽器行為，因此到 Commit 5 由 E2E-1 抓到。
- Commit 5 的變異測試發現 E2E 本身的漏洞：固定定位的對話框超出手機畫面時，並不會讓頁面變寬，所以原本的量測方式看不到。改成量測對話框本身的邊界後就抓到了。

### 測試抓到的真正問題

| 問題 | 怎麼發現的 |
|---|---|
| API key 無效時，畫面卻顯示「無法連線」 | 實際使用時發現；原因是等價劃分把「網路中斷」與「OMDb 拒絕請求」歸為同一類 |
| 部分標籤文字對比不足，難以閱讀 | 以 WCAG 公式量測 |
| 在自訂心情欄按 Enter 會送出表單 | 變異測試，加上 E2E |
| IMDb 回傳的類型前面多了空白 | 整合測試 |
| 1366 × 768 的筆電上，新增視窗超出畫面 1px | E2E 自動量測版面 |
| E2E 結束後預覽伺服器沒有關閉 | 測試工具的警告 |
| Linux 上 `localhost` 的 IPv4 / IPv6 不一致，E2E 無法啟動 | 在 Linux 容器中執行 E2E |
| 4178 port 被佔用時，E2E 會對著錯的網站測試 | 驗證錯誤處理時發現 |

### 執行測試

```bash
npm test                # 單元＋整合測試
npm run test:coverage   # 同上，並產生覆蓋率報告（coverage/）
npm run test:e2e        # E2E：以假 key build 網站，在 Chrome 中執行
```

每次 push 都會在 GitHub Actions 上執行完整的檢查（`.github/workflows/ci.yml`）。每次 run 都可以下載覆蓋率報告；E2E 失敗時，也會保留失敗畫面的截圖。

---

## 技術架構

| 項目 | 使用 |
|---|---|
| UI | [React 19](https://react.dev/) + TypeScript |
| 樣式 | [Tailwind CSS v4](https://tailwindcss.com/)，設計 tokens 定義在 `src/index.css` 的 `@theme` |
| Build | [Vite](https://vite.dev/) |
| 測試 | [Vitest](https://vitest.dev/)、[Testing Library](https://testing-library.com/)、[MSW](https://mswjs.io/)、[Puppeteer](https://pptr.dev/) |
| CI | GitHub Actions |
| 電影資料 | [OMDb API](https://www.omdbapi.com/)（免費方案） |
| 清單儲存 | 瀏覽器 `localStorage`（key：`filmlog:movies`） |
| 部署 | 任何靜態網站主機（GitHub Pages、Netlify、Vercel 等） |

---

## 開始使用

需要 [Node.js](https://nodejs.org/) 20 以上；執行測試需要 22.12 以上。

### 1. 安裝與執行

```bash
git clone https://github.com/leafs2/filmlog-tdd.git
cd filmlog-tdd
npm install
npm run dev
```

開啟 Vite 顯示的網址（通常是 `http://localhost:5173`）。

### 2. 申請免費的 OMDb API key

到 [omdbapi.com](https://www.omdbapi.com/apikey.aspx) 註冊，免費方案每天可查詢 1,000 次。**收到信後要點信中的連結啟用 key**，否則會顯示 key 無效。

把 `.env.example` 複製成 `.env.local`，填入你的 key：

```bash
VITE_OMDB_API_KEY=your_key_here
```

填好後重新啟動 `npm run dev`。沒有設定 key 時，網站會以示範模式執行，電影資料以預設內容代替。

> **注意：** 這把 key 會被打包進前端程式碼，任何開啟網站的人都看得到，所有訪客的查詢也都會計入它的每日額度。沒有後端的情況下無法避免，所以請使用這個專案專用的免費 key。

### 指令

| 指令 | 用途 |
|---|---|
| `npm run dev` | 啟動開發伺服器（修改後自動更新） |
| `npm run build` | 型別檢查並 build 靜態網站到 `dist/` |
| `npm run preview` | 在本機預覽 `dist/` |
| `npm run lint` | 以 ESLint 檢查程式碼 |
| `npm test` | 執行單元＋整合測試 |
| `npm run test:watch` | 監看模式，存檔後自動重跑測試 |
| `npm run test:coverage` | 執行測試並產生覆蓋率報告 |
| `npm run test:e2e` | 執行 Puppeteer E2E 測試 |

### 3. 免費部署

FilmLog 會 build 成 `dist/` 裡的靜態網站。各平台的設定都相同：

- **Build command：** `npm run build`
- **Output directory：** `dist`
- **環境變數：** `VITE_OMDB_API_KEY` = 你的 OMDb key（在 build 時讀取）

<details>
<summary><strong>Netlify</strong></summary>

1. 到 [app.netlify.com](https://app.netlify.com/) 以 GitHub 登入
2. **Add new site** → **Import an existing project**，選擇這個 repo
3. Build command 填 `npm run build`，publish directory 填 `dist`
4. 在 **Site configuration** → **Environment variables** 加入 `VITE_OMDB_API_KEY`
5. 按 **Deploy site**

</details>

<details>
<summary><strong>Vercel</strong></summary>

1. 到 [vercel.com](https://vercel.com/) 以 GitHub 登入
2. **Add New** → **Project**，匯入這個 repo
3. Framework Preset 選 **Vite**（build 設定會自動填好）
4. 在 **Environment Variables** 加入 `VITE_OMDB_API_KEY`
5. 按 **Deploy**

</details>

<details>
<summary><strong>GitHub Pages</strong></summary>

專案網站的網址會在子路徑下（`https://username.github.io/<repo>/`），所以 build 時要指定 base path：

```bash
npm run build -- --base=/<repo>/
```

接著發布 `dist/`，例如使用官方的 [Vite GitHub Pages workflow](https://vite.dev/guide/static-deploy.html#github-pages)。把 `VITE_OMDB_API_KEY` 設成 repository secret，並在 build 步驟以環境變數傳入。

</details>

---

## 資料格式

每個瀏覽器的清單存放在 `localStorage` 的 `filmlog:movies` 中：

```json
{
  "version": 1,
  "entries": [
    {
      "id": 1,
      "imdb_id": "tt0317248",
      "imdb_link": "https://www.imdb.com/title/tt0317248/",
      "personal_rating": 9.1,
      "mood_labels": ["Emotional", "Inspiring"],
      "comments": "One of the most affecting films I have ever seen.",
      "rewatch_count": 1,
      "watch_date": "2025-03-10",
      "watched_with": ["Nabil"],
      "watch_location": 0
    }
  ]
}
```

只儲存使用者自己填寫的內容；OMDb 的電影資料在每次開啟網站時重新取得。

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` | 整數 | 清單內唯一 |
| `imdb_id` | 字串 | IMDb ID，例如 `tt0317248`（`tt` 加 7～8 位數字） |
| `imdb_link` | 字串 | IMDb 頁面網址 |
| `name` | 字串 | 選填，取代 OMDb 的片名 |
| `personal_rating` | 數字 | 0～10，最多一位小數（0 代表未評分） |
| `mood_labels` | 字串陣列 | 心情標籤，最多 5 個，每個最多 20 字 |
| `comments` | 字串 | 心得，最多 500 字 |
| `rewatch_count` | 整數 | 第一次觀看之後又看了幾次（0～99） |
| `watch_date` | 字串 | `YYYY-MM-DD`，或 `"Can't remember"` |
| `watched_with` | 字串陣列 | 同行者；`["0"]` 代表獨自觀看（舊格式 `[0]` 也可以） |
| `watch_location` | 整數 | `0` = 在家，`1` = 電影院 |

只有 `id` 和 `imdb_id` 是必要欄位，其他欄位都有預設值。

如果要清空某個瀏覽器的清單，可以在 DevTools 的 **Application** → **Local Storage** 刪除 `filmlog:movies`。

---

## 專案結構

```
src/
├── components/   UI 元件（MovieDialog、MoodPicker、StarRating、MovieCard 等）
├── config/       site.ts：首頁文字、repo 連結、出處
├── hooks/        useMovies（讀取、新增、修改、刪除與統計）、useFilmSearch、useMovieFilters
├── lib/          純函式：驗證規則、排序、篩選、分組、統計、格式化
├── services/     addMovie、editMovie、OMDb 用戶端、localStorage 存取
├── test/         測試共用工具：MSW 模擬伺服器、測試資料
├── types/        共用的 TypeScript 型別
└── index.css     Tailwind 主題（顏色、字型、動畫）
e2e/              Puppeteer E2E 測試與啟動伺服器的設定
docs/testing/     軟體測試紀錄
.github/workflows CI 設定
```

單元與整合測試和被測的程式放在同一個資料夾（`*.test.ts`、`*.integration.test.tsx`）。

---

## 自訂

**文字與連結**：首頁文字、GitHub 連結與頁尾出處都在 `src/config/site.ts`。

**顏色與字型**：所有設計 tokens 都定義在 `src/index.css` 開頭的 `@theme` 區塊，並會自動變成 Tailwind 的 utility class（`bg-card`、`text-gold` 等）：

```css
@theme {
  --color-gold: #c4943a;   /* 主要強調色 */
  --color-deep: #06070d;   /* 頁面背景 */
  --color-card: #0f1222;   /* 卡片背景 */
}
```

---

## 出處

FilmLog 改編自 Ripon 的 [CineLog](https://github.com/riponcm/cinelog)，原始設計與概念都來自該專案。FilmLog 以 React、TypeScript 與 Tailwind CSS 重新實作，並從個人日誌改成任何人都能使用的觀影清單。
