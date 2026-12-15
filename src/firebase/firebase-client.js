import { firebaseAppCheckSiteKey, firebaseConfig, hasFirebaseConfig } from '../../firebase-config.js';
export { firebaseAppCheckSiteKey };

export const schoolEmailPattern = /^[^\s@]+@g\.ncu\.edu\.tw$/i;
export const firebaseSetupError = 'Firebase 設定尚未完成；目前仍使用示範模式。';
// App Check is optional during initial Firebase rollout. When a site key is
// available it is initialized; its absence must not force demo mode.
export const firebaseConfigured = hasFirebaseConfig();
export let firebaseEnabled = false;
export let firebaseInitError = '';
export let firebaseClient = null;

if (firebaseConfigured) {
 try {
  const version = '11.10.0';
  const base = `https://www.gstatic.com/firebasejs/${version}`;
  const sdkPromises = [
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`)
  ];
  if (firebaseAppCheckSiteKey.trim()) sdkPromises.push(import(`${base}/firebase-app-check.js`));
  const [appSdk, authSdk, firestoreSdk, appCheckSdk] = await Promise.all(sdkPromises);
  const app = appSdk.initializeApp(firebaseConfig);
  const auth = authSdk.getAuth(app);
  const db = firestoreSdk.getFirestore(app);
  let appCheck = null;
  if (firebaseAppCheckSiteKey.trim()) {
    appCheck = appCheckSdk.initializeAppCheck(app, {
      provider: new appCheckSdk.ReCaptchaV3Provider(firebaseAppCheckSiteKey),
      isTokenAutoRefreshEnabled: true
    });
  }
  firebaseClient = { app, auth, db, authSdk, firestoreSdk, appCheck };
  firebaseEnabled = true;
 } catch (error) {
  firebaseInitError = error?.message || 'Firebase SDK 無法載入。';
 }
}

export function firebaseErrorMessage(error) {
  const code = String(error?.code || '');
  if (code === 'auth/email-already-in-use') return '此學校信箱已註冊，請直接登入或重設密碼。';
  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') return '信箱或密碼不正確。';
  if (code === 'auth/requires-recent-login') return 'Firebase 要求最近登入驗證。請重新輸入目前的學校信箱密碼後重試。';
  if (code === 'auth/weak-password') return '密碼至少需要 8 個字元。';
  if (code === 'auth/too-many-requests') return 'Firebase 暫時限制了驗證信寄送，請稍後再重試。';
  if (code === 'auth/unauthorized-continue-uri') return '驗證信回跳網址的網域尚未加入 Firebase Authentication 授權網域。';
  if (code === 'auth/invalid-continue-uri') return '驗證信回跳網址格式無效，請檢查網站網址設定。';
  if (code === 'auth/operation-not-allowed') return 'Firebase 尚未啟用電子郵件／密碼登入。';
  if (code === 'auth/invalid-email') return '學校信箱格式無效，請檢查後重試。';
  if (code === 'auth/quota-exceeded') return 'Firebase 暫時限制了驗證信寄送，請稍後再重試。';
  if (code === 'permission-denied' || code === 'firestore/permission-denied') return '此帳號無法使用，或目前沒有讀取資料的權限。';
  if (code === 'unavailable' || code === 'auth/network-request-failed') return '網路連線失敗，請檢查網路後重試。';
  return error?.message || 'Firebase 服務目前無法完成這項操作，請稍後重試。';
}

export function firebaseAuthOperationError(error) {
  const code = String(error?.code || 'unknown');
  const message = firebaseErrorMessage(error);
  return Object.assign(new Error(`${message}（錯誤碼：${code}）`), { code, cause: error });
}
