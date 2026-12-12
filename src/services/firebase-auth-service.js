import { firebaseConfig, firebaseConfigured } from '../firebase/firebase-config.js';

const SDK_VERSION = '12.0.0';
const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;
const STUDENT_EMAIL_STORAGE_KEY = 'campus-friends-student-verification-email';
const STUDENT_EMAIL_PATTERN = /^[^\s@]+@g\.ncu\.edu\.tw$/i;

function normalizeStudentEmail(value) {
  if (typeof value !== 'string') throw new Error('請輸入中央大學學生信箱。');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !STUDENT_EMAIL_PATTERN.test(email)) {
    throw new Error('請使用 @g.ncu.edu.tw 學生信箱。');
  }
  return email;
}

export function explainStudentVerificationError(error) {
  const code = String(error?.code || '');
  if (code === 'permission-denied' || code.endsWith('/permission-denied')) {
    return new Error('這個學校信箱已綁定另一個 Google 帳號，請使用原本的 Google 帳號登入；如要改用新帳號，需先移轉信箱綁定。');
  }
  return error;
}

function isGoogleUser(user) {
  return Boolean(user?.providerData?.some((provider) => provider.providerId === 'google.com'));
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
        if (!isGoogleUser(user)) {
          await auth.signOut();
          onState(null);
          return;
        }
        try {
          const ref = firestoreSdk.doc(db, 'studentEmailVerificationChallenges', user.uid);
          const profileRef = firestoreSdk.doc(db, 'userProfiles', user.uid);
          const [snapshot, profileSnapshot] = await Promise.all([
            firestoreSdk.getDoc(ref),
            firestoreSdk.getDoc(profileRef)
          ]);
          const challenge = snapshot.exists() ? snapshot.data() : {};
          const verified = challenge.status === 'verified';
          onState({
            user,
            status: {
              verified,
              verifiedStudentEmail: verified ? challenge.verifiedStudentEmail : null,
              pendingStudentEmail: challenge.status === 'pending' ? challenge.pendingStudentEmail : null,
              onboardingProfile: profileSnapshot.exists() ? profileSnapshot.data() : null
            }
          });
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

    async saveOnboardingProfile(profile) {
      const { firestoreSdk } = await initialize();
      const user = auth.currentUser;
      if (!isGoogleUser(user)) throw new Error('請先使用 Google 帳號登入。');

      const challengeRef = firestoreSdk.doc(db, 'studentEmailVerificationChallenges', user.uid);
      const challenge = await firestoreSdk.getDoc(challengeRef);
      if (!challenge.exists() || challenge.data().status !== 'verified') {
        throw new Error('請先完成學校信箱驗證。');
      }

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

    async requestStudentEmailVerification(value) {
      const { authSdk, firestoreSdk } = await initialize();
      const user = auth.currentUser;
      if (!isGoogleUser(user)) throw new Error('請先使用 Google 帳號登入。');
      const email = normalizeStudentEmail(value);
      const challengeRef = firestoreSdk.doc(db, 'studentEmailVerificationChallenges', user.uid);
      const existing = await firestoreSdk.getDoc(challengeRef);
      const now = Date.now();

      if (existing.exists()) {
        const challenge = existing.data();
        if (challenge.status === 'verified') throw new Error('這個帳號已完成學生信箱驗證。');
        const lastSentAt = challenge.updatedAt?.toMillis?.() || 0;
        if (now - lastSentAt < 60_000) throw new Error('請稍候一分鐘再重新寄送驗證連結。');
        await firestoreSdk.updateDoc(challengeRef, {
          pendingStudentEmail: email,
          updatedAt: firestoreSdk.serverTimestamp()
        });
      } else {
        await firestoreSdk.setDoc(challengeRef, {
          uid: user.uid,
          status: 'pending',
          pendingStudentEmail: email,
          createdAt: firestoreSdk.serverTimestamp(),
          updatedAt: firestoreSdk.serverTimestamp()
        });
      }

      const continueUrl = new URL(window.location.pathname, window.location.origin);
      continueUrl.searchParams.set('studentVerification', '1');
      continueUrl.searchParams.set('uid', user.uid);
      await authSdk.sendSignInLinkToEmail(auth, email, {
        url: continueUrl.toString(),
        handleCodeInApp: true
      });
      window.localStorage.setItem(STUDENT_EMAIL_STORAGE_KEY, email);
      return { accepted: true, pendingStudentEmail: email };
    },

    async consumeStudentVerificationLink() {
      const { authSdk, firestoreSdk } = await initialize();
      const currentUrl = window.location.href;
      const url = new URL(currentUrl);
      if (url.searchParams.get('studentVerification') !== '1') return null;
      if (!authSdk.isSignInWithEmailLink(auth, currentUrl)) {
        throw new Error('這個驗證連結無效或已過期，請重新寄送。');
      }

      const uid = url.searchParams.get('uid') || '';
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error('驗證連結無效，請重新寄送。');

      let email = window.localStorage.getItem(STUDENT_EMAIL_STORAGE_KEY);
      if (!email) email = window.prompt('請輸入收到驗證連結的中央大學學生信箱。') || '';
      email = normalizeStudentEmail(email);

      try {
        const credential = await authSdk.signInWithEmailLink(auth, email, currentUrl);
        const verifiedEmail = String(credential.user.email || '').trim().toLowerCase();
        if (!credential.user.emailVerified || verifiedEmail !== email) {
          throw new Error('信箱驗證狀態不符，請重新寄送驗證連結。');
        }

        const challengeRef = firestoreSdk.doc(db, 'studentEmailVerificationChallenges', uid);
        const claimRef = firestoreSdk.doc(db, 'studentEmailClaims', email);
        const batch = firestoreSdk.writeBatch(db);
        batch.update(challengeRef, {
          status: 'verified',
          verifiedStudentEmail: email,
          verifiedAt: firestoreSdk.serverTimestamp()
        });
        batch.set(claimRef, {
          uid,
          challengeId: uid,
          verifiedAt: firestoreSdk.serverTimestamp()
        });
        await batch.commit();
        await auth.signOut();
        window.localStorage.removeItem(STUDENT_EMAIL_STORAGE_KEY);
        window.history.replaceState(window.history.state, '', window.location.pathname);
        return { verified: true, verifiedStudentEmail: email };
      } catch (error) {
        if (auth.currentUser && !isGoogleUser(auth.currentUser)) await auth.signOut();
        throw explainStudentVerificationError(error);
      }
    }
  };
}
