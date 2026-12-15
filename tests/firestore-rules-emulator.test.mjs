import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { addDoc, collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { initialState } from '../src/data/mock-data.js?v=nicecu-firebase-prototype-20261215';
import { buildPrivateUserDocument } from '../src/firebase/private-user-document.js';
import { buildBlocksDocument, buildFriendProfileDocument, buildPublicProfileDocument } from '../src/firebase/profile-documents.js';

const projectId = 'demo-nicecu-users-create';
const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const testEnv = await initializeTestEnvironment({ projectId, firestore: { rules } });
let productionCreateError = null;
let loginPublicCreateError = null;

after(async () => testEnv.cleanup());

async function assertInitSucceeds(label, operation) {
  try {
    return await assertSucceeds(operation);
  } catch (error) {
    console.error(`LOGIN_INITIALIZATION_FAILED: ${label}`, error);
    if (label === 'publicProfiles/{uid} create') loginPublicCreateError = error;
    throw error;
  }
}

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
  const requiredProfileKeys = ['nickname','avatar','avatarBg','privacy'];
  const listFields = ['courses','clubs','availability','interests','languages','personalityTags','appearanceTags'];
  const profile = payload.profile || {};
  const privacyEntries = Object.entries(profile.privacy || {});
  const report = [
    { condition: 'email_verified claim is boolean true', result: claims.email_verified === true },
    { condition: '@g.ncu.edu.tw email regex', result: /^[A-Za-z0-9._%+-]+@g\.ncu\.edu\.tw$/.test(email) },
    { condition: 'bannedEmails document absent', result: true },
    { condition: 'auth.uid equals path uid', result: payload.uid === uid },
    { condition: 'top-level keys hasOnly', result: Object.keys(payload).every((key) => ['uid','email','profile','theme','notifications','completion','discovery','createdAt','lastActiveAt','termsAcceptedAt'].includes(key)) },
    { condition: 'top-level required keys present', result: ['uid','email','profile','theme','notifications','completion','discovery','createdAt','lastActiveAt','termsAcceptedAt'].every((key) => key in payload) },
    { condition: 'email equals token email and <=120 chars', result: payload.email === email && payload.email.length <= 120 },
    { condition: 'profile keys hasOnly', result: Object.keys(profile).every((key) => validProfileKeys.has(key)) },
    { condition: 'profile required keys present', result: requiredProfileKeys.every((key) => key in profile) },
    { condition: 'profile.nickname is string', result: typeof profile.nickname === 'string' },
    ...listFields.map((key) => ({ condition: `profile.${key}: optional list`, result: !(key in profile) || Array.isArray(profile[key]) })),
    { condition: 'profile.avatar role and avatarBg hex color', result: ['cat','dog','bear','rabbit','bat','angel','person','person-alt'].includes(profile.avatar) && typeof profile.avatarBg === 'string' && /^#[0-9A-Fa-f]{6}$/.test(profile.avatarBg) },
    { condition: 'profile.privacy is a map with allowed keys', result: profile.privacy && typeof profile.privacy === 'object' && !Array.isArray(profile.privacy) && privacyEntries.every(([key]) => validPrivacyKeys.has(key)) },
    { condition: 'profile.theme enum (when present)', result: !('theme' in profile) || ['milk','forest','violet','blue','pink','dark'].includes(profile.theme) },
    { condition: 'profile booleans are booleans', result: (!('onboardingComplete' in profile) || typeof profile.onboardingComplete === 'boolean') && (!('paused' in profile) || typeof profile.paused === 'boolean') },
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

  const updatePayload = {
    ...payload,
    profile: { ...payload.profile, nickname: '小安' },
    createdAt: saved.data().createdAt,
    lastActiveAt: serverTimestamp()
  };
  await assertSucceeds(setDoc(doc(db, 'users', uid), updatePayload, { merge: true }));
  const updated = await assertSucceeds(getDoc(doc(db, 'users', uid)));
  assert.equal(updated.data().profile.nickname, '小安');
  assert.equal(updated.data().createdAt.isEqual(saved.data().createdAt), true);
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
  const publicPayload = buildPublicProfileDocument({ uid, profile: validPayload.profile, lastActiveAt: serverTimestamp() });
  const friendPayload = buildFriendProfileDocument({ uid, profile: validPayload.profile });
  await assertFails(setDoc(doc(unverifiedDb, 'publicProfiles', uid), publicPayload));
  await assertFails(setDoc(doc(unverifiedDb, 'friendProfiles', uid), friendPayload));
  await assertFails(setDoc(doc(unverifiedDb, 'blocks', uid), buildBlocksDocument({ uid, blockedUids: [], updatedAt: serverTimestamp() })));
  await assertFails(addDoc(collection(unverifiedDb, 'reports'), { reporterUid: uid, targetUid: 'peer', reason: '其他', createdAt: serverTimestamp() }));

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'bannedEmails', email), { reason: 'emulator test' });
  });
  const verifiedDb = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
  await assertFails(setDoc(doc(verifiedDb, 'users', uid), validPayload, { merge: true }));
});

