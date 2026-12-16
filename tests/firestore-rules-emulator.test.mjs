import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import * as firestoreSdk from 'firebase/firestore';
import { initialState } from '../src/data/mock-data.js?v=nicecu-firebase-prototype-20261215';
import { deleteUserFirestoreData } from '../src/firebase/account-cleanup.js';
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
  await assertFails(getDocs(query(collection(db, 'invitations'), limit(100))));
  await assertInitSucceeds('missing deterministic invitation document is readable as absent', getDoc(doc(db, 'invitations', `${uid}__unmatched-peer`)));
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

test('two real accounts can approve and reject reviewed activity applications with participant-only group chat', async () => {
  const aUid = 'review-host-a';
  const bUid = 'review-applicant-b';
  const cUid = 'review-applicant-c';
  const dUid = 'review-nonhost-applicant-d';
  const account = (uid) => testEnv.authenticatedContext(uid, { email: `${uid}@g.ncu.edu.tw`, email_verified: true }).firestore();
  const aDb = account(aUid);
  const bDb = account(bUid);
  const cDb = account(cUid);
  const dDb = account(dUid);
  const groupId = 'reviewed-activity-dual-account';
  const groupRef = doc(aDb, 'groups', groupId);
  await assertSucceeds(setDoc(groupRef, {
    title: '需審核活動', category: '讀書',
    startsAt: Timestamp.fromDate(new Date('2027-01-01T10:00:00.000Z')),
    endsAt: Timestamp.fromDate(new Date('2027-01-01T12:00:00.000Z')),
    place: '圖書館', description: '雙帳號規則測試', limit: 10, joinMode: 'approval', hostUid: aUid,
    participantUids: [aUid], waitlistUids: [], pendingUids: [], availabilityUids: [],
    status: 'open', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));

  const bGroupRef = doc(bDb, 'groups', groupId);
  await assertSucceeds(updateDoc(bGroupRef, { pendingUids: arrayUnion(bUid), updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(groupRef, {
    participantUids: arrayUnion(bUid), pendingUids: arrayRemove(bUid), updatedAt: serverTimestamp()
  }));
  const approved = (await assertSucceeds(getDoc(bGroupRef))).data();
  assert.deepEqual(new Set(approved.participantUids), new Set([aUid, bUid]));
  assert.deepEqual(approved.pendingUids, []);
  const bMessages = collection(bDb, 'groups', groupId, 'messages');
  await assertSucceeds(getDocs(bMessages));
  await assertSucceeds(setDoc(doc(bMessages, 'from-b'), {
    senderUid: bUid, content: '已進入群聊', createdAt: serverTimestamp()
  }));
  assert.equal((await assertSucceeds(getDocs(collection(aDb, 'groups', groupId, 'messages')))).size, 1);

  await assertSucceeds(updateDoc(doc(cDb, 'groups', groupId), { pendingUids: arrayUnion(cUid), updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(groupRef, { pendingUids: arrayRemove(cUid), updatedAt: serverTimestamp() }));
  assert.ok(!(await assertSucceeds(getDoc(doc(cDb, 'groups', groupId)))).data().participantUids.includes(cUid));

  await assertSucceeds(updateDoc(doc(dDb, 'groups', groupId), { pendingUids: arrayUnion(dUid), updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(bDb, 'groups', groupId), {
    participantUids: arrayUnion(dUid), pendingUids: arrayRemove(dUid), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(groupRef, { pendingUids: arrayRemove(dUid), updatedAt: serverTimestamp() }));

  await assertSucceeds(updateDoc(bGroupRef, { participantUids: arrayRemove(bUid), updatedAt: serverTimestamp() }));
  const afterExit = (await assertSucceeds(getDoc(groupRef))).data();
  assert.deepEqual(afterExit.participantUids, [aUid], 'participant exit immediately reduces canonical member count');
  await assertFails(getDocs(bMessages));
  await assertSucceeds(deleteDoc(doc(aDb, 'groups', groupId, 'messages', 'from-b')));
  await assertSucceeds(deleteDoc(groupRef));
  assert.equal((await assertSucceeds(getDoc(bGroupRef))).exists(), false, 'host cancellation deletes the activity document');
});

test('two real accounts can invite, accept, create a chat, exchange messages, withdraw, and enforce blocks', async () => {
  const aUid = 'two-account-a';
  const bUid = 'two-account-b';
  const cUid = 'two-account-c';
  const aEmail = 'two-a@g.ncu.edu.tw';
  const bEmail = 'two-b@g.ncu.edu.tw';
  const cEmail = 'two-c@g.ncu.edu.tw';
  const aDb = testEnv.authenticatedContext(aUid, { email: aEmail, email_verified: true }).firestore();
  const bDb = testEnv.authenticatedContext(bUid, { email: bEmail, email_verified: true }).firestore();
  const cDb = testEnv.authenticatedContext(cUid, { email: cEmail, email_verified: true }).firestore();
  const pairId = (left, right) => [left, right].sort().join('__');
  const profile = structuredClone(initialState.profile);

  for (const [uid, email] of [[aUid, aEmail], [bUid, bEmail], [cUid, cEmail]]) {
    const db = uid === aUid ? aDb : uid === bUid ? bDb : cDb;
    await assertSucceeds(setDoc(doc(db, 'users', uid), firstLoginPayload(uid, email)));
    await assertSucceeds(setDoc(doc(db, 'publicProfiles', uid), buildPublicProfileDocument({ uid, profile, lastActiveAt: serverTimestamp() })));
    await assertSucceeds(setDoc(doc(db, 'friendProfiles', uid), buildFriendProfileDocument({ uid, profile })));
    await assertSucceeds(setDoc(doc(db, 'blocks', uid), buildBlocksDocument({ uid, blockedUids: [], updatedAt: serverTimestamp() })));
  }

  const inviteId = pairId(aUid, bUid);
  const invitation = {
    fromUid: aUid, toUid: bUid, status: 'pending', recipientRead: false,
    fromNickname: 'A同學', fromAvatar: 'cat', fromMajor: '',
    toNickname: 'B同學', toAvatar: 'dog', toMajor: '',
    displayNickname: 'A同學', displayAvatar: 'cat', displayMajor: '',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  };
  await assertSucceeds(setDoc(doc(aDb, 'invitations', inviteId), invitation));
  const received = await assertSucceeds(getDoc(doc(bDb, 'invitations', inviteId)));
  assert.equal(received.data().fromUid, aUid);
  await assertSucceeds(updateDoc(doc(bDb, 'invitations', inviteId), { status: 'accepted', recipientRead: true, updatedAt: serverTimestamp() }));
  assert.equal((await assertSucceeds(getDoc(doc(aDb, 'chats', inviteId)))).exists(), false);
  assert.equal((await assertSucceeds(getDoc(doc(bDb, 'chats', inviteId)))).exists(), false);
  await assertSucceeds(setDoc(doc(bDb, 'chats', inviteId), {
    participants: [aUid, bUid].sort(), lastMessage: '', lastAt: serverTimestamp(), unreadByUid: { [aUid]: 0, [bUid]: 0 }
  }));
  assert.equal((await assertSucceeds(getDoc(doc(aDb, 'chats', inviteId)))).exists(), true);
  assert.equal((await assertSucceeds(getDoc(doc(bDb, 'chats', inviteId)))).exists(), true);
  await assertFails(updateDoc(doc(aDb, 'invitations', inviteId), { status: 'pending', recipientRead: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  assert.equal((await assertSucceeds(getDoc(doc(bDb, 'friendProfiles', aUid)))).exists(), true);
  assert.equal((await assertSucceeds(getDoc(doc(aDb, 'friendProfiles', bUid)))).exists(), true);

  const chatRef = doc(aDb, 'chats', inviteId);
  const bMessagesQuery = query(collection(bDb, 'chats', inviteId, 'messages'), orderBy('createdAt'), limitToLast(100));
  let stopBMessages;
  const bLiveReceive = new Promise((resolve, reject) => {
    stopBMessages = onSnapshot(bMessagesQuery, (snapshot) => {
      if (snapshot.size > 0) {
        stopBMessages();
        resolve(snapshot);
      }
    }, reject);
  });
  const aMessage = doc(collection(aDb, 'chats', inviteId, 'messages'), 'from-a');
  const aBatch = writeBatch(aDb);
  aBatch.set(aMessage, { senderUid: aUid, clientMessageId: 'client-from-a-1', content: '你好，B！', createdAt: serverTimestamp(), recalled: false });
  aBatch.update(chatRef, { lastMessage: '你好，B！', lastAt: serverTimestamp(), [`unreadByUid.${bUid}`]: 1, [`unreadByUid.${aUid}`]: 0 });
  await assertSucceeds(aBatch.commit());
  const liveMessagesForB = await bLiveReceive;
  assert.equal(liveMessagesForB.docs[0].data().content, '你好，B！', 'B receives A message through the ordered live query');
  assert.equal(liveMessagesForB.size, 1, 'A double-click results in one persisted message document');
  assert.equal((await assertSucceeds(getDoc(aMessage))).data().clientMessageId, 'client-from-a-1', 'refresh can reconcile the optimistic message by its client id');
  await assertFails(setDoc(aMessage, { senderUid: aUid, clientMessageId: 'client-from-a-1', content: '你好，B！', createdAt: serverTimestamp(), recalled: false }));
  assert.equal((await assertSucceeds(getDocs(bMessagesQuery))).size, 1, 'repeating the same client write cannot create a second message');
  const bChatRef = doc(bDb, 'chats', inviteId);
  const bMessage = doc(collection(bDb, 'chats', inviteId, 'messages'), 'from-b');
  const bBatch = writeBatch(bDb);
  bBatch.set(bMessage, { senderUid: bUid, content: '你好，A！', createdAt: serverTimestamp(), recalled: false });
  bBatch.update(bChatRef, { lastMessage: '你好，A！', lastAt: serverTimestamp(), [`unreadByUid.${aUid}`]: 1, [`unreadByUid.${bUid}`]: 0 });
  await assertSucceeds(bBatch.commit());
  const bConversationAfterReply = await assertSucceeds(getDocs(bMessagesQuery));
  assert.equal(bConversationAfterReply.size, 2, 'B conversation is nonempty and uses the same orderBy query as the client');
  assert.deepEqual(bConversationAfterReply.docs.map((message) => message.data().content), ['你好，B！', '你好，A！']);
  await assertSucceeds(updateDoc(doc(aDb, 'chats', inviteId, 'messages', 'from-a'), { content: '訊息已收回', recalled: true }));
  const refreshedHistory = await assertSucceeds(getDocs(bMessagesQuery));
  assert.equal(refreshedHistory.size, 2, 'messages remain available after a fresh read');
  assert.equal(refreshedHistory.docs.find((message) => message.id === 'from-a').data().recalled, true, 'peer sees sender recall');
  await assertFails(updateDoc(doc(bDb, 'chats', inviteId, 'messages', 'from-a'), { content: '偽造收回', recalled: true }));
  const staleMessage = doc(aDb, 'chats', inviteId, 'messages', 'older-than-five-minutes');
  await assertSucceeds(setDoc(staleMessage, { senderUid: aUid, content: '較早訊息', createdAt: Timestamp.fromDate(new Date(Date.now() - 6 * 60 * 1000)), recalled: false }));
  await assertFails(updateDoc(staleMessage, { content: '訊息已收回', recalled: true }));
  const nonFriendMessage = doc(collection(cDb, 'chats', inviteId, 'messages'), 'from-c');
  await assertFails(setDoc(nonFriendMessage, { senderUid: cUid, content: '未成為好友不可傳送', createdAt: serverTimestamp(), recalled: false }));

  const secondInviteId = pairId(aUid, cUid);
  const secondInvite = { ...invitation, toUid: cUid, toNickname: 'C同學', displayNickname: 'A同學' };
  await assertSucceeds(setDoc(doc(aDb, 'invitations', secondInviteId), secondInvite));
  await assertSucceeds(updateDoc(doc(aDb, 'invitations', secondInviteId), { status: 'withdrawn', recipientRead: false, updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(cDb, 'blocks', cUid), { blockedUids: [aUid], updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(aDb, 'invitations', secondInviteId), { ...secondInvite, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(aDb, 'invitations', pairId(aUid, 'unregistered-real-uid')), {
    ...invitation, toUid: 'unregistered-real-uid', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
});

test('unverified accounts and cross-UID writes are denied across all protected collections', async () => {
  const attackerUid = 'collection-access-attacker';
  const unverifiedUid = 'collection-access-unverified';
  const peerUid = 'collection-access-peer';
  const targetUid = 'collection-access-target';
  const attackerEmail = 'attacker@g.ncu.edu.tw';
  const unverifiedEmail = 'unverified@g.ncu.edu.tw';
  const now = Timestamp.fromDate(new Date('2026-12-15T10:00:00.000Z'));
  const makeInvitation = (fromUid, toUid, status = 'pending') => ({
    fromUid, toUid, status, recipientRead: status !== 'pending',
    fromNickname: '送出者', fromAvatar: 'cat', fromMajor: '物理學系',
    toNickname: '接收者', toAvatar: 'dog', toMajor: '數學系',
    displayNickname: '送出者', displayAvatar: 'cat', displayMajor: '物理學系',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  });
  const invitationId = (left, right) => [left, right].sort().join('__');
  const makeChat = (participants) => ({
    participants: [...participants].sort(), lastMessage: '', lastAt: serverTimestamp(),
    unreadByUid: Object.fromEntries(participants.map((uid) => [uid, 0]))
  });
  const makeGroup = (hostUid, participantUids = [hostUid]) => ({
    title: 'Emulator 測試活動', category: '讀書',
    startsAt: Timestamp.fromDate(new Date('2027-01-01T10:00:00.000Z')),
    endsAt: Timestamp.fromDate(new Date('2027-01-01T12:00:00.000Z')),
    place: '圖書館', description: '', limit: 10, joinMode: 'direct', hostUid,
    participantUids, waitlistUids: [], pendingUids: [], availabilityUids: [], status: 'open',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  });

  await testEnv.withSecurityRulesDisabled(async (context) => {
    const adminDb = context.firestore();
    for (const [uid, email] of [[attackerUid, attackerEmail], [unverifiedUid, unverifiedEmail], [peerUid, 'peer@g.ncu.edu.tw'], [targetUid, 'target@g.ncu.edu.tw']]) {
      await setDoc(doc(adminDb, 'users', uid), { uid, email });
    }
    const profile = structuredClone(initialState.profile);
    await setDoc(doc(adminDb, 'publicProfiles', peerUid), buildPublicProfileDocument({ uid: peerUid, profile, lastActiveAt: now }));
    await setDoc(doc(adminDb, 'blocks', peerUid), buildBlocksDocument({ uid: peerUid, blockedUids: [], updatedAt: now }));
    for (const [fromUid, toUid] of [[unverifiedUid, peerUid], [peerUid, targetUid]]) {
      await setDoc(doc(adminDb, 'invitations', invitationId(fromUid, toUid)), {
        ...makeInvitation(fromUid, toUid, 'accepted'), createdAt: now, updatedAt: now
      });
    }
    await setDoc(doc(adminDb, 'chats', invitationId(peerUid, targetUid)), makeChat([peerUid, targetUid]));
    await setDoc(doc(adminDb, 'groups', 'collection-access-existing-group'), makeGroup(peerUid));
  });

  const unverifiedDb = testEnv.authenticatedContext(unverifiedUid, { email: unverifiedEmail, email_verified: false }).firestore();
  const unverifiedProfile = firstLoginPayload(unverifiedUid, unverifiedEmail).profile;
  await assertFails(setDoc(doc(unverifiedDb, 'users', unverifiedUid), firstLoginPayload(unverifiedUid, unverifiedEmail)));
  await assertFails(setDoc(doc(unverifiedDb, 'publicProfiles', unverifiedUid), buildPublicProfileDocument({ uid: unverifiedUid, profile: unverifiedProfile, lastActiveAt: serverTimestamp() })));
  await assertFails(setDoc(doc(unverifiedDb, 'invitations', invitationId(unverifiedUid, peerUid)), makeInvitation(unverifiedUid, peerUid)));
  await assertFails(setDoc(doc(unverifiedDb, 'chats', invitationId(unverifiedUid, peerUid)), makeChat([unverifiedUid, peerUid])));
  await assertFails(setDoc(doc(unverifiedDb, 'groups', 'unverified-group'), makeGroup(unverifiedUid)));
  await assertFails(addDoc(collection(unverifiedDb, 'reports'), { reporterUid: unverifiedUid, targetUid: peerUid, reason: '其他', createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(unverifiedDb, 'blocks', unverifiedUid), buildBlocksDocument({ uid: unverifiedUid, blockedUids: [], updatedAt: serverTimestamp() })));

  const attackerDb = testEnv.authenticatedContext(attackerUid, { email: attackerEmail, email_verified: true }).firestore();
  const attackProfile = firstLoginPayload(attackerUid, attackerEmail).profile;
  await assertFails(setDoc(doc(attackerDb, 'publicProfiles', peerUid), buildPublicProfileDocument({ uid: attackerUid, profile: attackProfile, lastActiveAt: serverTimestamp() })));
  await assertFails(setDoc(doc(attackerDb, 'invitations', invitationId(peerUid, targetUid)), makeInvitation(peerUid, targetUid)));
  await assertFails(getDoc(doc(attackerDb, 'invitations', invitationId(peerUid, targetUid))));
  await assertFails(setDoc(doc(attackerDb, 'chats', invitationId(peerUid, targetUid)), makeChat([peerUid, targetUid])));
  await assertFails(getDoc(doc(attackerDb, 'chats', invitationId(peerUid, targetUid))));
  await assertFails(setDoc(doc(attackerDb, 'groups', 'attacker-hosted-as-peer'), makeGroup(peerUid)));
  await assertFails(addDoc(collection(attackerDb, 'reports'), { reporterUid: peerUid, targetUid: attackerUid, reason: '其他', createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(attackerDb, 'blocks', peerUid), buildBlocksDocument({ uid: peerUid, blockedUids: [attackerUid], updatedAt: serverTimestamp() })));
});

test('account cleanup deletes all pages of owned messages and account records without deleting peer messages', async () => {
  const uid = 'cleanup-emulator-user';
  const peerUid = 'cleanup-emulator-peer';
  const email = 'cleanup@g.ncu.edu.tw';
  const db = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const chatId = [uid, peerUid].sort().join('__');
  const hostGroupId = 'cleanup-hosted-group';
  const memberGroupId = 'cleanup-member-group';
  const now = Timestamp.fromDate(new Date('2026-12-15T10:00:00.000Z'));
  const groupRecord = (hostUid, participantUids) => ({
    title: '清理測試活動', category: '讀書',
    startsAt: Timestamp.fromDate(new Date('2027-01-01T10:00:00.000Z')),
    endsAt: Timestamp.fromDate(new Date('2027-01-01T12:00:00.000Z')),
    place: '圖書館', description: '', limit: 20, joinMode: 'direct', hostUid,
    participantUids, waitlistUids: [uid], pendingUids: [uid], availabilityUids: [uid],
    status: 'open', createdAt: now, updatedAt: now
  });
  const adminBatchSet = async (collectionRef, records) => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      for (let offset = 0; offset < records.length; offset += 450) {
        const batch = firestoreSdk.writeBatch(adminDb);
        records.slice(offset, offset + 450).forEach(([id, data]) => batch.set(doc(adminDb, collectionRef.path, id), data));
        await batch.commit();
      }
    });
  };

  await testEnv.withSecurityRulesDisabled(async (context) => {
    const adminDb = context.firestore();
    await setDoc(doc(adminDb, 'users', uid), firstLoginPayload(uid, email));
    await setDoc(doc(adminDb, 'publicProfiles', uid), buildPublicProfileDocument({ uid, profile: initialState.profile, lastActiveAt: now }));
    await setDoc(doc(adminDb, 'friendProfiles', uid), buildFriendProfileDocument({ uid, profile: initialState.profile }));
    await setDoc(doc(adminDb, 'blocks', uid), buildBlocksDocument({ uid, blockedUids: [peerUid], updatedAt: now }));
    await setDoc(doc(adminDb, 'users', peerUid), { uid: peerUid, email: 'peer@g.ncu.edu.tw' });
    await setDoc(doc(adminDb, 'invitations', `${uid}__cleanup-outgoing`), { fromUid: uid, toUid: peerUid });
    await setDoc(doc(adminDb, 'invitations', `cleanup-incoming__${uid}`), { fromUid: peerUid, toUid: uid });
    await setDoc(doc(adminDb, 'chats', chatId), { participants: [uid, peerUid].sort(), lastMessage: '', lastAt: now, unreadByUid: { [uid]: 0, [peerUid]: 0 } });
    await setDoc(doc(adminDb, 'groups', hostGroupId), groupRecord(uid, [uid]));
    await setDoc(doc(adminDb, 'groups', memberGroupId), groupRecord(peerUid, [uid, peerUid]));
  });

  const ownMessages = Array.from({ length: 405 }, (_, index) => [`own-${String(index).padStart(3, '0')}`, {
    senderUid: uid, content: `測試訊息 ${index}`, createdAt: now, recalled: false
  }]);
  ownMessages.push(...Array.from({ length: 2 }, (_, index) => [`peer-${index}`, {
    senderUid: peerUid, content: `同儕訊息 ${index}`, createdAt: now, recalled: false
  }]));
  await adminBatchSet(collection(db, 'chats', chatId, 'messages'), ownMessages);
  await adminBatchSet(collection(db, 'groups', memberGroupId, 'messages'), [
    ['member-own', { senderUid: uid, content: '本人群訊息', createdAt: now }],
    ['member-peer', { senderUid: peerUid, content: '其他成員訊息', createdAt: now }]
  ]);
  await adminBatchSet(collection(db, 'groups', hostGroupId, 'messages'), [
    ['host-own', { senderUid: uid, content: '發起人群訊息', createdAt: now }],
    ['host-peer', { senderUid: peerUid, content: '活動群組訊息', createdAt: now }]
  ]);

  await deleteUserFirestoreData(uid, { db, sdk: firestoreSdk });

  await testEnv.withSecurityRulesDisabled(async (context) => {
    const adminDb = context.firestore();
    for (const path of [`users/${uid}`, `publicProfiles/${uid}`, `friendProfiles/${uid}`, `blocks/${uid}`, `chats/${chatId}`, `groups/${hostGroupId}`]) {
      assert.equal((await getDoc(doc(adminDb, path))).exists(), false, `${path} was removed`);
    }
    const invitationRefs = await getDocs(query(collection(adminDb, 'invitations'), where('fromUid', '==', uid)));
    const incomingRefs = await getDocs(query(collection(adminDb, 'invitations'), where('toUid', '==', uid)));
    assert.equal(invitationRefs.size, 0);
    assert.equal(incomingRefs.size, 0);
    assert.equal((await getDocs(collection(adminDb, 'chats', chatId, 'messages'))).size, 2, 'peer-authored direct messages remain for administrative cleanup');
    assert.equal((await getDocs(collection(adminDb, 'groups', hostGroupId, 'messages'))).size, 0, 'hosted group messages were deleted with the hosted activity');
    assert.equal((await getDocs(collection(adminDb, 'groups', memberGroupId, 'messages'))).size, 1, 'peer-authored group messages remain');
    const memberGroup = (await getDoc(doc(adminDb, 'groups', memberGroupId))).data();
    for (const field of ['participantUids','waitlistUids','pendingUids','availabilityUids']) assert.ok(!memberGroup[field].includes(uid), `${field} no longer contains the deleted account`);
    const survivingOwnMessages = await getDocs(query(collection(adminDb, 'groups', memberGroupId, 'messages'), where('senderUid', '==', uid)));
    assert.equal(survivingOwnMessages.size, 0);
  });
});

test('Firestore rejects new group messages after the activity end time', async () => {
  const uid = 'expired-group-member';
  const email = 'expired@g.ncu.edu.tw';
  const groupId = 'expired-group-read-only';
  const db = testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'groups', groupId), {
      title: '已結束活動', category: '讀書',
      startsAt: Timestamp.fromDate(new Date('2020-12-14T10:00:00.000Z')),
      endsAt: Timestamp.fromDate(new Date('2020-12-14T12:00:00.000Z')),
      place: '圖書館', description: '', limit: 10, joinMode: 'direct', hostUid: 'expired-host',
      participantUids: [uid, 'expired-host'], waitlistUids: [], pendingUids: [], availabilityUids: [],
      status: 'open', createdAt: Timestamp.fromDate(new Date('2026-12-13T10:00:00.000Z')),
      updatedAt: Timestamp.fromDate(new Date('2020-12-13T10:00:00.000Z'))
    });
  });
  await assertFails(setDoc(doc(db, 'groups', groupId, 'messages', 'new-expired-message'), {
    senderUid: uid, content: '過期後的新訊息', createdAt: serverTimestamp()
  }));
});
