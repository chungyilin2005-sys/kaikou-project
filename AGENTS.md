# AGENTS.md

給 AI 程式助理（Claude Code、Codex、Hermes Agent 等）在此專案工作時的指引。動手前請先讀完本檔與 `SPEC.md`。

## 專案概要

「開口說」是一個單一檔案的英文口說練習網頁，用間隔重複訓練使用者從中文提取英文並說出口。目標使用者以手機練習，情境為日常生活與旅行。完整產品規格見 `SPEC.md`。

## 檔案結構

```
.
├── index.html           # 唯一的網頁檔：HTML、CSS、JavaScript、預錄音檔全部內嵌
├── icon-192.png         # 加到手機主畫面時的捷徑圖示（GitHub Pages 版使用）
├── tools/make_audio.py  # 用 Kokoro 產生句子音檔並嵌入 index.html（開發用，不是網頁的一部分）
├── SPEC.md              # 產品規格
├── AGENTS.md            # 本檔
└── .tts/                # Kokoro 環境、模型、產生的 mp3（.gitignore 排除，不上 GitHub）
```

`index.html` 內部依序為：
1. `<style>`：顏色變數（淺色、深色兩組）→ 版面 → 招牌 → 答案區 → 句庫 → 設定
2. HTML：`#practice`、`#library`、`#settings` 三個區塊
3. `<script>`：`SCENES`、`RAW` 句庫 → 排程（`plan`、`rate`）→ 畫面（`show`）→ 朗讀 → 預錄音檔（`sayCard`）→ 錄音 → 句庫 → 分頁與設定
4. `<!-- AUDIO:BEGIN -->`～`<!-- AUDIO:END -->`：`#audio-data`，以句子 id 為鍵的 base64 mp3，約 1 MB。**由程式產生，不要手動編輯，也不要整段讀進來**；讀 `index.html` 時讀到 `AUDIO:BEGIN` 之前即可。

## 必須遵守的規則

### 1. 保持單一檔案、不加外部依賴
這個頁面會發布在 claude.ai，受內容安全政策限制。
- 不要拆成多個檔案，不要加建置流程。
- 不要呼叫任何外部 API，不要載入遠端圖片。
- 若真的需要函式庫，只能從 cdnjs、jsDelivr 以 `<script>` 載入 UMD 版本，並鎖定確切版本號（且發布至少兩週）。目前不需要任何函式庫，優先維持零依賴。

### 2. 不可破壞使用者進度
進度以句子的 `id`（`RAW` 陣列索引）為鍵存在 localStorage。
- **不可刪除、不可重新排序 `RAW` 中既有的句子。** 新句子一律加在陣列最後面。
- 修正既有句子的錯字或改善譯文可以，但不要改成意思不同的句子。
- 不要更改 localStorage 鍵名 `kaikou-travel-v1`。若資料結構必須不相容地改變，請改用新鍵名並寫遷移函式讀取舊資料。
- 新增狀態欄位時，在 `blank()` 加上預設值即可，舊資料會自動補齊。

### 3. 新增句子的格式
```js
["情境", "中文句子。", "English sentence.", "一行重點說明"]
```
- 情境必須是 `SCENES` 內的值；新增情境時要同時加入 `SCENES`。
- 英文用彎引號 `’`（I’m、don’t），不要用直引號 `'`。
- 句子要短、自然、到現場就用得上；優先挑美式口語常見說法。
- 重點說明一行，說明關鍵片語、發音陷阱或可套用的句型，不要寫成文法課。

### 3-1. 句子音檔
- 播放句子一律呼叫 `sayCard(card, slow)`：有音檔播音檔（慢速為 `playbackRate` 0.7），沒有音檔或播放失敗才用裝置語音 `speak()`。
- 新增或修改句子後，在專案根目錄執行（聲音固定用 `af_heart`，才會一致）：
  ```
  .tts/venv/Scripts/python.exe tools/make_audio.py --voice af_heart
  .tts/venv/Scripts/python.exe tools/make_audio.py --embed
  ```
  第一行只補做還沒有的音檔；修改既有句子的英文時，要先刪掉 `.tts/audio/<id>.mp3` 再執行。
