# NiceCU Firebase 設定（Spark）

`firebase-config.js` 已填入 NiceCU Web App config，網站會啟用 Firebase Authentication 與 Firestore。若 Firebase SDK 載入失敗，仍會退回示範模式。App Check site key 目前留空，因此 App Check 尚未啟用。

## Firebase 主控台逐步設定

1. 前往 [Firebase Console](https://console.firebase.google.com/) → **新增專案**，建立 NiceCU 專案。選擇 Spark 免費方案，不啟用 Analytics 也可以。
2. 專案左側 **建構 → Authentication → 開始使用 → Sign-in method**，啟用 **電子郵件/密碼**。不要啟用 Email link 或電話驗證。
3. Authentication → **Settings → Authorized domains**，加入 `yunyun22-bit.github.io`。
4. **建構 → Firestore Database → 建立資料庫**，選正式（Production）模式並選擇使用者主要所在區域。區域建立後不能變更。
5. Firestore → **規則**，將本專案根目錄 [firestore.rules](./firestore.rules) 全文貼入並按 **發布**。規則會檢查登入、已驗證的 `@g.ncu.edu.tw` 信箱及 `bannedEmails/{email}` 是否存在；前端不會讀取停權名單。一般使用者不能讀寫 `bannedEmails`；文件 ID 使用小寫學校信箱。
6. 專案設定（齒輪）→ **一般 → 您的應用程式 → 新增應用程式 → Web**。註冊 Web App 後複製 Firebase SDK config。將 `apiKey`、`authDomain`、`projectId`、`storageBucket`、`messagingSenderId`、`appId` 分別貼到根目錄 [firebase-config.js](./firebase-config.js#L4-L11) 相同欄位的引號內。這是前端公開設定，不要貼服務帳號金鑰、私鑰或密碼。
7. **App Check → Apps → Web app → Register**，選 reCAPTCHA v3。reCAPTCHA 管理頁允許網域填 `yunyun22-bit.github.io`，之後把產生的 **site key** 貼到 [firebase-config.js](./firebase-config.js#L13-L14) 的 `firebaseAppCheckSiteKey`。App Check 註冊後，先確認有效請求，再到 Firestore 的 App Check 頁面啟用 enforcement。site key 留空時 Firebase 仍會啟動，但不會初始化 App Check。
8. 回到網站強制重新整理。有效 config 且 SDK 載入成功時網站會切換 Firebase；若 config 缺漏或初始化失敗，仍留在示範模式。

## 驗證信收不到時

1. 註冊成功會呼叫 Firebase `sendEmailVerification`。重寄按鈕也會呼叫同一 API；初次寄送失敗時帳號會保留在未驗證狀態，驗證頁仍可重寄。畫面會顯示 Firebase 錯誤訊息和錯誤碼，重寄本機節流為每小時最多 3 次，超過時會顯示可重試時間。
2. Firebase Console → **Authentication → Settings → Authorized domains**，確認有 `yunyun22-bit.github.io`。寄信時回跳 URL 會使用目前網站網址，因此正式網站的網域必須在此清單。若看到 `auth/unauthorized-continue-uri` 或 `auth/invalid-continue-uri`，先檢查此處和部署網址。
3. Firebase Console → **Authentication → Templates → Email address verification**，確認驗證郵件範本啟用且內容保留驗證連結。可設定寄件者名稱與回覆地址。使用自訂寄件網域需要另外設定網域與 DNS，Spark 專案目前仍使用 Firebase 預設寄件網域。
4. 使用者應檢查收件匣、垃圾郵件、促銷郵件與學校信箱的隔離或過濾規則。學校郵件閘道可能攔截 Firebase 預設網域的郵件，可請校方確認隔離信件或允許 Firebase 寄件者。
5. 遇到 `auth/too-many-requests` 時依畫面提示稍後重試。請先查 Authentication 用量與錯誤碼，不要只憑「沒有收到」推定每日額度用完。

## 資料模型

- `users/{uid}`：私有完整資料，只允許本人讀取；學校信箱只在這裡。
- `publicProfiles/{uid}`：依公開範圍篩選的公開資料，不含 email。
- `friendProfiles/{uid}`：好友可見資料，只有本人和已配對好友可讀。
- `invitations/{uidPair}`、`chats/{uidPair}`、`chats/{uidPair}/messages/{id}`：邀請與配對聊天。
- `groups/{id}`、`groups/{id}/messages/{id}`：活動與活動群聊。
- `reports/{id}`、`blocks/{uid}`：檢舉與個人封鎖名單。
- 100 位模擬人物與範例活動留在前端種子資料並帶 `isMock`；不會寫到 Firestore。

GitHub Pages 不需要 Firebase Hosting。此原型不使用 Cloud Functions、Cloud Storage 或簡訊驗證。瀏覽器端節流僅是減少誤操作，不能取代伺服器端防濫用。

## 尚待主控台完成

- 專案、Email/Password、正式 Firestore 與安全規則已由使用者完成設定。
- 請將 repo 最新版 [firestore.rules](./firestore.rules) 全文重新發布。最新版包含 `/users/{uid}` 擁有者資料修復與邀請時雙向封鎖檢查；發布後再用兩個真人帳號驗收。
- App Check reCAPTCHA v3 site key 尚未提供；填入前不會啟用 App Check，請在啟用 enforcement 前先補上 site key。
- 用兩個已驗證學校信箱實際驗收邀請、聊天、活動和封鎖流程；本機沒有 Firebase Emulator 設定，Rules 尚待在 Firebase 主控台／Emulator 驗證後再公開使用。
- Spark 純前端無法安全執行完整的跨文件級聯刪除：刪除帳號會刪除本人文件、邀請、封鎖資料、本人訊息和聊天索引；聊天中由對方送出的訊息及活動子集合需要有管理權限的清理流程。若要完整遞迴刪除，需可信任後端或逐筆由管理員清理；本次架構不使用 Cloud Functions。
