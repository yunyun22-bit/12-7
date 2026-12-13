# 中央大學校園交友平台｜前端原型

本專案依據 [最終系統規格書](./最終系統規格書.md) 實作，使用原生 HTML、CSS 與 JavaScript ES Modules。這是純前端互動原型，不包含 Firebase 或其他登入、資料庫、郵件與伺服器服務。人物與互動內容皆為虛構資料。

## 本機執行

請勿直接以 `file://` 開啟 `index.html`；瀏覽器可能阻擋 JavaScript 模組載入。Windows 可雙擊專案根目錄的 `開啟原型.cmd`，它會啟動本機伺服器並開啟預覽頁。需安裝 Node.js。

也可在專案根目錄執行：

```powershell
node scripts/serve.mjs
```

再以瀏覽器開啟 `http://localhost:4173`。

## 功能測試

```powershell
node --test tests/functional.test.mjs tests/onboarding-profile.test.mjs
```

測試使用 Node.js 內建測試執行器，不需安裝套件。

## 模擬功能

- 登入頁接受 `@g.ncu.edu.tw` 格式的信箱，僅模擬學生登入，不會聯絡 Google、驗證真實信箱或寄送郵件。
- 首次體驗可設定匿名暱稱、科系年級、興趣、語言、修課與虛擬頭貼。頭貼使用八張提供的白色角色圖片，並有六款可選背景色。
- 原型包含虛構人物、校園活動、好友對話與邀請。探索與搜尋依人物公開設定顯示或篩選資料。
- 揪團提供讀書學習、運動健身、語言交流、興趣交流、美食探索、戶外活動、校園生活及志工服務等類別。
- 科系、社團使用分類選擇器；課程挑選器可按學院、系所、課程類別與關鍵字篩選，使用公開課程資料並附離線示範清單備援。

應用狀態只存在目前瀏覽器分頁的記憶體中，重新載入頁面會重設為示範資料；不會同步或儲存到遠端服務。

## 科系、社團與課程資料

`src/data/campus-options.js` 是官方名錄快照（2026-12-07）：30 個學士班選項與 119 個社團項目。名單變動時請依官方頁面更新此檔。

課程清單讀取 [NCU Course Finder 公開課程資料](https://ncucf-data.s3.amazonaws.com/data/dynamic/all.json)，並附離線示範清單備援。這是配對資料選擇器，不會執行正式選課。

- [中央大學官方教學單位／系所導覽](https://www.ncu.edu.tw/p/17-1000.php?Lang=zh-tw)
- [中央大學課外活動組社團總覽](https://club.adm.ncu.edu.tw/clubs)
- [NCU Course Finder（課程挑選介面參考）](https://github.com/zetaraku/NCU-Course-Finder-v6)

## GitHub Pages

`main` 分支更新時，`.github/workflows/deploy-pages.yml` 會自動部署靜態前端。部署完成後網址為 `https://yunyun22-bit.github.io/12-7/`。這只發布靜態原型，不會建立後端服務。

## 檔案導覽

- `index.html`：應用程式入口。
- `styles.css`：介面設計系統與 RWD 樣式。
- `src/app.js`：頁面呈現、導覽與互動事件。
- `src/services/app-service.js`：前端功能規則與模擬服務。
- `src/data/data-access.js`：本機記憶體資料存取介面。
- `src/data/mock-data.js`：原型虛構資料。
- `src/data/campus-options.js`：可選學士科系與官方社團名錄快照。
- `src/data/course-catalog.js`：課程資料讀取與離線示範清單。

本專案定位為作品集原型。若要讓真實學生使用，需另行規劃並實作帳號、資料儲存、隱私權限與安全處理流程。
