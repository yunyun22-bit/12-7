# NiceCU｜中央大學校園交友

版本：**v1.1.1**。本專案依據 [最終系統規格書](./最終系統規格書.md) 開發，使用原生 HTML、CSS 與 JavaScript ES Modules，部署於 GitHub Pages。Firebase Web App 已設定；正式模式使用 Firebase Authentication 與 Cloud Firestore。網站不是中央大學官方產品。

## 架構與資料

- **登入與信箱驗證：** Firebase Authentication Email/Password；僅接受 `@g.ncu.edu.tw`，完成信箱驗證後才能使用功能頁。
- **雲端資料：** Cloud Firestore 保存本人私有資料、公開／好友資料、邀請、聊天、揪團、封鎖與檢舉。存取由 repo 的 `firestore.rules` 限制。
- **示範資料：** 100 位虛構人物保留在前端種子資料並標記 `isMock`，不寫入 Firestore；沒有有效 Firebase 設定或 SDK 載入失敗時，網站保留本機示範模式。示範登入只檢查學校信箱格式，不連接 Firebase Auth 或寄送郵件；`MockRepository` 資料只存在記憶體，重新整理會回到初始示範資料，不提供資料持久化。
- **分頁與即時資料：** 探索及活動依頁面載入 Firestore 資料；搜尋每次顯示 24 位，使用「載入更多」查看後續結果。邀請、聊天等需要即時更新的資料以 Firestore snapshot 訂閱。
- **尚未啟用：** App Check site key 尚未填入，未啟用 App Check enforcement。原型沒有圖片上傳與 Cloud Storage。

## 本機執行

請勿直接以 `file://` 開啟 `index.html`。Windows 可執行專案根目錄的 `開啟原型.cmd`（需 Node.js），或在專案根目錄執行：

```powershell
node scripts/serve.mjs
```

再開啟 `http://localhost:4173`。正式模式所需的公開 Firebase Web config 位於 `firebase-config.js`；此檔不應加入密碼或服務帳號金鑰。

## 測試

```powershell
node --test tests/functional.test.mjs tests/onboarding-profile.test.mjs
```

這些測試使用 Node.js 內建測試執行器。靜態檢查及單元測試不取代 Firebase 主控台設定、規則發布狀態及線上操作驗收。

## 校園目錄

`src/data/campus-options.js` 保存科系與社團名錄快照。課程選擇器讀取公開課程資料並提供離線示範清單，僅供個人資料及共同點配對使用，不執行正式選課。

## GitHub Pages

`main` 分支更新時，`.github/workflows/deploy-pages.yml` 會自動部署至 [NiceCU](https://yunyun22-bit.github.io/12-7/)。部署成功後可在頁尾確認版本標示。

## 主要檔案

- `index.html`、`styles.css`：網站入口、介面與 RWD。
- `src/app.js`：畫面、導覽與互動事件。
- `src/services/app-service.js`：應用操作與業務規則。
- `src/firebase/firebase-repository.js`：Firebase Authentication／Firestore 資料層及即時訂閱。
- `src/data/data-access.js`：依 Firebase 設定選擇 Firebase 或示範 repository。
- `src/data/mock-data.js`：虛構人物、活動與初始示範狀態。
- `firebase-config.js`：公開 Firebase Web App 設定；不得放入私人服務憑證。
- `firestore.rules`：Firestore 權限規則，發布版須與 Firebase 主控台一致。
