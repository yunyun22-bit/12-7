import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initialState } from '../src/data/mock-data.js?v=nicecu-firebase-prototype-20261215';
import { buildPrivateUserDocument, privateProfileFieldNames } from '../src/firebase/private-user-document.js';

const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const repositorySource = await readFile(new URL('../src/firebase/firebase-repository.js', import.meta.url), 'utf8');
const clientSource = await readFile(new URL('../src/firebase/firebase-client.js', import.meta.url), 'utf8');
const appSource = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
const userRules = rules.slice(rules.indexOf('match /users/{uid}'), rules.indexOf('match /publicProfiles/{uid}'));
const scopes = new Set(['hidden', 'verified', 'friends']);
const themes = new Set(['milk', 'forest', 'violet', 'blue', 'pink', 'dark']);
const avatars = new Set(['cat', 'dog', 'bear', 'rabbit', 'bat', 'angel', 'person', 'person-alt']);
const userFields = new Set(['uid','email','profile','theme','notifications','completion','discovery','createdAt','lastActiveAt','termsAcceptedAt']);
const privacyFields = new Set(['major','year','age','gender','region','studentType','courses','dorm','clubs','availability','mbti','zodiac','interests','languages','personalityTags','appearanceTags','bloodType','religion','workField','city','hometown']);
const shortFields = { nickname:20, major:80, year:20, gender:40, studentType:40, dorm:80, mbti:8, zodiac:12, religion:80, hometown:80, city:80, bloodType:8, region:80, workField:80 };
const listFields = { courses:100, clubs:80, availability:100, interests:80, languages:20, personalityTags:60, appearanceTags:60 };
const profileFields = new Set(privateProfileFieldNames);

class TestTimestamp {
  constructor(value) { this.value = value; }
  toDate() { return new Date(this.value); }
}

function validShort(data, key, max) { return !(key in data) || (typeof data[key] === 'string' && data[key].length <= max); }
function validList(data, key, max) { return !(key in data) || (Array.isArray(data[key]) && data[key].length <= max); }
function validProfile(profile) {
  return Boolean(profile && typeof profile === 'object')
    && Object.keys(profile).every((key) => profileFields.has(key))
    && Object.entries(shortFields).every(([key, max]) => validShort(profile, key, max))
    && Object.entries(listFields).every(([key, max]) => validList(profile, key, max))
    && avatars.has(profile.avatar)
    && typeof profile.avatarBg === 'string' && /^#[0-9A-Fa-f]{6}$/.test(profile.avatarBg)
    && profile.privacy && typeof profile.privacy === 'object'
    && Object.keys(profile.privacy).every((key) => privacyFields.has(key) && scopes.has(profile.privacy[key]))
    && (!('theme' in profile) || themes.has(profile.theme))
    && (!('onboardingVersion' in profile) || (Number.isInteger(profile.onboardingVersion) && profile.onboardingVersion <= 10))
    && (!('privacyDefaultsVersion' in profile) || (Number.isInteger(profile.privacyDefaultsVersion) && profile.privacyDefaultsVersion <= 10))
    && (!('onboardingComplete' in profile) || typeof profile.onboardingComplete === 'boolean')
    && (!('paused' in profile) || typeof profile.paused === 'boolean')
    && (!('customLanguageOptions' in profile) || (Array.isArray(profile.customLanguageOptions) && profile.customLanguageOptions.length <= 20))
    && (!('tagSubcategories' in profile) || (profile.tagSubcategories && Object.keys(profile.tagSubcategories).length <= 30))
    && (!('customTagOptions' in profile) || (profile.customTagOptions && Object.keys(profile.customTagOptions).length <= 30));
}

