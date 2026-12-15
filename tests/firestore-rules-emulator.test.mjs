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

function reportCreateInputs(uid, email, payload) {
  const validProfileKeys = new Set(['nickname','major','year','age','gender','region','studentType','courses','dorm','clubs','availability','mbti','zodiac','interests','languages','personalityTags','appearanceTags','bloodType','religion','workField','city','hometown','avatar','avatarBg','onboardingComplete','onboardingVersion','theme','paused','privacy','privacyDefaultsVersion','tagSubcategories','customTagOptions','customLanguageOptions']);
  const validPrivacyScopes = new Set(['hidden','verified','friends']);
  const shortLimits = { nickname:20, major:80, year:20, gender:40, studentType:40, dorm:80, mbti:8, zodiac:12, religion:80, hometown:80, city:80, bloodType:8, region:80, workField:80 };
  const listLimits = { courses:100, clubs:80, availability:100, interests:80, languages:20, personalityTags:60, appearanceTags:60 };
  const report = [
    { condition: 'email_verified claim', result: true },
    { condition: '@g.ncu.edu.tw email regex', result: /^[A-Za-z0-9._%+-]+@g\.ncu\.edu\.tw$/.test(email) },
    { condition: 'bannedEmails document absent', result: true },
    { condition: 'auth.uid equals path uid', result: payload.uid === uid },
    { condition: 'top-level keys hasOnly', result: Object.keys(payload).every((key) => ['uid','email','profile','theme','notifications','completion','discovery','createdAt','lastActiveAt','termsAcceptedAt'].includes(key)) },
    { condition: 'uid equals document path', result: payload.uid === uid },
    { condition: 'email equals token email and <=120 chars', result: payload.email === email && payload.email.length <= 120 },
    { condition: 'profile keys hasOnly', result: Object.keys(payload.profile).every((key) => validProfileKeys.has(key)) },
    { condition: 'profile string lengths', result: Object.entries(shortLimits).every(([key, max]) => !(key in payload.profile) || (typeof payload.profile[key] === 'string' && payload.profile[key].length <= max)) },
    { condition: 'profile list lengths', result: Object.entries(listLimits).every(([key, max]) => !(key in payload.profile) || (Array.isArray(payload.profile[key]) && payload.profile[key].length <= max)) },
    { condition: 'avatar role and background', result: ['cat','dog','bear','rabbit','bat','angel','person','person-alt'].includes(payload.profile.avatar) && /^#[0-9A-Fa-f]{6}$/.test(payload.profile.avatarBg) },
    { condition: 'privacy keys and values', result: Object.entries(payload.profile.privacy).every(([key, value]) => ['major','year','age','gender','region','studentType','courses','dorm','clubs','availability','mbti','zodiac','interests','languages','personalityTags','appearanceTags','bloodType','religion','workField','city','hometown'].includes(key) && validPrivacyScopes.has(value)) },
    { condition: 'theme enum', result: ['milk','forest','violet','blue','pink','dark'].includes(payload.theme) },
    { condition: 'notifications booleans', result: ['invitations','messages'].every((key) => typeof payload.notifications[key] === 'boolean') && Object.keys(payload.notifications).length === 2 },
    { condition: 'completion number 0..100', result: typeof payload.completion === 'number' && payload.completion >= 0 && payload.completion <= 100 },
    { condition: 'discovery lists <=300', result: ['dismissed','skippedToday','notInterested'].every((key) => Array.isArray(payload.discovery[key]) && payload.discovery[key].length <= 300) },
    { condition: 'termsAcceptedAt is Timestamp', result: payload.termsAcceptedAt instanceof Timestamp },
    { condition: 'createdAt and lastActiveAt share serverTimestamp transform', result: payload.createdAt === payload.lastActiveAt }
  ];
  console.table(report);
  return report;
}

test('actual first-login users create succeeds with the production document builder and serverTimestamp transforms', async () => {
  const uid = 'first-login-create-user';
  const email = 'student@g.ncu.edu.tw';
  const db = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const payload = firstLoginPayload(uid, email);

  const report = reportCreateInputs(uid, email, payload);
  assert.ok(report.every((item) => item.result), 'all client-verifiable create predicates should pass before emulator request');
  await assertSucceeds(setDoc(doc(db, 'users', uid), payload, { merge: true }));
  const saved = await assertSucceeds(getDoc(doc(db, 'users', uid)));
  assert.equal(saved.exists(), true);
  assert.equal(saved.data().uid, uid);
  assert.equal(saved.data().email, email);
  assert.equal(saved.data().termsAcceptedAt instanceof Timestamp, true);
  assert.equal(saved.data().createdAt instanceof Timestamp, true);
  assert.equal(saved.data().lastActiveAt instanceof Timestamp, true);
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
