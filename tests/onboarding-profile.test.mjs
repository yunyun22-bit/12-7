import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const authSource = readFileSync(new URL('../src/services/firebase-auth-service.js', import.meta.url), 'utf8');
const serviceSource = readFileSync(new URL('../src/services/app-service.js', import.meta.url), 'utf8');
const rulesSource = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');

class MemoryStorage {
  data = new Map();
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
}

globalThis.localStorage = new MemoryStorage();
globalThis.window = { dispatchEvent() {} };
globalThis.CustomEvent = class CustomEvent { constructor(type) { this.type = type; } };
const { service } = await import('../src/services/app-service.js');

test('first setup and later profile edits require every basic field', () => {
  const required = ['nickname','major','year','gender','zodiac','mbti','religion','education','hometown'];
  for (const field of required) {
    assert.ok(appSource.includes(`'${field}'`), `missing required field: ${field}`);
  }
  assert.match(appSource, /name="nickname"[^>]*required/);
  assert.match(appSource, /name="year" required/);
  assert.match(appSource, /name="gender" required/);
  assert.match(appSource, /function validateOnboardingStep\(\)[\s\S]*?const missing = \['nickname','major','year','gender','zodiac','mbti','religion','education','hometown'\]/);
  assert.match(appSource, /const requiredFields = \['nickname','major','year','gender','zodiac','mbti','religion','education','hometown'\]/);
});

test('verified school email profile is saved to Firestore and restored on the same UID', () => {
  assert.match(authSource, /setDoc\(firestoreSdk\.doc\(db, 'userProfiles', user\.uid\), userProfile\)/);
  assert.match(authSource, /getDoc\(profileRef\)/);
  assert.match(serviceSource, /repository\.state\.session\?\.uid !== user\.uid/);
  assert.match(serviceSource, /savedProfile\?\.onboardingComplete === true && savedProfile\.onboardingVersion === 2/);

  const defaultNickname = service.state().profile.nickname;
  service.state().activeView = 'personal';
  service.setFirebaseSession({
    user: { uid: 'first-user', email: 'first@gmail.com' },
    status: { verified: true, onboardingProfile: { onboardingComplete: true, onboardingVersion: 2, nickname: '回訪者測試' } }
  });
  assert.equal(service.state().profile.nickname, '回訪者測試');
  assert.equal(service.state().activeView, 'explore');

  service.state().activeView = 'messages';
  service.setFirebaseSession({ user: { uid: 'second-user', email: 'second@gmail.com' }, status: { verified: true } });
  assert.equal(service.state().profile.nickname, defaultNickname);
  assert.equal(service.state().activeView, 'explore');
});

test('school email link is the direct sign-in provider', () => {
  assert.match(authSource, /sendSignInLinkToEmail\(auth, email/);
  assert.match(authSource, /signInWithEmailLink\(auth, email, currentUrl\)/);
  assert.match(authSource, /function isSchoolEmailUser\(user\)/);
  assert.doesNotMatch(authSource, /GoogleAuthProvider|studentEmailVerificationChallenges|studentEmailClaims/);
  assert.match(appSource, /id="school-email-login-form"/);
  assert.doesNotMatch(appSource, /data-action="google-login"|id="verify-form"/);
  assert.match(rulesSource, /request\.auth\.token\.firebase\.sign_in_provider == 'password'/);
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /allow create, update: if isSchoolEmailOwner\(uid\)/);
  assert.doesNotMatch(rulesSource, /isGoogleOwner|isVerifiedGoogleOwner/);
});