function checkUsersWrite(data, { uid, token, banned = false, existing = null, requestTime }) {
  const failures = [];
  const canUse = token?.signedIn === true && token.email_verified === true
    && typeof token.email === 'string' && /^[A-Za-z0-9._%+-]+@g\.ncu\.edu\.tw$/.test(token.email)
    && !banned;
  if (!canUse) failures.push('canUseApp: signedIn/email_verified/schoolEmail/notBanned');
  if (Object.keys(data).some((key) => !userFields.has(key))) failures.push('top-level keys hasOnly');
  if (data.uid !== uid) failures.push('data.uid == path uid');
  if (data.email !== token?.email || typeof data.email !== 'string' || data.email.length > 120) failures.push('data.email == token email and length <= 120');
  if (!validProfile(data.profile)) failures.push('validProfile(data.profile)');
  if (!themes.has(data.theme)) failures.push('data.theme');
  if (!data.notifications || !['invitations','messages'].every((key) => typeof data.notifications[key] === 'boolean') || Object.keys(data.notifications).some((key) => !['invitations','messages'].includes(key))) failures.push('data.notifications');
  if (typeof data.completion !== 'number' || data.completion < 0 || data.completion > 100) failures.push('data.completion');
  if (!data.discovery || Object.keys(data.discovery).some((key) => !['dismissed','skippedToday','notInterested'].includes(key))) failures.push('data.discovery keys');
  for (const key of ['dismissed','skippedToday','notInterested']) if (!Array.isArray(data.discovery?.[key]) || data.discovery[key].length > 300) failures.push(`data.discovery.${key}`);
  for (const key of ['createdAt','lastActiveAt','termsAcceptedAt']) if (!(data[key] instanceof TestTimestamp)) failures.push(`data.${key} is timestamp`);
  if (existing) {
    if (existing.createdAt instanceof TestTimestamp) {
      if (data.createdAt.value !== existing.createdAt.value) failures.push('update preserves valid resource.createdAt');
    } else if (data.createdAt.value !== requestTime.value) failures.push('update repairs invalid resource.createdAt with request.time');
  } else if (data.createdAt.value !== requestTime.value || data.lastActiveAt.value !== requestTime.value) {
    failures.push('create server timestamps equal request.time');
  }
  return failures;
}

function payloadFor(uid, email, now) {
  const completionFields = ['avatar','nickname','major','year','courses','availability','clubs','interests','personalityTags','appearanceTags','languages','gender','zodiac','mbti','religion','hometown'];
  const completion = Math.round(completionFields.filter((key) => Array.isArray(initialState.profile[key])
    ? initialState.profile[key].length > 0
    : Boolean(String(initialState.profile[key] || '').trim())).length / completionFields.length * 100);
  return buildPrivateUserDocument({
    uid,
    email,
    profile: initialState.profile,
    theme: initialState.theme,
    notifications: { invitations: true, messages: true },
    completion,
    discovery: { dismissed: initialState.dismissed.slice(0, 300), skippedToday: initialState.skippedToday.slice(-300), notInterested: initialState.notInterested.slice(-300) },
    termsAcceptedAt: new TestTimestamp('2026-12-15T00:00:00.000Z'),
    createdAt: now,
    lastActiveAt: now
  });
}

test('the production users document builder satisfies the published create conditions for a new verified account', () => {
  const uid = 'verified-user-123';
  const email = 'student@g.ncu.edu.tw';
  const requestTime = new TestTimestamp('2026-12-15T00:00:00.000Z');
  const payload = payloadFor(uid, email, requestTime);
  const token = { signedIn: true, email_verified: true, email, uid };

  assert.deepEqual(checkUsersWrite(payload, { uid, token, requestTime }), []);
  assert.deepEqual(Object.keys(payload).sort(), ['completion','createdAt','discovery','email','lastActiveAt','notifications','profile','termsAcceptedAt','theme','uid'].sort());
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /schoolEmail\(request\.auth\.token\.email\)/);
  assert.match(rules, /!exists\(\/databases\/\$\(database\)\/documents\/bannedEmails\/\$\(email\)\)/);
  assert.match(rules, /request\.resource\.data\.createdAt == request\.time/);
  assert.match(rules, /request\.resource\.data\.lastActiveAt == request\.time/);
});

test('the users update rule permits safe repair of legacy documents with invalid creation timestamps', () => {
  const uid = 'verified-user-123';
  const email = 'student@g.ncu.edu.tw';
  const requestTime = new TestTimestamp('2026-12-15T00:00:00.000Z');
  const payload = payloadFor(uid, email, requestTime);
  const token = { signedIn: true, email_verified: true, email, uid };
  const legacy = { uid, email, createdAt: 'legacy-invalid-timestamp' };

  assert.notEqual(payload.createdAt.value, legacy.createdAt, 'old strict equality would reject this legacy record');
  assert.deepEqual(checkUsersWrite(payload, { uid, token, existing: legacy, requestTime }), []);
  assert.match(userRules, /resource\.data\.createdAt is timestamp[\s\S]*request\.resource\.data\.createdAt == request\.time/);
  assert.doesNotMatch(userRules, /request\.resource\.data\.email == resource\.data\.email/);
  assert.doesNotMatch(userRules, /request\.resource\.data\.uid == resource\.data\.uid/);
});

test('the same write is rejected when the token is unverified or the email is banned', () => {
  const uid = 'verified-user-123';
  const email = 'student@g.ncu.edu.tw';
  const requestTime = new TestTimestamp('2026-12-15T00:00:00.000Z');
  const payload = payloadFor(uid, email, requestTime);

  assert.notDeepEqual(checkUsersWrite(payload, { uid, token: { signedIn: true, email_verified: false, email, uid }, requestTime }), []);
  assert.notDeepEqual(checkUsersWrite(payload, { uid, token: { signedIn: true, email_verified: true, email, uid }, banned: true, requestTime }), []);
});

