import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { initialState } from '../src/data/mock-data.js?v=nicecu-firebase-prototype-20261215';
import { buildPrivateUserDocument } from '../src/firebase/private-user-document.js';

const projectId = 'demo-nicecu-users-create';
const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const testEnv = await initializeTestEnvironment({ projectId, firestore: { rules } });
let productionCreateError = null;

after(async () => testEnv.cleanup());

function firstLoginPayload(uid, email, overrides = {}) {
  const profile = structuredClone(initialState.profile);
  const fields = ['avatar','nickname','major','year','courses','availability','clubs','interests','personalityTags','appearanceTags','languages','gender','zodiac','mbti','religion','hometown'];
  const completion = Math.round(fields.filter((key) => Array.isArray(profile[key])
    ? profile[key].length > 0
    : Boolean(String(profile[key] || '').trim())).length / fields.length * 100);
  const requestTime = serverTimestamp();
  return buildPrivateUserDocument({
    uid,
    email,
    profile,
    theme: initialState.theme || profile.theme || 'forest',
    notifications: { invitations: true, messages: true },
    completion,
    discovery: { dismissed: [], skippedToday: [], notInterested: [] },
    termsAcceptedAt: Timestamp.fromDate(new Date('2026-12-15T00:00:00.000Z')),
    createdAt: requestTime,
    lastActiveAt: requestTime,
    ...overrides
  });
}

