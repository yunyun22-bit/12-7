# 中央大學校園交友平台｜前端原型

本專案依據 [最終系統規格書](./最終系統規格書.md) 實作，使用原生 HTML、CSS 與 JavaScript ES Modules。一般交友功能仍以虛構資料呈現；已加入 Firebase Google 登入與獨立學校信箱驗證的後端骨架。完成 Firebase 專案設定與部署前，登入和郵件流程仍使用本機模擬，不會寄送真實郵件。

## 本機執行

請勿直接以 `file://` 開啟 `index.html`；瀏覽器可能阻擋 JavaScript 模組載入。Windows 可雙擊專案根目錄的 `開啟原型.cmd`，它會啟動本機伺服器並開啟預覽頁。需安裝 Node.js。

也可在專案根目錄執行：

```powershell
node scripts/serve.mjs
```

再以瀏覽器開啟 `http://127.0.0.1:4173`。

## 功能測試

```powershell
node --test
```

測試使用 Node.js 內建測試執行器，不需安裝套件。

## 虛擬頭貼

首次登入並完成學生信箱驗證後，先設定匿名暱稱、科系年級、興趣、語言、修課與虛擬頭貼；公開範圍之後可自行調整。頭貼提供 20 種角色 Emoji 與 20 種配件 Emoji（另可選「無」），角色與配件各單選，配件可拖曳定位並儲存。

原型包含 50 位多元的虛構人物、14 場校園活動、13 位好友對話與 15 則邀請。部分人物會隱藏科系、年級、修課、社團、興趣或其他欄位；探索與搜尋依人物公開設定顯示或篩選。

## 科系與社團選項

科系、社團改用彈出式分類選擇器：先挑學院／社團類別，再選細項，並可搜尋。科系、搜尋社團採單選；個人社團、興趣、語言及共同空堂可多選。興趣與語言有預設項目，也可在「其他」加入自訂內容。頭貼角色與配件以格狀按鈕直接選擇，頭貼背景以色票選擇，介面主題用頁面內主題卡片選擇，不使用彈窗。`src/data/campus-options.js` 是官方名錄快照（2026-12-07）：30 個學士班選項與 119 個社團項目。名單變動時請依官方頁面更新此檔。

揪團提供讀書學習、運動健身、語言交流、興趣交流、美食探索、戶外活動、校園生活及志工服務 8 種類別。發起人自行設定活動人數上限，系統不設固定最高值；審核加入時，發起人可查看申請者的虛擬頭貼、匿名暱稱、科系、年級及興趣。

課程可在個人資料與搜尋頁開啟挑選器，依學院、通識課、體育課、系所及必修／選修分類，也可搜尋課名、班別、教師與時段並複選。課程清單讀取 [NCU Course Finder 公開課程資料](https://ncucf-data.s3.amazonaws.com/data/dynamic/all.json)，附離線示範清單備援；這是配對資料選擇器，不會執行正式選課。

- [中央大學官方教學單位／系所導覽](https://www.ncu.edu.tw/p/17-1000.php?Lang=zh-tw)
- [中央大學課外活動組社團總覽](https://club.adm.ncu.edu.tw/clubs)
- [NCU Course Finder（課程挑選介面參考）](https://github.com/zetaraku/NCU-Course-Finder-v6)

## GitHub Pages

`main` 分支更新時，`.github/workflows/deploy-pages.yml` 會自動部署靜態前端。部署完成後網址為 `https://yunyun22-bit.github.io/12-7/`。

首次部署前，請在 repository 的 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。官方部署流程需要先將 Pages 發佈來源設為 GitHub Actions。

## Firebase 後端：Google 登入與學生信箱驗證

Firebase 設定檔與 Functions 已加入專案。Google 帳號是登入身分，可使用個人 Gmail；學校信箱只用來確認學生資格，不會取代 Google 登入帳號。學生驗證預設只接受 `@g.ncu.edu.tw`，由 Functions 的 `STUDENT_EMAIL_DOMAINS` 參數管理。

Firebase 專案 `ncu-campus-friends-20261211` 已連接至 Web app，Google Provider 已啟用。Firestore Standard 預設資料庫已建立於 `asia-east1`，並以正式版安全規則啟動。網站的 Firebase 公開設定在 `src/firebase/firebase-config.js`，部署目標在 `.firebaserc`；這些不是伺服器密鑰，不要將 SMTP 密碼或 Admin SDK 金鑰放進前端。

GitHub Pages 的 OAuth 授權網域 `yunyun22-bit.github.io` 已加入 Firebase **Authentication → Settings → Authorized domains**。Google 登入 provider 不限學校網域，因此可用個人 Gmail。

學校信箱驗證的 Functions 與郵件佇列尚未部署。Firebase Functions 和 Trigger Email 擴充功能需要 Blaze 計費方案，因此 Spark 免費方案下不會寄送真實驗證信。若要部署此流程：

1. 安裝 Firebase CLI、在 `functions/` 安裝相依套件，並建立 `functions/.env.<project-id>`：

   ```dotenv
   STUDENT_EMAIL_DOMAINS=g.ncu.edu.tw
   PUBLIC_APP_URL=https://yunyun22-bit.github.io/12-7/
   ```

2. 在 Firebase Extensions 安裝 **Trigger Email from Firestore**，指定 `mail` collection 並設定 SMTP 寄件服務。SMTP 憑證留在 Extension 的 Secret Manager；Functions 只建立郵件佇列文件。
3. 部署 Firestore rules 與 Functions：

   ```powershell
   firebase deploy --only firestore:rules,functions
   ```

驗證連結有效 30 分鐘、每分鐘最多寄送一次、每天最多寄送五次；同一學校信箱只可綁定一個 Google 帳號。連結使用一次性隨機 token，點擊後只更新 Firebase 使用者的學生驗證狀態，不修改其 Google 主信箱。Firestore rules 會拒絕前端直接讀寫驗證 token、信箱索引及郵件佇列。

此階段只有登入身分和學生驗證狀態接上 Firebase；個人資料、配對、訊息與活動仍是本機虛構資料。正式使用前還要遷移這些功能到 Firestore，並逐項設計存取規則。

## 檔案導覽

- `index.html`：應用程式入口。
- `styles.css`：介面設計系統與 RWD 樣式。
- `src/app.js`：頁面呈現、導覽與互動事件。
- `src/services/app-service.js`：前端功能規則與模擬服務。
- `src/data/data-access.js`：本機資料存取介面。
- `src/data/mock-data.js`：原型虛構資料。
- `src/data/campus-options.js`：可選學士科系與官方社團名錄快照。
- `src/data/course-catalog.js`：本機示範課程清單。
- `tests/functional.test.mjs`：功能規則驗收測試。
- `assets/ui-mockup.png`：系統模擬 UI 圖。

目前資料存在瀏覽器 `localStorage`，僅供原型試用。正式版須依規格書改接 Firebase Authentication、Cloud Firestore 及安全的學生信箱驗證服務。