test('the production builder supplies all rule-required identity and timestamp fields', () => {
  const payload = payloadFor('verified-user-123', 'student@g.ncu.edu.tw', new TestTimestamp('2026-12-15T00:00:00.000Z'));
  for (const key of ['uid','email','profile','theme','notifications','completion','discovery','createdAt','lastActiveAt','termsAcceptedAt']) {
    assert.ok(key in payload, `required users field ${key} is present`);
  }
  assert.equal(payload.uid, 'verified-user-123');
  assert.equal(payload.email, 'student@g.ncu.edu.tw');
  assert.ok(payload.termsAcceptedAt instanceof TestTimestamp);
  assert.ok(payload.createdAt instanceof TestTimestamp);
  assert.ok(payload.lastActiveAt instanceof TestTimestamp);
});

test('verified account bootstrap reloads Auth before refreshing the claim and exposes both verification states', () => {
  assert.match(repositorySource, /authSdk\.reload\(user\)/);
  assert.match(repositorySource, /user\.getIdTokenResult\(true\)/);
  assert.match(repositorySource, /claims\?\.email_verified === true/);
  assert.match(appSource, /Auth emailVerified/);
  assert.match(appSource, /ID token email_verified/);
});

test('startup failures retain a collection-level stage and the deployed client cache key is refreshed', async () => {
  const indexSource = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(repositorySource, /initializationStep = `users\/\$\{user\.uid\}（讀取）`/);
  assert.match(repositorySource, /initializationStep = 'publicProfiles\/\*（探索查詢）'/);
  assert.match(repositorySource, /initializationStep = `blocks\/\$\{user\.uid\}（讀取）`/);
  assert.match(repositorySource, /await this\.loadInvitations\(\{ optional: true \}\)/);
  assert.match(repositorySource, /syncAcceptedInviteFriends\(\)/);
  assert.match(rules, /match \/chats\/\{chatId\} \{\s*allow get: if canUseApp\(\) && \(resource == null \|\| request\.auth\.uid in resource\.data\.participants\)/);
  assert.match(rules, /resource\.data\.status in \['skipped','withdrawn'\]/);
  assert.match(repositorySource, /this\.applyInvitationSnapshot\(direction, \{ docs: \[\] \}\)/);
  assert.match(repositorySource, /if \(!person \|\| person\.isMock/);
  assert.match(repositorySource, /error\.firebasePath \|\|= initializationStep/);
  assert.match(repositorySource, /this\.state\.friends\.find\(\(item\) => !item\.isMock && item\.id === chatDoc\.id\) \|\| \{ messages: \[\] \}/);
  assert.match(repositorySource, /collection\(db, 'chats', chatId, 'messages'\), orderBy\('createdAt'\), limitToLast\(100\)/);
  assert.match(indexSource, /nicecu-v1-1-6-direct-message-idempotency/);
  assert.match(appSource, /const APP_VERSION = '1\.1\.6'/);
});

test('verification email send and resend use the deployed page as an authorized continue URL', () => {
  assert.equal((repositorySource.match(/sendEmailVerification\(/g) || []).length, 2);
  assert.match(repositorySource, /sendEmailVerification\(credential\.user, this\.emailVerificationActionSettings\(\)\)/);
  assert.match(repositorySource, /sendEmailVerification\(auth\.currentUser, this\.emailVerificationActionSettings\(\)\)/);
  assert.match(repositorySource, /url: new URL\('\.\/', window\.location\.href\)\.href, handleCodeInApp: false/);
});

test('verification send failures retain the account, expose Firebase error codes, and keep a resend path visible', () => {
  const createAccountBody = repositorySource.slice(repositorySource.indexOf('async createAccount('), repositorySource.indexOf('  async login('));
  assert.doesNotMatch(createAccountBody, /deleteUser\(credential\.user\)/);
  assert.match(createAccountBody, /throw firebaseAuthOperationError\(error\)/);
  assert.match(repositorySource, /app\/rate-limit/);
  for (const code of ['auth/too-many-requests','auth/unauthorized-continue-uri','auth/invalid-continue-uri']) assert.ok(clientSource.includes(code), `human-readable mapping includes ${code}`);
  assert.match(appSource, /驗證信已寄出，請查收收件匣與垃圾郵件/);
  assert.match(appSource, /data-action="resend-verification-email"/);
  assert.match(appSource, /學校信箱可能會攔截 Firebase 預設寄件網域/);
});
