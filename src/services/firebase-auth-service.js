import { firebaseConfig, firebaseConfigured } from '../firebase/firebase-config.js';

const SDK_VERSION = '12.0.0';
const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;
const SCHOOL_EMAIL_STORAGE_KEY = 'campus-friends-school-login-email';
const STUDENT_EMAIL_PATTERN = /^[^\s@]+@g\.ncu\.edu\.tw$/i;

function normalizeStudentEmail(value) {
  if (typeof value !== 'string') throw new Error('請輸入中央大學學生信箱。');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !STUDENT_EMAIL_PATTERN.test(email)) {
    throw new Error('請使用 @g.ncu.edu.tw 學生信箱。');
  }
  return email;
}

function isSchoolEmailUser(user) {
  return Boolean(user?.emailVerified && STUDENT_EMAIL_PATTERN.test(String(user.email || '')) &&
    user.providerData?.some((provider) => provider.providerId === 'password'));
}

export function createFirebaseAuthService() {
  let sdkPromise;
  let auth;
  let db;

  async function initialize() {
    if (!firebaseConfigured) throw new Error('Firebase 尚未設定，請填入 Web app 設定值。');
    if (!sdkPromise) {
      sdkPromise = Promise.all([
        import(`${SDK_BASE}/firebase-app.js`),
        import(`${SDK_BASE}/firebase-auth.js`),
        import(`${SDK_BASE}/firebase-firestore.js`)
      ]).then(([appSdk, authSdk, firestoreSdk]) => {
        const app = appSdk.initializeApp(firebaseConfig);
        auth = authSdk.getAuth(app);
        db = firestoreSdk.getFirestore(app);
        return { authSdk, firestoreSdk };
      }).catch((error) => {
        sdkPromise = null;
        throw error;
      });
    }
    return sdkPromise;
  }

  return {
    configured: firebaseConfigured,

    async subscribe(onState) {
      const { authSdk, firestoreSdk } = await initialize();
      return authSdk.onAuthStateChanged(auth, async (user) => {
        if (!user) {
          onState(null);
          return;
        }
        if (!isSchoolEmailUser(user)) {
          await auth.signOut();
          onState(null);
          return;
        }
        try {
          const profileRef = firestoreSdk.doc(db, 'userProfiles', user.uid);
          const profileSnapshot = await firestoreSdk.getDoc(profileRef);
          onState({
            user,
            status: {
              verified: true,
              verifiedStudentEmail: user.email,
              onboardingProfile: profileSnapshot.exists() ? profileSnapshot.data() : null
            }
          });
        } catch (error) {
          onState({ user, status: null, error });
        }
      });
    },

    async requestSchoolEmailSignInLink(value) {
      const { authSdk } = await initialize();
      const email = normalizeStudentEmail(value);
      const continueUrl = new URL(window.location.pathname, window.location.origin);
      continueUrl.searchParams.set('schoolSignIn', '1');
      await authSdk.sendSignInLinkToEmail(auth, email, {
        url: continueUrl.toString(),
        handleCodeInApp: true
      });
      window.localStorage.setItem(SCHOOL_EMAIL_STORAGE_KEY, email);
      return { accepted: true, email };
    },

    async signOut() {
      await initialize();
      return auth.signOut();
    },

    async saveOnboardingProfile(profile) {
      const { firestoreSdk } = await initialize();
      const user = auth.currentUser;
      if (!isSchoolEmailUser(user)) throw new Error('請先使用中央大學學生信箱登入。');

      const nickname = String(profile.nickname || '').trim();
      const major = String(profile.major || '').trim();
      const year = String(profile.year || '').trim();
      const gender = String(profile.gender || '').trim();
      const zodiac = String(profile.zodiac || '').trim();
      const mbti = String(profile.mbti || '').trim();
      const religion = String(profile.religion || '').trim();
      const education = String(profile.education || '').trim();
      const hometown = String(profile.hometown || '').trim();
      if (!nickname || nickname.length > 20 || !major || major.length > 100 ||
          !['大一', '大二', '大三', '大四', '碩士班', '博士班'].includes(year) ||
          !gender || gender.length > 20 || !zodiac || zodiac.length > 20 ||
          !mbti || mbti.length > 20 || !religion || religion.length > 50 ||
          !education || education.length > 30 || !hometown || hometown.length > 30) {
        throw new Error('請完成所有基本資料欄位。');
      }

      const position = profile.accessoryPosition || {};
      const avatar = String(profile.avatar || '');
      const accessory = String(profile.accessory || '');
      if (!avatar || !accessory) throw new Error('請選擇一個角色與一個配件。');
      const userProfile = {
        onboardingComplete: true,
        onboardingVersion: 2,
        nickname,
        major,
        year,
        gender,
        zodiac,
        mbti,
        religion,
        education,
        hometown,
        avatar,
        accessory,
        accessoryPosition: {
          x: Number(position.x ?? 50),
          y: Number(position.y ?? 22)
        },
        accessorySize: Number(profile.accessorySize ?? 20),
        updatedAt: firestoreSdk.serverTimestamp()
      };
      if (/^#[\da-f]{6}$/i.test(String(profile.avatarBg || ''))) {
        userProfile.avatarBg = String(profile.avatarBg);
      }

      await firestoreSdk.setDoc(firestoreSdk.doc(db, 'userProfiles', user.uid), userProfile);
      return userProfile;
    },

    async consumeSchoolEmailSignInLink() {
      const { authSdk } = await initialize();
      const currentUrl = window.location.href;
      if (!authSdk.isSignInWithEmailLink(auth, currentUrl)) return null;

      let email = window.localStorage.getItem(SCHOOL_EMAIL_STORAGE_KEY);
      if (!email) email = window.prompt('請輸入收到登入連結的中央大學學生信箱。') || '';
      email = normalizeStudentEmail(email);

      const credential = await authSdk.signInWithEmailLink(auth, email, currentUrl);
      if (!isSchoolEmailUser(credential.user)) {
        await auth.signOut();
        throw new Error('請使用 @g.ncu.edu.tw 中央大學學生信箱登入。');
      }
      window.localStorage.removeItem(SCHOOL_EMAIL_STORAGE_KEY);
      window.history.replaceState(window.history.state, '', window.location.pathname);
      return { signedIn: true, email };
    }
  };
}
