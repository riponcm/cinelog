# 「新增電影」功能 — 軟體測試紀錄

本文件記錄 FilmLog「新增電影」功能（分支 `feature/add-movie`）的軟體測試設計與執行結果，每完成一個 commit 更新一次。

---

## 1. 測試策略

### 1.1 選用的測試方法

| # | 方法 | 測試對象 | 層級 / 工具 |
|---|---|---|---|
| 1 | **等價劃分（EP）＋ 邊界值分析（BVA）** | 表單欄位的驗證規則 `validateMovieInput()` | 單元測試 · Vitest |
| 2 | **整合測試（Integration with Mocking）** | 表單 → OMDb 查詢 → localStorage → 畫面更新 | 元件整合測試 · Vitest + Testing Library + MSW |
| 3 | **E2E 測試（Puppeteer）** | 在真實瀏覽器中完成新增流程，並確認重新整理後資料仍在 | E2E · Puppeteer |

**TDD** 是貫穿所有步驟的開發流程：每個行為都先寫測試、確認失敗（Red），再寫實作讓測試通過（Green），最後重構（Refactor）。

### 1.2 選擇理由

- **組成測試金字塔**：底層大量、快速的單元測試；中層少量整合測試；頂層最少量的 E2E。三層各自抓不同類型的錯誤，不重複測同一件事。
- **EP ＋ BVA**：新增表單幾乎每個欄位都有範圍或格式限制，是兩種技巧最直接的應用場景。EP 減少重複的測試資料，BVA 專門抓「差一」錯誤（off-by-one）。
- **整合測試 + Mock**：新增電影必須呼叫外部的 OMDb API。測試若打真實 API 會消耗每日額度、依賴網路、結果不穩定，所以用 MSW 在網路層模擬成功、查無此片、網路錯誤等情況。
- **E2E**：只有真實瀏覽器能證明「資料真的寫進 localStorage、重新整理後仍在」，jsdom 無法完整模擬。

### 1.3 未選用的項目

- **E2E 驗證**：與「E2E 測試（Puppeteer）」為同一件事，合併處理。
- **測試邊界與風險預防**：與 BVA 高度重疊，改以第 5 節的「風險 → 對應測試」表落實其精神。

---

## 2. 驗證規則（被測規格）

| 欄位 | 規則 | 錯誤代碼 |
|---|---|---|
| IMDb ID | 必填；`tt` + 7～8 位數字；可貼 IMDb 網址（含行動版、含 query string）；不分大小寫；不可與清單重複 | `required` `format` `duplicate` |
| 我的評分 | 0～10；最多一位小數；留空 = 未評分（存為 0） | `not_a_number` `out_of_range` `too_precise` |
| 觀看日期 | 選填；`YYYY-MM-DD`，必須是真實存在的日期，且不可晚於今天；或「Can't remember」 | `invalid_date` `future_date` |
| 重看次數 | 0～99 的整數；留空 = 0 | `not_an_integer` `out_of_range` |
| 心得 | 選填；去除前後空白後最多 500 字（emoji 算 1 字） | `too_long` |
| 心情標籤 | 最多 5 個；每個最多 20 字；不可重複（不分大小寫）；空白項目自動移除 | `too_many` `item_too_long` `duplicate_item` |

限制數值集中定義在 `src/lib/validation.ts` 的 `LIMITS`。

---

## 3. 各 commit 的測試紀錄

### Commit 1 — 驗證規則：等價劃分 ＋ 邊界值分析

**被測單元**：`validateMovieInput(input, { existingIds, today })`（`src/lib/validation.ts`）
**測試檔**：`src/lib/validation.test.ts`

#### 3.1.1 測試設計方式

- 一律從「全部合法的表單」出發，**每個測試只改一個欄位**。測試失敗時就能確定是哪個欄位、哪條規則出錯。
- 「今天」由參數注入（固定為 2025-06-15），測試結果不會因為執行日期不同而改變。
- 用 `it.each` 表格式撰寫，每列一個測試案例，並標上編號（`EP-…` 為等價類別、`BVA-…` 為邊界值），與下表一一對應。
- 驗證函式一次回報**所有**欄位的錯誤，而不是遇到第一個錯誤就停，讓使用者可以一次修正。

#### 3.1.2 等價劃分（EP）