test('a verified school user cannot create a users document at another uid path', async () => {
  const ownerUid = 'owner-user';
  const otherUid = 'other-user';
  const email = 'owner@g.ncu.edu.tw';
  const ownerDb = testEnv.authenticatedContext(ownerUid, { email, email_verified: true }).firestore();
  const payloadForOther = firstLoginPayload(ownerUid, email);
  const profileForOther = payloadForOther.profile;

  await assertFails(setDoc(doc(ownerDb, 'users', otherUid), payloadForOther, { merge: true }));
  await assertFails(setDoc(doc(ownerDb, 'publicProfiles', otherUid), buildPublicProfileDocument({ uid: ownerUid, profile: profileForOther, lastActiveAt: serverTimestamp() })));
  await assertFails(setDoc(doc(ownerDb, 'friendProfiles', otherUid), buildFriendProfileDocument({ uid: ownerUid, profile: profileForOther })));
  await assertFails(setDoc(doc(ownerDb, 'blocks', otherUid), buildBlocksDocument({ uid: otherUid, blockedUids: [], updatedAt: serverTimestamp() })));
});

test('first-login initialization writes users, publicProfiles, friendProfiles and blocks and completes startup reads', async () => {
  const uid = 'full-login-init-user';
  const email = 'init@g.ncu.edu.tw';
  const db = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const profile = structuredClone(initialState.profile);
  profile.nickname = '小安';
  const userPayload = firstLoginPayload(uid, email, { profile });

  await assertInitSucceeds('users/{uid} get before create', getDoc(doc(db, 'users', uid)));
  await assertInitSucceeds('blocks/{uid} get before create', getDoc(doc(db, 'blocks', uid)));
  await assertInitSucceeds('publicProfiles collection query', getDocs(query(collection(db, 'publicProfiles'), orderBy('nickname'), limit(24))));
  await assertInitSucceeds('groups collection query', getDocs(query(collection(db, 'groups'), orderBy('startsAt'), limit(24))));
  await assertInitSucceeds('outgoing invitations query', getDocs(query(collection(db, 'invitations'), where('fromUid', '==', uid), limit(100))));
  await assertInitSucceeds('incoming invitations query', getDocs(query(collection(db, 'invitations'), where('toUid', '==', uid), limit(100))));
  await assertInitSucceeds('chats collection query', getDocs(query(collection(db, 'chats'), where('participants', 'array-contains', uid), limit(50))));

  await assertInitSucceeds('users/{uid} create', setDoc(doc(db, 'users', uid), userPayload, { merge: true }));
  const publicPayload = buildPublicProfileDocument({ uid, profile, lastActiveAt: serverTimestamp() });
  console.log('Public profile create payload (synthetic first-login profile):');
  console.dir(publicPayload, { depth: 10 });
  await assertInitSucceeds('publicProfiles/{uid} create', setDoc(doc(db, 'publicProfiles', uid), publicPayload, { merge: false }));
  const friendPayload = buildFriendProfileDocument({ uid, profile });
  await assertInitSucceeds('friendProfiles/{uid} create', setDoc(doc(db, 'friendProfiles', uid), friendPayload, { merge: false }));
  const blocksPayload = buildBlocksDocument({ uid, blockedUids: [], updatedAt: serverTimestamp() });
  await assertInitSucceeds('blocks/{uid} create', setDoc(doc(db, 'blocks', uid), blocksPayload, { merge: true }));

  await assertInitSucceeds('users/{uid} get after create', getDoc(doc(db, 'users', uid)));
  await assertInitSucceeds('publicProfiles/{uid} get after create', getDoc(doc(db, 'publicProfiles', uid)));
  await assertInitSucceeds('friendProfiles/{uid} get after create', getDoc(doc(db, 'friendProfiles', uid)));
  await assertInitSucceeds('blocks/{uid} get after create', getDoc(doc(db, 'blocks', uid)));
});