function reportCreateInputs(uid, email, payload, claims) {
  const validProfileKeys = new Set(['nickname','major','year','age','gender','region','studentType','courses','dorm','clubs','availability','mbti','zodiac','interests','languages','personalityTags','appearanceTags','bloodType','religion','workField','city','hometown','avatar','avatarBg','onboardingComplete','onboardingVersion','theme','paused','privacy','privacyDefaultsVersion','tagSubcategories','customTagOptions','customLanguageOptions']);
  const validPrivacyKeys = new Set(['major','year','age','gender','region','studentType','courses','dorm','clubs','availability','mbti','zodiac','interests','languages','personalityTags','appearanceTags','bloodType','religion','workField','city','hometown']);
  const validPrivacyScopes = new Set(['hidden','verified','friends']);
  const shortLimits = { nickname:20, major:80, year:20, age:20, gender:40, studentType:40, dorm:80, mbti:8, zodiac:12, religion:80, hometown:80, city:80, bloodType:8, region:80, workField:80 };
  const listLimits = { courses:100, clubs:80, availability:100, interests:80, languages:20, personalityTags:60, appearanceTags:60 };
  const profile = payload.profile || {};
  const privacyEntries = Object.entries(profile.privacy || {});
  const report = [
    { condition: 'email_verified claim is boolean true', result: claims.email_verified === true },
    { condition: '@g.ncu.edu.tw email regex', result: /^[A-Za-z0-9._%+-]+@g\.ncu\.edu\.tw$/.test(email) },
    { condition: 'bannedEmails document absent', result: true },
    { condition: 'auth.uid equals path uid', result: payload.uid === uid },
    { condition: 'top-level keys hasOnly', result: Object.keys(payload).every((key) => ['uid','email','profile','theme','notifications','completion','discovery','createdAt','lastActiveAt','termsAcceptedAt'].includes(key)) },
    { condition: 'uid equals path uid', result: payload.uid === uid },
    { condition: 'email equals token email and <=120 chars', result: payload.email === email && payload.email.length <= 120 },
    { condition: 'profile keys hasOnly', result: Object.keys(profile).every((key) => validProfileKeys.has(key)) },
    ...Object.entries(shortLimits).map(([key, max]) => ({ condition: `profile.${key}: optional string <=${max}`, result: !(key in profile) || (typeof profile[key] === 'string' && profile[key].length <= max) })),
    ...Object.entries(listLimits).map(([key, max]) => ({ condition: `profile.${key}: optional list <=${max}`, result: !(key in profile) || (Array.isArray(profile[key]) && profile[key].length <= max) })),
    { condition: 'profile.avatar role and avatarBg hex color', result: ['cat','dog','bear','rabbit','bat','angel','person','person-alt'].includes(profile.avatar) && typeof profile.avatarBg === 'string' && /^#[0-9A-Fa-f]{6}$/.test(profile.avatarBg) },
    { condition: 'profile.privacy is a map with allowed keys', result: profile.privacy && typeof profile.privacy === 'object' && !Array.isArray(profile.privacy) && privacyEntries.every(([key]) => validPrivacyKeys.has(key)) },
    { condition: 'profile.privacy values are allowed scopes', result: privacyEntries.every(([, value]) => validPrivacyScopes.has(value)) },
    { condition: 'profile.theme enum (when present)', result: !('theme' in profile) || ['milk','forest','violet','blue','pink','dark'].includes(profile.theme) },
    { condition: 'profile version fields are bounded integers', result: (!('onboardingVersion' in profile) || (Number.isInteger(profile.onboardingVersion) && profile.onboardingVersion <= 10)) && (!('privacyDefaultsVersion' in profile) || (Number.isInteger(profile.privacyDefaultsVersion) && profile.privacyDefaultsVersion <= 10)) },
    { condition: 'profile booleans are booleans', result: (!('onboardingComplete' in profile) || typeof profile.onboardingComplete === 'boolean') && (!('paused' in profile) || typeof profile.paused === 'boolean') },
    { condition: 'profile custom option maps/lists have allowed shape', result: (!('customLanguageOptions' in profile) || (Array.isArray(profile.customLanguageOptions) && profile.customLanguageOptions.length <= 20)) && (!('tagSubcategories' in profile) || (profile.tagSubcategories && typeof profile.tagSubcategories === 'object' && !Array.isArray(profile.tagSubcategories) && Object.keys(profile.tagSubcategories).length <= 30)) && (!('customTagOptions' in profile) || (profile.customTagOptions && typeof profile.customTagOptions === 'object' && !Array.isArray(profile.customTagOptions) && Object.keys(profile.customTagOptions).length <= 30)) },
    { condition: 'theme enum', result: ['milk','forest','violet','blue','pink','dark'].includes(payload.theme) },
    { condition: 'notifications exact keys and booleans', result: payload.notifications && Object.keys(payload.notifications).length === 2 && ['invitations','messages'].every((key) => typeof payload.notifications[key] === 'boolean') },
    { condition: 'completion number 0..100', result: typeof payload.completion === 'number' && payload.completion >= 0 && payload.completion <= 100 },
    { condition: 'discovery exact keys and lists <=300', result: payload.discovery && Object.keys(payload.discovery).every((key) => ['dismissed','skippedToday','notInterested'].includes(key)) && ['dismissed','skippedToday','notInterested'].every((key) => Array.isArray(payload.discovery[key]) && payload.discovery[key].length <= 300) },
    { condition: 'termsAcceptedAt is Timestamp', result: payload.termsAcceptedAt instanceof Timestamp },
    { condition: 'createdAt and lastActiveAt share serverTimestamp transform (emulator checks request.time)', result: payload.createdAt === payload.lastActiveAt }
  ];
  console.table(report);
  return report;
}

test('actual first-login users create succeeds with the production document builder and serverTimestamp transforms', async () => {
  const uid = 'first-login-create-user';
  const email = 'student@g.ncu.edu.tw';
  const db = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const payload = firstLoginPayload(uid, email);

  const report = reportCreateInputs(uid, email, payload, { email_verified: true });
  console.log('Full synthetic first-login payload from the production builder (no password):');
  console.dir(payload, { depth: 10 });
  assert.ok(report.every((item) => item.result), 'all client-verifiable create predicates should pass before emulator request');
  try {
    await assertSucceeds(setDoc(doc(db, 'users', uid), payload, { merge: true }));
  } catch (error) {
    productionCreateError = error;
    console.error('Production users/create failed in emulator; running staged rule isolation next.', error);
    throw error;
  }
  const saved = await assertSucceeds(getDoc(doc(db, 'users', uid)));
  assert.equal(saved.exists(), true);
  assert.equal(saved.data().uid, uid);
  assert.equal(saved.data().email, email);
  assert.equal(saved.data().termsAcceptedAt instanceof Timestamp, true);
  assert.equal(saved.data().createdAt instanceof Timestamp, true);
  assert.equal(saved.data().lastActiveAt instanceof Timestamp, true);
});

test('if production create is denied, progressively isolates the users create condition in Rules Emulator', async () => {
  if (!productionCreateError) {
    console.log('Staged isolation skipped: the exact production create rule accepted the builder payload.');
    return;
  }

  const sourceRule = /allow create: if isOwner\(uid\) && validPrivateUser\(request\.resource\.data, uid\)\s*&& request\.resource\.data\.createdAt == request\.time\s*&& request\.resource\.data\.lastActiveAt == request\.time;/;
  const stages = [
    ['owner gate only (auth, verified school email, not banned, same uid)', 'allow create: if isOwner(uid);'],
    ['owner gate + complete validPrivateUser schema', 'allow create: if isOwner(uid) && validPrivateUser(request.resource.data, uid);'],
    ['schema + createdAt == request.time', 'allow create: if isOwner(uid) && validPrivateUser(request.resource.data, uid) && request.resource.data.createdAt == request.time;'],
    ['full create rule + lastActiveAt == request.time', 'allow create: if isOwner(uid) && validPrivateUser(request.resource.data, uid) && request.resource.data.createdAt == request.time && request.resource.data.lastActiveAt == request.time;']
  ];
  const results = [];

  for (let index = 0; index < stages.length; index += 1) {
    const [condition, replacement] = stages[index];
    assert.match(rules, sourceRule, 'users create rule changed; update the staged diagnostic replacement before relying on it');
    const variantRules = rules.replace(sourceRule, replacement);
    const variantProjectId = `${projectId}-isolate-${index}`;
    const variantEnv = await initializeTestEnvironment({ projectId: variantProjectId, firestore: { rules: variantRules } });
    const uid = `isolation-user-${index}`;
    const email = `isolation${index}@g.ncu.edu.tw`;
    const db = variantEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
    const payload = firstLoginPayload(uid, email);
    let accepted = false;
    let errorText = '';
    try {
      await setDoc(doc(db, 'users', uid), payload, { merge: true });
      accepted = true;
    } catch (error) {
      errorText = `${error.code || 'unknown'}: ${error.message}`;
    } finally {
      await variantEnv.cleanup();
    }
    results.push({ condition, result: accepted ? 'PASS' : 'DENIED', error: errorText });
    if (!accepted) break;
  }

  console.table(results);
  console.log('Staged create condition results:', JSON.stringify(results, null, 2));
  assert.ok(results.length > 0, 'staged Rules Emulator isolation should run after a denied production create');
});

test('users create rejects the exact first-login document when a required create condition is invalid', async () => {
  const uid = 'invalid-first-login-user';
  const email = 'student@g.ncu.edu.tw';
  const db = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();

  await assertFails(setDoc(doc(db, 'users', uid), { ...firstLoginPayload(uid, email), unexpectedField: true }, { merge: true }));
  await assertFails(setDoc(doc(db, 'users', uid), firstLoginPayload(uid, email, { termsAcceptedAt: 'not-a-timestamp' }), { merge: true }));
});

test('users create denies an unverified token and a banned school email', async () => {
  const uid = 'verified-check-user';
  const email = 'student@g.ncu.edu.tw';
  const validPayload = firstLoginPayload(uid, email);
  const unverifiedDb = testEnv.authenticatedContext(uid, { email, email_verified: false }).firestore();
  await assertFails(setDoc(doc(unverifiedDb, 'users', uid), validPayload, { merge: true }));

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'bannedEmails', email), { reason: 'emulator test' });
  });
  const verifiedDb = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
  await assertFails(setDoc(doc(verifiedDb, 'users', uid), validPayload, { merge: true }));
});