- `.tts/` 不在 GitHub 上。換電腦時要重建：用 uv 建 Python 3.11 venv、安裝 `kokoro-onnx==0.6.1`，從 GitHub `thewh1teagle/kokoro-onnx` 的 `model-files-v1.0` 下載 `kokoro-v1.0.onnx`、`voices-v1.0.bin` 放到 `.tts/models/`；需要 ffmpeg。

### 4. 用語與文字
- 介面與說明一律繁體中文、台灣用語（軟體、網路、資料夾、設定、影片、程式），不用中國大陸用語。
- 中文用全形標點與「」引號。
- 按鈕文字說明實際動作，例如「看答案」「錄下我的跟讀」，避免「送出」「確定」。
- 錯誤訊息要說清楚發生什麼事、使用者可以怎麼做，不要只說「發生錯誤」。

### 5. 樣式
- 顏色一律用 `:root` 的 CSS 變數；新增顏色時，淺色、`prefers-color-scheme: dark`、`[data-theme="dark"]` 三處都要定義。
- 招牌（`.sign`）是全頁唯一的強烈視覺元素，其他元素維持低調，不要加漸層、陰影卡片或裝飾性動畫。
- 保留安全區域設定（`env(safe-area-inset-*)`）與 `viewport-fit=cover`。
- 保留可見的鍵盤焦點與 `prefers-reduced-motion` 判斷。

### 6. 瀏覽器相容
- localStorage、MediaRecorder、getUserMedia、speechSynthesis 的呼叫都要包在 try/catch 或功能偵測中；任何一項不可用時，練習流程仍要能完成。
- 朗讀前先 `speechSynthesis.cancel()`，再延遲約 60ms 播放。
- 主要測試對象是手機：iOS Safari 與 Android Chrome。

## 修改後的檢查清單

在桌機瀏覽器與手機上各走一遍：

- [ ] 第一次開啟（清空 localStorage）：顯示 5 句新句子，情境輪流出現
- [ ] 「看答案」後自動朗讀；播放、慢速播放正常
- [ ] 錄音、停止、自動回放、「聽我的錄音」正常；拒絕麥克風時顯示說明且流程可繼續
- [ ] 「說不出來」的句子在本輪最後再出現一次
- [ ] 「卡卡的」「很順」後，重新整理頁面不會再出現同一句
- [ ] 全部完成後顯示完成畫面；「再多學 3 句新的」可用
- [ ] 句庫的熟悉度標籤隨自評更新
- [ ] 設定中的每日句數、聲音選擇在重新整理後保留
- [ ] 清除進度後回到初始狀態，聲音設定保留
- [ ] 淺色與深色模式文字都清楚可讀
- [ ] 手機寬度（約 375px）沒有水平捲動
- [ ] 若有調整排程邏輯：手動把 `due` 改成過去日期，確認句子會出現在複習

## 發布

修改完成後，以 claude.ai 的 Artifact 重新發布同一個頁面（使用既有網址更新），不要建立新的頁面，以免使用者的書籤失效。localStorage 依頁面來源保存，換成新頁面會讓使用者進度歸零。

## NoUploadWeb 共用頁尾（2026-12-20）

網站現在的網址是 https://nouploadweb.com/kaikou-project/（帳號主站掛了自訂網域，舊的 github.io 網址會自動轉過來）。`</body>` 前有 `#nuw-footer` 和 `<script src="/shared/nuw.js" defer>`，會從同網域讀 `/tools.json` 畫出「你可能也會用」。這兩個檔案在 `chungyilin2005-sys.github.io` repo，讀不到時只留一行回首頁連結，不影響本工具。`<head>` 裡另有搜尋與分享用的 description、canonical、og 標記。不要刪掉這些。


## 使用說明與常見問題（2026-12-20）

頁面上的「怎麼用」和「常見問題」是寫死在 HTML 裡的文字（比照購物清單，Google 也讀得到）。改了按鈕名稱、功能或資料存放方式時，記得一起改這段說明，不然說明會和畫面對不上。


## 離線功能（2026-12-20）

加了 `manifest.webmanifest`、`sw.js` 和 `icon-512.png`，做法和購物清單一樣（混合型）：開頁面先連網拿最新版，沒網路才用快取；只存本工具自己的檔案，`/shared/nuw.js`、`/tools.json`、Google 字型和外部網址都不攔截。**改了 index.html 或圖示後，把 sw.js 的 VERSION 加一**，手機才會換成新版。安裝按鈕只在頁尾說明區（`#installBtn`），不主動跳安裝提示。