test('if publicProfiles create is denied, progressively identifies its failing rule condition', async () => {
  if (!loginPublicCreateError) {
    console.log('publicProfiles staged isolation skipped: full create rule accepted.');
    return;
  }
  const rootKeys = "['uid','isMock','privacy','nickname','major','year','gender','zodiac','mbti','religion','hometown','dorm','languages','courses','availability','clubs','interests','personalityTags','appearanceTags','avatar','avatarBg','studentType','city','lastActiveAt']";
  const steps = [
    ['owner gate', 'allow create: if isOwner(uid);'],
    ['top-level allowed-key whitelist', `allow create: if isOwner(uid) && request.resource.data.keys().hasOnly(${rootKeys});`],
    ['required keys', `allow create: if isOwner(uid) && request.resource.data.keys().hasOnly(${rootKeys}) && request.resource.data.keys().hasAll(['uid','isMock','privacy','nickname','avatar','avatarBg','lastActiveAt']);`],
    ['uid and isMock values', `allow create: if isOwner(uid) && request.resource.data.keys().hasOnly(${rootKeys}) && request.resource.data.keys().hasAll(['uid','isMock','privacy','nickname','avatar','avatarBg','lastActiveAt']) && request.resource.data.uid == uid && request.resource.data.isMock == false;`],
    ['nickname string and length', `allow create: if isOwner(uid) && request.resource.data.keys().hasOnly(${rootKeys}) && request.resource.data.keys().hasAll(['uid','isMock','privacy','nickname','avatar','avatarBg','lastActiveAt']) && request.resource.data.uid == uid && request.resource.data.isMock == false && request.resource.data.nickname is string && request.resource.data.nickname.size() <= 20;`],
    ['avatar role and background', `allow create: if isOwner(uid) && request.resource.data.keys().hasOnly(${rootKeys}) && request.resource.data.keys().hasAll(['uid','isMock','privacy','nickname','avatar','avatarBg','lastActiveAt']) && request.resource.data.uid == uid && request.resource.data.isMock == false && request.resource.data.nickname is string && request.resource.data.nickname.size() <= 20 && validAvatar(request.resource.data);`],
    ['privacy map whitelist', `allow create: if isOwner(uid) && request.resource.data.keys().hasOnly(${rootKeys}) && request.resource.data.keys().hasAll(['uid','isMock','privacy','nickname','avatar','avatarBg','lastActiveAt']) && request.resource.data.uid == uid && request.resource.data.isMock == false && request.resource.data.nickname is string && request.resource.data.nickname.size() <= 20 && validAvatar(request.resource.data) && validScopeMap(request.resource.data.privacy);`],
    ['lastActiveAt timestamp', `allow create: if isOwner(uid) && request.resource.data.keys().hasOnly(${rootKeys}) && request.resource.data.keys().hasAll(['uid','isMock','privacy','nickname','avatar','avatarBg','lastActiveAt']) && request.resource.data.uid == uid && request.resource.data.isMock == false && request.resource.data.nickname is string && request.resource.data.nickname.size() <= 20 && validAvatar(request.resource.data) && validScopeMap(request.resource.data.privacy) && request.resource.data.lastActiveAt is timestamp;`]
  ];
  const sourceRule = /allow create: if isOwner\(uid\) && validPublicProfile\(request\.resource\.data, uid\);/;
  const results = [];
  for (let index = 0; index < steps.length; index += 1) {
    const [condition, replacement] = steps[index];
    assert.match(rules, sourceRule, 'publicProfiles create rule changed; update diagnostic replacement');
    const variantRules = rules.replace(sourceRule, replacement);
    const env = await initializeTestEnvironment({ projectId: `demo-pub-${index}`, firestore: { rules: variantRules } });
    const uid = `pub-user-${index}`;
    const email = `pub${index}@g.ncu.edu.tw`;
    const db = env.authenticatedContext(uid, { email, email_verified: true }).firestore();
    const payload = buildPublicProfileDocument({ uid, profile: initialState.profile, lastActiveAt: serverTimestamp() });
    let accepted = false;
    let errorText = '';
    try {
      await setDoc(doc(db, 'publicProfiles', uid), payload);
      accepted = true;
    } catch (error) {
      errorText = `${error.code || 'unknown'}: ${error.message}`;
    } finally {
      await env.cleanup();
    }
    results.push({ condition, result: accepted ? 'PASS' : 'DENIED', error: errorText });
    if (!accepted) break;
  }
  console.table(results);
  console.log('PUBLIC_PROFILE_ISOLATION_RESULT:', JSON.stringify(results));
});

