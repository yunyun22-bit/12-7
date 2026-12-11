import { firebaseConfig, firebaseConfigured } from '../firebase/firebase-config.js';

const SDK_VERSION = '12.0.0';
const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

export function createFirebaseAuthService() {
  let sdkPromise;
  let auth;
  let functions;

  async function initialize() {
    if (!firebaseConfigured) throw new Error('Firebase 尚未設定，請填入 Web app 設定值。');
    if (!sdkPromise) {
      sdkPromise = Promise.all([
        import(`${SDK_BASE}/firebase-app.js`),
        import(`${SDK_BASE}/firebase-auth.js`),
        import(`${SDK_BASE}/firebase-functions.js`)
      ]).then(([appSdk, authSdk, functionsSdk]) => {
        const app = appSdk.initializeApp(firebaseConfig);
        auth = authSdk.getAuth(app);
        functions = functionsSdk.getFunctions(app, 'asia-east1');
        return { authSdk, functionsSdk };
      }).catch((error) => {
        sdkPromise = null;
        throw error;
      });
    }
    return sdkPromise;
  }

  async function call(name, data = {}) {
    const { functionsSdk } = await initialize();
    const callable = functionsSdk.httpsCallable(functions, name);
    const result = await callable(data);
    return result.data;
  }

  return {
    configured: firebaseConfigured,

    async subscribe(onState) {
      const { authSdk } = await initialize();
      return authSdk.onAuthStateChanged(auth, async (user) => {
        if (!user) {
          onState(null);
          return;
        }
        try {
          const status = await call('getStudentEmailVerificationStatus');
          onState({ user, status });
        } catch (error) {
          onState({ user, status: null, error });
        }
      });
    },

    async signInWithGoogle() {
      const { authSdk } = await initialize();
      const provider = new authSdk.GoogleAuthProvider();
      // Let users choose any Google account, including a personal Gmail account.
      provider.setCustomParameters({ prompt: 'select_account' });
      return authSdk.signInWithPopup(auth, provider);
    },

    async signOut() {
      await initialize();
      return auth.signOut();
    },

    requestStudentEmailVerification(email) {
      return call('requestStudentEmailVerification', { email });
    },

    async consumeStudentVerificationLink() {
      const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
      const token = new URLSearchParams(hash).get('student-verification');
      if (!token) return null;
      const result = await call('completeStudentEmailVerification', { token });
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
      return result;
    }
  };
}