| 編號 | 欄位 | 等價類別 | 代表值 | 預期 |
|---|---|---|---|---|
| EP-IMDB-1 | IMDb | 合法 ID | `tt0468569` | 通過 |
| EP-IMDB-2 | IMDb | 桌面版網址 | `https://www.imdb.com/title/tt0468569/` | 通過，取出 ID |
| EP-IMDB-3 | IMDb | 網址含 query string | `…/tt0468569/?ref_=fn_al_tt_1` | 通過，取出 ID |
| EP-IMDB-4 | IMDb | 行動版網址 | `https://m.imdb.com/title/tt0468569/` | 通過，取出 ID |
| EP-IMDB-5 | IMDb | 網址沒有協定 | `imdb.com/title/tt0468569` | 通過，取出 ID |
| EP-IMDB-6 | IMDb | 大寫 | `TT0468569` | 通過，轉為小寫 |
| EP-IMDB-7 | IMDb | 前後有空白 | `␣␣tt0468569␣␣` | 通過，去除空白 |
| EP-IMDB-8 | IMDb | 空字串 | `''` | `required` |
| EP-IMDB-9 | IMDb | 只有空白 | `'   '` | `required` |
| EP-IMDB-10 | IMDb | 前綴錯誤（演員 ID） | `nm0000138` | `format` |
| EP-IMDB-11 | IMDb | 含非數字 | `tt04685a9` | `format` |
| EP-IMDB-12 | IMDb | 輸入片名而非 ID | `The Dark Knight` | `format` |
| EP-IMDB-13 | IMDb | 其他網站的網址 | `https://www.themoviedb.org/movie/155` | `format` |
| EP-IMDB-14 | IMDb | 已在清單中 | `tt0111161` | `duplicate` |
| EP-IMDB-15 | IMDb | 已在清單中（以網址輸入） | `…/title/tt0111161/` | `duplicate` |
| EP-RATING-1 | 評分 | 整數 | `8` | 通過 |
| EP-RATING-2 | 評分 | 一位小數 | `7.5` | 通過 |
| EP-RATING-3 | 評分 | 留空 | `''` | 通過，存為 0 |
| EP-RATING-4 | 評分 | 前後有空白 | `␣6␣` | 通過 |
| EP-RATING-5 | 評分 | 文字 | `great` | `not_a_number` |
| EP-RATING-6 | 評分 | 科學記號 | `1e1` | `not_a_number` |
| EP-RATING-7 | 評分 | 兩位小數 | `7.25` | `too_precise` |
| EP-RATING-8 | 評分 | 負數 | `-3` | `out_of_range` |
| EP-RATING-9 | 評分 | 超過上限 | `42` | `out_of_range` |
| EP-DATE-1 | 日期 | 過去的日期 | `2024-12-25` | 通過 |
| EP-DATE-2 | 日期 | 留空 | `''` | 通過 |
| EP-DATE-3 | 日期 | 「Can't remember」 | `Can't remember` | 通過 |
| EP-DATE-4 | 日期 | 不存在的日 | `2025-02-30` | `invalid_date` |
| EP-DATE-5 | 日期 | 不存在的月 | `2025-13-01` | `invalid_date` |
| EP-DATE-6 | 日期 | 格式錯誤 | `10/01/2025` | `invalid_date` |
| EP-DATE-7 | 日期 | 自由文字 | `last summer` | `invalid_date` |
| EP-DATE-8 | 日期 | 未來 | `2030-01-01` | `future_date` |
| EP-REWATCH-1 | 重看 | 整數 | `3` | 通過 |
| EP-REWATCH-2 | 重看 | 留空 | `''` | 通過，存為 0 |
| EP-REWATCH-3 | 重看 | 小數 | `1.5` | `not_an_integer` |
| EP-REWATCH-4 | 重看 | 文字 | `twice` | `not_an_integer` |
| EP-REWATCH-5 | 重看 | 負數 | `-4` | `out_of_range` |
| EP-COMMENT-1 | 心得 | 空字串 | `''` | 通過 |
| EP-COMMENT-2 | 心得 | 一般文字 | `A masterpiece.` | 通過 |
| EP-COMMENT-3 | 心得 | 非拉丁文字 | `非常好看的電影` | 通過 |
| EP-COMMENT-4 | 心得 | 過長 | 800 字 | `too_long` |
| EP-MOOD-1 | 標籤 | 沒有標籤 | `[]` | 通過 |
| EP-MOOD-2 | 標籤 | 數個標籤 | `['Dark','Epic']` | 通過 |
| EP-MOOD-3 | 標籤 | 含空白項目 | `['Dark','  ','']` | 通過，移除空白項 |
| EP-MOOD-4 | 標籤 | 重複 | `['Dark','Dark']` | `duplicate_item` |
| EP-MOOD-5 | 標籤 | 大小寫不同的重複 | `['Dark','dark']` | `duplicate_item` |

#### 3.1.3 邊界值分析（BVA）

每個限制都測「剛好合法」與「剛好不合法」兩側。

| 編號 | 欄位 | 限制 | 測試值 | 預期 |
|---|---|---|---|---|
| BVA-IMDB-1 | IMDb 位數 | 7～8 位 | 6 位 | `format` |
| BVA-IMDB-2 | | | **7 位** | 通過 |
| BVA-IMDB-3 | | | **8 位** | 通過 |
| BVA-IMDB-4 | | | 9 位 | `format` |
| BVA-RATING-1 | 評分 | 0～10 | -0.1 | `out_of_range` |
| BVA-RATING-2 | | | **0** | 通過 |
| BVA-RATING-3 | | | **0.1** | 通過 |
| BVA-RATING-4 | | | **9.9** | 通過 |
| BVA-RATING-5 | | | **10** | 通過 |
| BVA-RATING-6 | | | 10.1 | `out_of_range` |
| BVA-DATE-1 | 日期 | ≤ 今天（2025-06-15） | **2025-06-14**（昨天） | 通過 |
| BVA-DATE-2 | | | **2025-06-15**（今天） | 通過 |
| BVA-DATE-3 | | | 2025-06-16（明天） | `future_date` |
| BVA-DATE-4 | 日期 | 閏年 | **2024-02-29**（存在） | 通過 |
| BVA-DATE-5 | | | 2025-02-29（不存在） | `invalid_date` |
| BVA-REWATCH-1 | 重看 | 0～99 | -1 | `out_of_range` |
| BVA-REWATCH-2 | | | **0** | 通過 |
| BVA-REWATCH-3 | | | **1** | 通過 |
| BVA-REWATCH-4 | | | **99** | 通過 |
| BVA-REWATCH-5 | | | 100 | `out_of_range` |
| BVA-COMMENT-1 | 心得 | ≤ 500 字 | **499** | 通過 |
| BVA-COMMENT-2 | | | **500** | 通過 |
| BVA-COMMENT-3 | | | 501 | `too_long` |
| BVA-COMMENT-4 | | 字數計算 | **500 個 emoji** | 通過（emoji 算 1 字） |
| BVA-COMMENT-5 | | 字數計算 | **500 字 + 前後空白** | 通過（空白不計） |
| BVA-MOOD-1 | 標籤數量 | ≤ 5 | **5 個** | 通過 |
| BVA-MOOD-2 | | | 6 個 | `too_many` |
| BVA-MOOD-3 | 標籤長度 | ≤ 20 字 | **20 字** | 通過 |
| BVA-MOOD-4 | | | 21 字 | `item_too_long` |

（粗體為合法邊界）

另外有 5 個非 EP/BVA 的測試：整份表單合法、一次回報多個錯誤、輸出正規化結果、同行者名單的整理、觀看地點保留。

#### 3.1.4 TDD 執行過程

| 階段 | 動作 | 結果 |
|---|---|---|
| Red ① | 先寫好型別與 80 個測試，執行 | 失敗：找不到 `./validation` 模組 |
| Red ② | 建立只會丟出 `not implemented` 的空殼函式，讓每個測試都實際跑到 | **80 個測試全部失敗** |
| Green | 實作 `validateMovieInput()` | **80 個測試全部通過** |
| Refactor | 每個欄位拆成獨立的 `checkXxx()` 函式；限制數值集中到 `LIMITS` | 仍全部通過 |

#### 3.1.5 覆蓋率（Coverage）

工具：`@vitest/coverage-v8`，指令 `npm run test:coverage`

| 指標 | `src/lib/validation.ts` |
|---|---|
| Statements | **100%**（81/81） |
| Branches | **100%**（53/53） |
| Functions | **100%**（14/14） |
| Lines | **100%**（56/56） |

覆蓋率 100% 只代表每一行、每個分支都被執行過，**不代表測試能抓到錯誤**，所以接著做變異測試。

#### 3.1.6 變異測試（Mutation Testing）

刻意在程式中植入一個小錯誤（稱為「變異體」，mutant），執行測試。測試失敗代表變異體「被殺死」（測試有效）；測試仍通過代表變異體「存活」（測試有漏洞）。每次只植入一個變異，跑完立即還原。

| 變異體 | 植入的錯誤 | 結果 | 抓到它的測試 |
|---|---|---|---|
| M1 | 評分上限 `>` 改成 `>=` | ✅ 被殺死 | BVA-RATING-5 |
| M2 | 評分下限 `<` 改成 `<=` | ✅ 被殺死 | BVA-RATING-2 |
| M3 | IMDb 位數 7–8 改成 7–9 | ✅ 被殺死 | BVA-IMDB-4 |
| M4 | IMDb 位數 7–8 改成 6–8 | ✅ 被殺死 | BVA-IMDB-1 |
| M5 | 日期「晚於今天」改成「晚於或等於今天」 | ✅ 被殺死 | BVA-DATE-2 |
| M6 | 移除「日期是否存在」的檢查 | ✅ 被殺死 | EP-DATE-4、EP-DATE-5、BVA-DATE-5 |
| M7 | 重看上限 99 改成 100 | ✅ 被殺死 | BVA-REWATCH-5 |
| M8 | 重看下限 0 改成 -1 | ✅ 被殺死 | BVA-REWATCH-1 |
| M9 | 心得字數改用 `.length`（emoji 算 2 字） | ✅ 被殺死 | BVA-COMMENT-4 |
| M10 | 心得上限 `>` 改成 `>=` | ✅ 被殺死 | BVA-COMMENT-2、4、5 |
| M11 | 標籤數量 `>` 改成 `>=` | ✅ 被殺死 | BVA-MOOD-1 |
| M12 | 標籤重複檢查改成區分大小寫 | ✅ 被殺死 | EP-MOOD-5 |
| M13 | 評分小數位數上限 1 改成 2 | ✅ 被殺死 | EP-RATING-7 |
| M14 | 心得計算字數前不去除空白 | ✅ 被殺死 | BVA-COMMENT-5 |

**變異分數：14 / 14 = 100%**

> **過程備註**：M6 第一次執行時「存活」。檢查後發現是變異體本身寫錯：只在第一個條件前加上 `false &&`，但因為 `&&` 的優先順序高於 `||`，後面的月、日檢查仍然有效，程式行為其實沒變（等價變異體）。修正成移除整個檢查後，測試正確地抓到了。這也說明：變異體存活時，要先確認變異體本身真的改變了程式行為，才能判斷是不是測試的漏洞。

#### 3.1.7 結果摘要

- 新增測試：**80 個**（EP 46、BVA 29、其他 5）
- 全部測試：196 個，全數通過；型別檢查與 ESLint 通過
- 覆蓋率：`validation.ts` 四項指標皆 100%
- 變異分數：14/14

---

### Commit 2 — `addMovie()`：查詢 OMDb 並存入 localStorage

*（待完成）*

### Commit 3 — 新增表單 UI ＋ 整合測試（MSW）

*（待完成）*

### Commit 4 — E2E 測試（Puppeteer）

*（待完成）*

---

## 4. 如何執行測試

| 指令 | 內容 |
|---|---|
| `npm test` | 執行所有單元與整合測試 |
| `npx vitest run src/lib/validation.test.ts` | 只執行驗證規則的測試 |
| `npm run test:coverage` | 執行測試並產生覆蓋率報告（輸出至 `coverage/`） |
| `npm run test:watch` | 監看模式，存檔即重跑 |

---

## 5. 風險 → 對應測試

| 風險 | 對應的測試 | 狀態 |
|---|---|---|
| 不合法的資料被存入，之後讀取或顯示時出錯 | EP / BVA 全部案例 | ✅ Commit 1 |
| 同一部片被重複新增 | EP-IMDB-14、15 | ✅ Commit 1（驗證層）；UI 層待 Commit 3 |
| 邊界判斷寫錯（off-by-one） | BVA 全部案例 ＋ 變異測試 M1–M11 | ✅ Commit 1 |
| 因時區或執行日期不同，測試結果不穩定 | 「今天」以參數注入 | ✅ Commit 1 |
| OMDb 查詢失敗卻存入壞資料 | 整合測試 | ⏳ Commit 3 |
| 新 `id` 與現有資料撞號 | `addMovie` 單元測試 | ⏳ Commit 2 |
| 存檔失敗卻顯示成功 | 整合測試 | ⏳ Commit 3 |
| 單元、整合測試都通過，但在真實瀏覽器中壞掉 | E2E | ⏳ Commit 4 |
| 心得欄輸入 HTML 被執行（XSS） | `MovieCard` 既有測試（React 自動跳脫） | ✅ 既有 |