test('first post-login invitation, chat, group and report writes stay within the Rules expression limit', async () => {
  const uid = 'interaction-test-user';
  const peerUid = 'interaction-test-peer';
  const email = 'interaction@g.ncu.edu.tw';
  const db = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const chatId = [uid, peerUid].sort().join('__');

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'users', peerUid), { uid: peerUid, email: 'peer@g.ncu.edu.tw' });
  });

  const invitationId = [uid, peerUid].sort().join('__');
  const invitation = {
    fromUid: uid, toUid: peerUid, status: 'pending', recipientRead: false,
    fromNickname: '小安', fromAvatar: 'cat', fromMajor: '',
    toNickname: '小雨', toAvatar: 'dog', toMajor: '',
    displayNickname: '小安', displayAvatar: 'cat', displayMajor: '',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  };
  await assertInitSucceeds('invitations/{pairId} create', setDoc(doc(db, 'invitations', invitationId), invitation));
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'invitations', chatId), {
      ...invitation, status: 'accepted', recipientRead: true,
      createdAt: Timestamp.fromDate(new Date('2026-12-15T00:00:00.000Z')),
      updatedAt: Timestamp.fromDate(new Date('2026-12-15T00:00:00.000Z'))
    });
  });

  await assertInitSucceeds('chats/{pairId} create after accepted invitation', setDoc(doc(db, 'chats', chatId), {
    participants: [uid, peerUid].sort(), lastMessage: '', lastAt: serverTimestamp(),
    unreadByUid: { [uid]: 0, [peerUid]: 0 }
  }));
  await assertInitSucceeds('groups/{id} create', setDoc(doc(db, 'groups', 'expression-budget-group'), {
    title: '一起讀書', category: '讀書', startsAt: Timestamp.fromDate(new Date('2027-01-01T10:00:00.000Z')),
    endsAt: Timestamp.fromDate(new Date('2027-01-01T12:00:00.000Z')), place: '圖書館', description: '',
    limit: 5, joinMode: 'direct', hostUid: uid, participantUids: [uid], waitlistUids: [],
    pendingUids: [], availabilityUids: [], status: 'open', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertInitSucceeds('reports create', addDoc(collection(db, 'reports'), {
    reporterUid: uid, targetUid: peerUid, reason: '其他', createdAt: serverTimestamp()
  }));
});
