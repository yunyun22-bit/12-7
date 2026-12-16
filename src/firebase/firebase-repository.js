import { initialState } from '../data/mock-data.js?v=nicecu-firebase-prototype-20261215';
import { firebaseClient, firebaseAuthOperationError, firebaseErrorMessage, schoolEmailPattern } from './firebase-client.js';
import { buildPrivateUserDocument, cleanPrivateProfile } from './private-user-document.js';
import { buildBlocksDocument, buildFriendProfileDocument, buildPublicProfileDocument } from './profile-documents.js';
import { deleteUserFirestoreData } from './account-cleanup.js';
import { deleteFirebaseAccount } from './account-deletion.js';
import { migrateProfileTags } from '../data/profile-tag-migration.js?v=profile-tag-taxonomy-20261215';

const { auth, authSdk, db, firestoreSdk } = firebaseClient;
const {
  arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, increment,
  limit, limitToLast, onSnapshot, orderBy, query, serverTimestamp, setDoc, startAfter,
  Timestamp, updateDoc, where, writeBatch
} = firestoreSdk;
const PAGE_SIZE = 24;
const LIST_MAX = 300;

function clone(value) { return structuredClone(value); }
function emit(name = 'appstatechange', detail = {}) { window.dispatchEvent(new CustomEvent(name, { detail })); }
function stableJson(value) { return JSON.stringify(value, (_key, item) => item instanceof Date ? item.toISOString() : item); }
function pairId(a, b) { return [a, b].sort().join('__'); }
function toIso(value) { return value?.toDate ? value.toDate().toISOString() : value instanceof Date ? value.toISOString() : value || ''; }
function mapProfileDoc(snapshot) { return snapshot.exists() ? { id: snapshot.id, uid: snapshot.id, isMock: false, ...snapshot.data() } : null; }
async function firestoreRequest(path, request) {
  try {
    return await request();
  } catch (error) {
    if (error && typeof error === 'object') error.firebasePath ||= path;
    throw error;
  }
}
function profileCompletion(profile) {
  const fields = ['avatar','nickname','major','year','courses','availability','clubs','interests','personalityTags','languages','gender','zodiac','mbti','religion','hometown'];
  const completed = fields.filter((key) => Array.isArray(profile[key]) ? profile[key].length > 0 : Boolean(String(profile[key] || '').trim())).length;
  return Math.round(completed / fields.length * 100);
}
function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const storeKey = `nicecu-rate-${key}`;
  const recent = (JSON.parse(sessionStorage.getItem(storeKey) || '[]')).filter((time) => now - time < windowMs);
  if (recent.length >= max) {
    const retryAfterMs = Math.max(0, windowMs - (now - recent[0]));
    throw Object.assign(new Error(`已達重寄上限，請約 ${Math.ceil(retryAfterMs / 60000)} 分鐘後再試。`), { code: 'app/rate-limit', retryAfterMs });
  }
  recent.push(now);
  sessionStorage.setItem(storeKey, JSON.stringify(recent));
}

export class FirebaseRepository {
  constructor() {
    this.state = clone(initialState);
    // Keep discovery seeds in Firebase mode, but never show demo interactions as real.
    this.state.requests = [];
    this.state.outgoingInvites = [];
    this.state.friends = [];
    this.state.selectedFriendId = null;
    this.state.candidates = this.state.candidates.map((person) => ({ ...person, isMock: true }));
    this.state.activities = this.state.activities.map((activity) => ({ ...activity, isMock: true }));
    this.state.firebaseStatus = 'connecting';
    this.state.firebaseError = '';
    this.state.firebaseEmailVerified = false;
    this.state.firebaseEmailVerifiedClaim = null;
    this.user = null;
    this.authEmailClaim = '';
    this.termsAcceptedAt = null;
    this.authUnsubscribe = null;
    this.globalUnsubscribes = [];
    this.viewUnsubscribes = [];
    this.chatUnsubscribe = null;
    this.groupMessageUnsubscribe = null;
    this.candidateCursor = null;
    this.groupCursor = null;
    this.hasMoreCandidates = true;
    this.hasMoreGroups = true;
    this.loadingCandidates = false;
    this.loadingGroups = false;
    this.writeQueue = Promise.resolve();
    this.persistedMessages = new Map();
    this.persistedRecalledMessages = new Map();
    this.persistedGroupMessages = new Map();
    this.groupMemberships = new Map();
    this.userDocExisted = false;
    this.createdAt = null;
    this.lastPrivateJson = '';
    this.lastPublicJson = '';
    this.lastFriendJson = '';
    this.watchedChatId = null;
    this.watchedGroupMessageId = null;
    this.groupMembershipSnapshots = { members: new Map(), host: new Map() };
    this.globalMembershipGroupIds = new Set();
    this.cancelledGroupIds = new Set();
    this.groupMembershipVersions = new Map();
    this.authUnsubscribe = authSdk.onAuthStateChanged(auth, (user) => this.handleAuthChange(user));
  }

  reportError(error, fallbackPath = 'Firebase 初始化') {
    const message = firebaseErrorMessage(error);
    const code = String(error?.code || 'unknown');
    const path = String(error?.firebasePath || fallbackPath);
    this.state.firebaseError = message;
    this.state.firebaseErrorCode = code;
    this.state.firebaseErrorPath = path;
    this.state.firebaseStatus = 'error';
    console.error('[NiceCU Firebase]', { code, path, message: error?.message || message });
    emit('firebaseerror', { message, code, path });
    emit();
  }

  async handleAuthChange(user) {
    this.user = user;
    this.stopAllListeners();
    if (!user) {
      const preservedCandidates = this.state.candidates.filter((person) => person.isMock);
      this.state = clone(initialState);
      this.state.candidates = preservedCandidates;
      this.state.requests = [];
      this.state.outgoingInvites = [];
      this.state.friends = [];
      this.state.activities = this.state.activities.map((activity) => ({ ...activity, isMock: true }));
      this.state.session = null;
      this.authEmailClaim = '';
      this.state.firebaseEmailVerified = false;
      this.state.firebaseEmailVerifiedClaim = null;
      this.termsAcceptedAt = null;
      this.state.firebaseStatus = 'ready';
      this.state.firebaseError = '';
      this.candidateCursor = null;
      this.groupCursor = null;
      this.hasMoreCandidates = true;
      this.hasMoreGroups = true;
      emit('firebaseauthchange');
      return;
    }

    const email = String(user.email || '').trim().toLowerCase();
    this.state.session = { email, verified: Boolean(user.emailVerified), uid: user.uid };
    this.state.firebaseEmailVerified = Boolean(user.emailVerified);
    this.state.firebaseEmailVerifiedClaim = null;
    this.state.firebaseError = '';
    this.state.firebaseErrorCode = '';
    this.state.firebaseErrorPath = '';
    this.state.firebaseWarnings = [];
    if (!schoolEmailPattern.test(email)) {
      await authSdk.signOut(auth);
      this.reportError(new Error('請只使用 @g.ncu.edu.tw 學校信箱。'));
      return;
    }
    let initializationStep = 'Firebase Authentication / user reload';
    try {
      await firestoreRequest('Firebase Authentication / user reload', () => authSdk.reload(user));
      user = auth.currentUser || user;
      this.user = user;
      const refreshedEmail = String(user.email || '').trim().toLowerCase();
      this.state.session = { email: refreshedEmail, verified: Boolean(user.emailVerified), uid: user.uid };
      this.state.firebaseEmailVerified = Boolean(user.emailVerified);
      if (!schoolEmailPattern.test(refreshedEmail)) {
        await authSdk.signOut(auth);
        throw new Error('請只使用 @g.ncu.edu.tw 學校信箱。');
      }
      if (!user.emailVerified) {
        this.state.firebaseStatus = 'ready';
        emit('firebaseauthchange');
        return;
      }

      this.state.firebaseStatus = 'loading';
      this.state.firebaseWarnings = [];
      emit('firebaseauthchange');
      // A verification link can update emailVerified after the current ID token
      // was issued. Refresh so Rules sees email_verified=true on first access.
      initializationStep = 'Firebase Authentication / ID token refresh';
      const tokenResult = await firestoreRequest('Firebase Authentication / ID token refresh', () => user.getIdTokenResult(true));
      this.authEmailClaim = String(tokenResult.claims?.email || user.email || '').trim();
      this.state.firebaseEmailVerifiedClaim = tokenResult.claims?.email_verified === true;
      if (tokenResult.claims?.email_verified !== true) {
        throw Object.assign(new Error('ID token 的 email_verified claim 仍為 false。'), { code: 'auth/email-not-verified', firebasePath: 'Firebase Authentication / claims.email_verified' });
      }
      initializationStep = `users/${user.uid}（讀取）`;
      await this.loadPrivateProfile(user);
      initializationStep = 'publicProfiles/*（探索查詢）';
      await this.loadCandidatePage(true);
      initializationStep = 'groups/*（活動查詢）';
      try {
        await this.loadGroupPage(true);
      } catch (error) {
        this.state.activities = this.state.activities.filter((activity) => activity.isMock);
        this.reportOptionalError(error, error?.firebasePath || 'groups/*（活動查詢）');
      }
      initializationStep = `blocks/${user.uid}（讀取）`;
      await this.loadBlocks();
      initializationStep = 'invitations/*（送出／收到邀請查詢）';
      await this.loadInvitations({ optional: true });
      initializationStep = 'chats/*（好友聊天查詢與 friendProfiles 讀取）';
      await this.loadChats({ optional: true });
      this.watchGlobalCollections();
      this.state.firebaseStatus = 'ready';
      this.state.firebaseError = '';
      initializationStep = `users/${user.uid}、publicProfiles/${user.uid}、friendProfiles/${user.uid}、blocks/${user.uid}、invitations/*、chats/*、groups/*（登入初始化寫入）`;
      await this.persistUserState();
      emit('firebaseauthchange');
    } catch (error) {
      if (error && typeof error === 'object') error.firebasePath ||= initializationStep;
      this.reportError(error, initializationStep);
      emit('firebaseauthchange');
    }
  }

  async loadPrivateProfile(user) {
    const ref = doc(db, 'users', user.uid);
    const snap = await firestoreRequest(`users/${user.uid}（讀取）`, () => getDoc(ref));
    this.userDocExisted = snap.exists();
    const raw = snap.data() || {};
    this.termsAcceptedAt = raw.termsAcceptedAt?.toDate ? raw.termsAcceptedAt : null;
    const acceptedAt = localStorage.getItem(`nicecu-terms:${user.uid}`);
    if (!this.termsAcceptedAt) {
      // Registration is only possible after accepting the terms. The Auth
      // account creation time is a durable fallback when localStorage is not
      // available on the device used to verify or first sign in.
      const acceptedAtDate = acceptedAt || user.metadata?.creationTime || new Date().toISOString();
      this.termsAcceptedAt = Timestamp.fromDate(new Date(acceptedAtDate));
    }
    this.createdAt = raw.createdAt?.toDate ? raw.createdAt : null;
    const saved = raw.profile || {};
    const mergedProfile = { ...this.state.profile, ...saved, privacy: { ...this.state.profile.privacy, ...(saved.privacy || {}) } };
    const migratedProfile = migrateProfileTags(mergedProfile);
    const profileTagsChanged = stableJson(migrateProfileTags(saved)) !== stableJson(saved);
    this.state.profile = migratedProfile;
    this.state.theme = raw.theme || this.state.profile.theme || this.state.theme;
    this.state.profile.theme = this.state.theme;
    this.state.profile.onboardingComplete = Boolean(this.state.profile.onboardingComplete);
    this.state.profile.notifications = { invitations: true, messages: true, ...(raw.notifications || this.state.profile.notifications || {}) };
    this.state.dismissed = raw.discovery?.dismissed || [];
    this.state.skippedToday = raw.discovery?.skippedToday || [];
    this.state.notInterested = raw.discovery?.notInterested || [];
    this.lastPrivateJson = profileTagsChanged ? '__profile-tags-migrated__' : stableJson({ profile: cleanPrivateProfile(this.state.profile), theme: this.state.theme, notifications: this.state.profile.notifications, completion: profileCompletion(this.state.profile), discovery: this.discoveryState() });
  }

  publicProfile(profile = this.state.profile) {
    return buildPublicProfileDocument({ uid: this.user.uid, profile, lastActiveAt: serverTimestamp() });
  }

  friendProfile(profile = this.state.profile) {
    return buildFriendProfileDocument({ uid: this.user.uid, profile });
  }

  discoveryState() {
    return {
      dismissed: (this.state.dismissed || []).slice(0, LIST_MAX),
      skippedToday: (this.state.skippedToday || []).slice(-LIST_MAX),
      notInterested: (this.state.notInterested || []).slice(-LIST_MAX)
    };
  }

  privateUserData() {
    const requestTime = serverTimestamp();
    return buildPrivateUserDocument({
      uid: this.user.uid,
      email: this.authEmailClaim || this.user.email,
      profile: this.state.profile,
      theme: this.state.theme || 'forest',
      notifications: { invitations: this.state.profile.notifications?.invitations !== false, messages: this.state.profile.notifications?.messages !== false },
      completion: profileCompletion(cleanPrivateProfile(this.state.profile)),
      discovery: this.discoveryState(),
      termsAcceptedAt: this.termsAcceptedAt,
      createdAt: this.createdAt || requestTime,
      lastActiveAt: requestTime
    });
  }

  async loadCandidatePage(reset = false) {
    if (!this.user || this.loadingCandidates) return;
    this.loadingCandidates = true;
    try {
      if (reset) {
        this.candidateCursor = null;
        this.hasMoreCandidates = true;
        this.state.candidates = this.state.candidates.filter((person) => person.isMock);
      }
      const base = collection(db, 'publicProfiles');
      const q = this.candidateCursor
        ? query(base, orderBy('nickname'), startAfter(this.candidateCursor), limit(PAGE_SIZE))
        : query(base, orderBy('nickname'), limit(PAGE_SIZE));
      const snapshot = await firestoreRequest('publicProfiles/*（探索查詢）', () => getDocs(q));
      if (snapshot.docs.length < PAGE_SIZE) this.hasMoreCandidates = false;
      this.candidateCursor = snapshot.docs.at(-1) || this.candidateCursor;
      const real = snapshot.docs.map(mapProfileDoc).filter((person) => person?.isMock === false && person.uid !== this.user.uid);
      const byId = new Map(this.state.candidates.filter((person) => person.isMock).map((person) => [person.id, person]));
      for (const person of this.state.candidates.filter((item) => !item.isMock)) byId.set(person.id, person);
      for (const person of real) byId.set(person.uid, { ...migrateProfileTags(person), id: person.uid, lastActiveAt: toIso(person.lastActiveAt) });
      this.state.candidates = [...byId.values()];
    } finally {
      this.loadingCandidates = false;
    }
  }

  loadMoreCandidates() {
    if (!this.hasMoreCandidates || this.loadingCandidates) return Promise.resolve(false);
    return this.loadCandidatePage(false).then(() => { emit(); return true; }).catch((error) => { this.reportError(error); return false; });
  }

  async loadGroupPage(reset = false) {
    if (!this.user || this.loadingGroups) return;
    this.loadingGroups = true;
    try {
      if (reset) {
        this.groupCursor = null;
        this.hasMoreGroups = true;
        this.state.activities = this.state.activities.filter((activity) => activity.isMock);
      }
      const base = collection(db, 'groups');
      const q = this.groupCursor
        ? query(base, orderBy('startsAt'), startAfter(this.groupCursor), limit(PAGE_SIZE))
        : query(base, orderBy('startsAt'), limit(PAGE_SIZE));
      const snapshot = await firestoreRequest('groups/*（活動查詢）', () => getDocs(q));
      if (snapshot.docs.length < PAGE_SIZE) this.hasMoreGroups = false;
      this.groupCursor = snapshot.docs.at(-1) || this.groupCursor;
      const realGroups = snapshot.docs.map((item) => this.mapGroup(item.id, item.data()));
      const mocks = this.state.activities.filter((item) => item.isMock);
      const existing = new Map(this.state.activities.filter((item) => !item.isMock).map((item) => [item.id, item]));
      realGroups.forEach((group) => existing.set(group.id, group));
      this.state.activities = [...mocks, ...existing.values()];
    } finally {
      this.loadingGroups = false;
    }
  }

  loadMoreGroups() {
    if (!this.hasMoreGroups || this.loadingGroups) return Promise.resolve(false);
    return this.loadGroupPage(false).then(() => { emit(); return true; }).catch((error) => { this.reportOptionalError(error, error?.firebasePath || 'groups/*（載入更多活動）'); return false; });
  }

  async respondToGroupRequest(activityId, applicantUid, accept) {
    const path = `groups/${activityId}（${accept ? '同意加入申請' : '拒絕加入申請'}）`;
    const patch = { pendingUids: arrayRemove(applicantUid), updatedAt: serverTimestamp() };
    if (accept) patch.participantUids = arrayUnion(applicantUid);
    try {
      await firestoreRequest(path, () => updateDoc(doc(db, 'groups', activityId), patch));
    } catch (error) {
      this.reportOptionalError(error, error?.firebasePath || path);
      throw error;
    }
  }

  mapGroup(id, data) {
    const profiles = new Map((this.state.candidates || []).map((person) => [person.id, person]));
    if (this.user?.uid) profiles.set(this.user.uid, { ...this.state.profile, id: this.user.uid, uid: this.user.uid });
    const participantUids = data.participantUids || [];
    const participants = participantUids.map((uid) => {
      const person = profiles.get(uid);
      return { userId: uid, nickname: person?.nickname || '同學', avatar: person?.avatar || 'cat', avatarBg: person?.avatarBg || '#CBE4F6' };
    });
    const group = {
      ...data, id, isMock: false, hostUserId: data.hostUid,
      emoji: ({ '吃飯': '🍜', '運動': '🏸', '讀書': '📚', '桌遊': '🎲', '校園活動': '🎓' })[data.category] || '🎓',
      host: profiles.get(data.hostUid)?.nickname || '活動發起人',
      startsAt: toIso(data.startsAt), endsAt: toIso(data.endsAt),
      date: toIso(data.startsAt), limit: Number(data.limit) || 2,
      members: participantUids.length, joined: participantUids.includes(this.user?.uid), participants,
      waitlist: (data.waitlistUids || []).map((userId) => ({ userId, nickname: profiles.get(userId)?.nickname || '同學' })),
      joinRequests: (data.pendingUids || []).map((userId) => ({ id: userId, userId, nickname: profiles.get(userId)?.nickname || '同學', status: 'pending' })),
      availabilityNotifications: (data.availabilityUids || []).includes(this.user?.uid) ? ['me'] : [],
      messages: [], joinMode: data.joinMode === 'direct' ? '自由加入' : '審核加入',
      createdAt: toIso(data.createdAt)
    };
    this.groupMemberships.set(id, {
      participant: participantUids.includes(this.user?.uid),
      waitlisted: (data.waitlistUids || []).includes(this.user?.uid),
      pending: (data.pendingUids || []).includes(this.user?.uid),
      availabilityNotice: (data.availabilityUids || []).includes(this.user?.uid)
    });
    return group;
  }

  async leaveGroupMember(activityId, { participantUids, waitlistUids }) {
    this.groupMembershipVersions.set(activityId, (this.groupMembershipVersions.get(activityId) || 0) + 1);
    const groupRef = doc(db, 'groups', activityId);
    const patch = { participantUids, updatedAt: serverTimestamp() };
    if (waitlistUids) patch.waitlistUids = waitlistUids;
    await firestoreRequest(`groups/${activityId}（退出活動）`, () => updateDoc(groupRef, patch));
    const previous = this.groupMemberships.get(activityId) || {};
    this.groupMemberships.set(activityId, { ...previous, participant: false });
  }

  async cancelGroup(activityId) {
    this.cancelledGroupIds.add(activityId);
    const groupRef = doc(db, 'groups', activityId);
    try {
      while (true) {
        const messages = await firestoreRequest(`groups/${activityId}/messages/*（取消活動清理）`, () => getDocs(query(collection(db, 'groups', activityId, 'messages'), limit(450))));
        if (messages.empty) break;
        const batch = writeBatch(db);
        messages.docs.forEach((message) => batch.delete(message.ref));
        await firestoreRequest(`groups/${activityId}/messages/*（刪除群聊訊息）`, () => batch.commit());
      }
      await firestoreRequest(`groups/${activityId}（刪除已取消活動）`, () => deleteDoc(groupRef));
    } catch (error) {
      this.cancelledGroupIds.delete(activityId);
      throw error;
    }
    this.groupMemberships.delete(activityId);
    this.persistedGroupMessages.delete(activityId);
    if (this.watchedGroupMessageId === activityId) {
      this.groupMessageUnsubscribe?.();
      this.groupMessageUnsubscribe = null;
      this.watchedGroupMessageId = null;
    }
  }

  async loadBlocks() {
    const snap = await firestoreRequest(`blocks/${this.user.uid}（讀取）`, () => getDoc(doc(db, 'blocks', this.user.uid)));
    this.state.blocked = snap.exists() ? snap.data().blockedUids || [] : [];
  }

  invitationFromDoc(snapshot) {
    const data = snapshot.data();
    const personId = data.fromUid === this.user.uid ? data.toUid : data.fromUid;
    const prefix = personId === data.fromUid ? 'from' : 'to';
    return { id: snapshot.id, personId, nickname: data[`${prefix}Nickname`] || data.displayNickname || '', avatar: data[`${prefix}Avatar`] || data.displayAvatar || 'cat', major: data[`${prefix}Major`] || data.displayMajor || '', shared: [], status: data.status, createdAt: toIso(data.createdAt), read: data.toUid === this.user.uid ? Boolean(data.recipientRead) : true };
  }

  applyInvitationSnapshot(direction, snapshot) {
    const records = snapshot.docs.map((item) => this.invitationFromDoc(item));
    if (direction === 'sent') {
      this.state.outgoingInvites = records.filter((item) => item.status !== 'skipped').map((item) => ({ ...item, status: item.status === 'withdrawn' ? 'cancelled' : item.status, sentAt: Date.parse(item.createdAt) || Date.now() }));
    } else {
      this.state.requests = records.map((item) => ({ ...item, status: item.status === 'skipped' ? 'declined' : item.status, age: '最近' }));
    }
    this.reconcileChatsAndInvites();
    this.syncAcceptedInviteFriends();
    emit();
  }

  async loadInvitations({ optional = false } = {}) {
    const invitations = collection(db, 'invitations');
    const reads = [
      ['sent', 'invitations/*（送出邀請查詢）', query(invitations, where('fromUid', '==', this.user.uid), limit(100))],
      ['received', 'invitations/*（收到邀請查詢）', query(invitations, where('toUid', '==', this.user.uid), limit(100))]
    ];
    const results = await Promise.all(reads.map(async ([direction, path, q]) => {
      try {
        return { direction, snapshot: await firestoreRequest(path, () => getDocs(q)) };
      } catch (error) {
        if (!optional) throw error;
        this.applyInvitationSnapshot(direction, { docs: [] });
        this.reportOptionalError(error, path);
        return null;
      }
    }));
    for (const result of results) if (result) this.applyInvitationSnapshot(result.direction, result.snapshot);
  }

  async loadChats({ optional = false } = {}) {
    const chats = query(collection(db, 'chats'), where('participants', 'array-contains', this.user.uid), limit(50));
    try {
      const snapshot = await firestoreRequest('chats/*（好友聊天查詢）', () => getDocs(chats));
      await this.applyChatSnapshot(snapshot);
    } catch (error) {
      if (!optional) throw error;
      this.state.friends = this.state.friends.filter((friend) => friend.isMock);
      this.reportOptionalError(error, 'chats/*（好友聊天查詢）');
      this.syncAcceptedInviteFriends();
    }
  }

  reportOptionalError(error, path) {
    const message = firebaseErrorMessage(error);
    const code = String(error?.code || 'unknown');
    console.warn('[NiceCU Firebase] optional collection unavailable', { code, path, message: error?.message || message });
    this.state.firebaseWarnings ||= [];
    this.state.firebaseWarnings = [...this.state.firebaseWarnings.filter((warning) => warning.path !== path), { code, path, message }];
    emit('firebasewarning', { message, code, path });
    emit();
  }

  watchGlobalCollections() {
    const invitations = collection(db, 'invitations');
    for (const [direction, q] of [
      ['sent', query(invitations, where('fromUid', '==', this.user.uid), limit(100))],
      ['received', query(invitations, where('toUid', '==', this.user.uid), limit(100))]
    ]) this.globalUnsubscribes.push(onSnapshot(q, (snapshot) => this.applyInvitationSnapshot(direction, snapshot), (error) => this.reportOptionalError(error, `invitations/*（${direction === 'sent' ? '送出' : '收到'}即時監聽）`)));
    const chats = query(collection(db, 'chats'), where('participants', 'array-contains', this.user.uid), limit(50));
    this.globalUnsubscribes.push(onSnapshot(chats, (snapshot) => {
      this.applyChatSnapshot(snapshot).catch((error) => this.reportOptionalError(error, 'chats/*（聊天資料降級載入）'));
    }, (error) => this.reportOptionalError(error, 'chats/*（聊天即時監聽）')));
    const groups = collection(db, 'groups');
    for (const [kind, q] of [
      ['members', query(groups, where('participantUids', 'array-contains', this.user.uid), limit(100))],
      ['host', query(groups, where('hostUid', '==', this.user.uid), limit(100))]
    ]) this.globalUnsubscribes.push(onSnapshot(q, (snapshot) => this.applyMembershipGroupSnapshot(kind, snapshot), (error) => this.reportOptionalError(error, 'groups/*（我的活動即時同步）')));
  }

  applyMembershipGroupSnapshot(kind, snapshot) {
    const current = this.groupMembershipSnapshots[kind];
    const previousIds = this.globalMembershipGroupIds;
    this.groupMembershipSnapshots[kind] = new Map(snapshot.docs.map((item) => [item.id, item]));
    const combined = new Map([...this.groupMembershipSnapshots.members, ...this.groupMembershipSnapshots.host]);
    const nextIds = new Set(combined.keys());
    const removed = [...previousIds].filter((id) => !nextIds.has(id));
    const existing = new Map(this.state.activities.filter((activity) => !activity.isMock).map((activity) => [activity.id, activity]));
    for (const id of removed) existing.delete(id);
    for (const [id, item] of combined) {
      const mapped = this.mapGroup(id, item.data());
      mapped.messages = existing.get(id)?.messages || [];
      existing.set(id, mapped);
    }
    this.globalMembershipGroupIds = nextIds;
    const mocks = this.state.activities.filter((activity) => activity.isMock);
    this.state.activities = [...mocks, ...existing.values()];
    emit();
  }

  async applyChatSnapshot(snapshot) {
    const friends = await Promise.all(snapshot.docs.map(async (chatDoc) => {
      const data = chatDoc.data();
      const peerUid = (data.participants || []).find((uid) => uid !== this.user.uid);
      if (!peerUid) return null;
      let peer = this.state.candidates.find((person) => person.uid === peerUid || person.id === peerUid);
      if (!peer) peer = mapProfileDoc(await firestoreRequest(`publicProfiles/${peerUid}（聊天對象資料讀取）`, () => getDoc(doc(db, 'publicProfiles', peerUid))));
      let privatePeer;
      try {
        privatePeer = await firestoreRequest(`friendProfiles/${peerUid}（好友資料讀取）`, () => getDoc(doc(db, 'friendProfiles', peerUid)));
      } catch (error) {
        this.reportOptionalError(error, `friendProfiles/${peerUid}（好友資料讀取）`);
      }
      if (privatePeer?.exists()) peer = { ...(peer || {}), ...privatePeer.data(), id: peerUid, uid: peerUid, isMock: false };
      if (peer && !this.state.candidates.some((person) => person.id === peerUid)) this.state.candidates.push({ ...migrateProfileTags(peer), id: peerUid, uid: peerUid, lastActiveAt: toIso(peer.lastActiveAt) });
      const friend = this.state.friends.find((item) => !item.isMock && item.id === chatDoc.id) || { messages: [] };
      Object.assign(friend, {
        id: chatDoc.id, chatId: chatDoc.id, peerUid, personId: peerUid,
        nickname: peer?.nickname || data.participantNames?.[peerUid] || '同學',
        avatar: peer?.avatar || 'cat', avatarBg: peer?.avatarBg || '#CBE4F6',
        major: peer?.major || '', year: peer?.year || '', last: data.lastMessage || '你們已成為好友，可以打聲招呼。',
        time: data.lastAt ? new Date(data.lastAt.toDate?.() || data.lastAt).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) : '',
        unread: Number(data.unreadByUid?.[this.user.uid]) || 0, messages: friend.messages || [], isMock: false
      });
      return friend;
    }));
    const mocks = this.state.friends.filter((friend) => friend.isMock);
    this.state.friends = [...friends.filter(Boolean), ...mocks];
    this.reconcileChatsAndInvites();
    this.syncAcceptedInviteFriends();
    emit();
  }

  reconcileChatsAndInvites() {
    const friends = new Set(this.state.friends.filter((item) => !item.isMock).map((item) => item.peerUid));
    for (const request of this.state.requests || []) if (friends.has(request.personId) && request.status === 'pending') request.status = 'accepted';
    for (const invite of this.state.outgoingInvites || []) if (friends.has(invite.personId) && invite.status === 'pending') invite.status = 'accepted';
  }

  syncAcceptedInviteFriends() {
    const uid = this.user?.uid;
    if (!uid) return;
    const accepted = [
      ...(this.state.requests || []).filter((invite) => invite.status === 'accepted'),
      ...(this.state.outgoingInvites || []).filter((invite) => invite.status === 'accepted')
    ];
    for (const invite of accepted) {
      const peerUid = invite.personId;
      if (!peerUid || this.state.friends.some((friend) => !friend.isMock && (friend.peerUid === peerUid || friend.personId === peerUid))) continue;
      const peer = this.state.candidates.find((candidate) => candidate.id === peerUid || candidate.uid === peerUid);
      const chatId = pairId(uid, peerUid);
      this.state.friends.unshift({
        id: chatId, chatId, peerUid, personId: peerUid, isMock: false,
        nickname: peer?.nickname || invite.nickname || '同學', avatar: peer?.avatar || invite.avatar || 'cat',
        avatarBg: peer?.avatarBg || '#CBE4F6', last: '你們已成為好友，可以直接開始聊天。',
        time: '剛剛', unread: 0, messages: []
      });
    }
  }

  watchView(view, selectedFriendId = null, selectedGroupId = null) {
    if (view !== 'activities' && this.viewUnsubscribes.length) {
      this.viewUnsubscribes.forEach((unsubscribe) => unsubscribe());
      this.viewUnsubscribes = [];
    }
    if (view === 'activities' && !this.viewUnsubscribes.length && this.user) {
      const q = query(collection(db, 'groups'), orderBy('startsAt'), limit(PAGE_SIZE));
      this.viewUnsubscribes.push(onSnapshot(q, (snapshot) => {
        const mocks = this.state.activities.filter((item) => item.isMock);
        const existing = new Map(this.state.activities.filter((item) => !item.isMock).map((item) => [item.id, item]));
        for (const item of snapshot.docs) {
          const group = this.mapGroup(item.id, item.data());
          group.messages = existing.get(item.id)?.messages || [];
          existing.set(item.id, group);
        }
        for (const change of snapshot.docChanges()) if (change.type === 'removed' && !this.globalMembershipGroupIds.has(change.doc.id)) existing.delete(change.doc.id);
        this.state.activities = [...mocks, ...existing.values()];
        emit();
      }, (error) => this.reportOptionalError(error, 'groups/*（活動即時監聽）')));
    }
    const friend = this.state.friends.find((item) => item.id === selectedFriendId && !item.isMock);
    if (view !== 'messages' || !friend) {
      this.chatUnsubscribe?.();
      this.chatUnsubscribe = null;
      this.watchedChatId = null;
    } else if (this.watchedChatId !== friend.id) {
      this.chatUnsubscribe?.();
      this.watchedChatId = friend.id;
      const chatId = friend.chatId || friend.id;
      const q = query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt'), limitToLast(100));
      this.chatUnsubscribe = onSnapshot(q, (snapshot) => {
        const persisted = snapshot.docs.map((messageDoc) => {
          const message = messageDoc.data();
          const fromMe = message.senderUid === this.user.uid;
          return { id: messageDoc.id, clientMessageId: message.clientMessageId || messageDoc.id, from: fromMe ? 'me' : 'them', text: message.recalled ? '訊息已收回' : message.content, recalled: Boolean(message.recalled), sentAt: message.createdAt?.toMillis?.() || Date.now(), time: message.createdAt ? new Date(message.createdAt.toDate?.() || message.createdAt).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) : '', status: 'sent' };
        });
        const serverIds = new Set(persisted.map((message) => message.id));
        const clientIds = new Set(persisted.map((message) => message.clientMessageId));
        const pending = (friend.messages || []).filter((message) => message.from === 'me'
          && !serverIds.has(message.id) && !clientIds.has(message.clientMessageId)
          && (message.status === 'sending' || message.status === 'failed'));
        friend.messages = [...persisted, ...pending].sort((a, b) => a.sentAt - b.sentAt);
        emit();
      }, (error) => this.reportOptionalError(error, `chats/${chatId}/messages/*（訊息即時監聽）`));
    }
    const activity = this.state.activities.find((item) => item.id === selectedGroupId && !item.isMock);
    if (view !== 'messages' || !activity) {
      this.groupMessageUnsubscribe?.();
      this.groupMessageUnsubscribe = null;
      this.watchedGroupMessageId = null;
    } else if (this.watchedGroupMessageId !== activity.id) {
      this.groupMessageUnsubscribe?.();
      this.watchedGroupMessageId = activity.id;
      const q = query(collection(db, 'groups', activity.id, 'messages'), orderBy('createdAt'), limitToLast(100));
      this.groupMessageUnsubscribe = onSnapshot(q, (snapshot) => {
        activity.messages = snapshot.docs.map((messageDoc) => {
          const message = messageDoc.data();
          const person = this.state.candidates.find((item) => item.id === message.senderUid);
          return { id: messageDoc.id, from: message.senderUid === this.user.uid ? 'me' : 'member', nickname: person?.nickname || '同學', avatar: person?.avatar || 'cat', text: message.content, time: message.createdAt ? new Date(message.createdAt.toDate?.() || message.createdAt).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) : '' };
        });
        this.persistedGroupMessages.set(activity.id, new Set(activity.messages.map((message) => message.id)));
        emit();
      }, (error) => this.reportOptionalError(error, `groups/${activity.id}/messages/*（群組訊息即時監聽）`));
    }
  }

  stopAllListeners() {
    this.globalUnsubscribes.forEach((unsubscribe) => unsubscribe());
    this.globalUnsubscribes = [];
    this.viewUnsubscribes.forEach((unsubscribe) => unsubscribe());
    this.viewUnsubscribes = [];
    this.chatUnsubscribe?.();
    this.groupMessageUnsubscribe?.();
    this.chatUnsubscribe = null;
    this.groupMessageUnsubscribe = null;
    this.watchedChatId = null;
    this.watchedGroupMessageId = null;
    this.groupMembershipSnapshots = { members: new Map(), host: new Map() };
    this.globalMembershipGroupIds = new Set();
    this.cancelledGroupIds.clear();
    this.groupMembershipVersions.clear();
  }

  save() {
    emit();
    if (!this.user?.emailVerified || !this.state.session?.verified) return;
    this.writeQueue = this.writeQueue.then(() => this.persistUserState()).catch((error) => this.reportError(error));
  }

  async persistUserState() {
    if (!this.user?.emailVerified) return;
    const uid = this.user.uid;
    const privateData = this.privateUserData();
    const privateCompare = { profile: cleanPrivateProfile(this.state.profile), theme: this.state.theme, notifications: privateData.notifications, completion: privateData.completion, discovery: this.discoveryState() };
    if (!this.userDocExisted || stableJson(privateCompare) !== this.lastPrivateJson) {
      const operation = this.userDocExisted ? 'update' : 'create';
      try {
        await firestoreRequest(`users/${uid}（${operation}）`, () => setDoc(doc(db, 'users', uid), privateData, { merge: true }));
      } catch (error) {
        if (operation === 'create' && error?.code === 'permission-denied') {
          console.error('[NiceCU users/create] Firestore request payload (contains no password)', {
            document: privateData,
            auth: {
              uid: this.user.uid,
              emailVerified: this.state.firebaseEmailVerified,
              tokenEmailVerified: this.state.firebaseEmailVerifiedClaim,
              tokenEmail: this.authEmailClaim
            }
          });
        }
        throw error;
      }
      this.userDocExisted = true;
      const savedUser = await firestoreRequest(`users/${uid}（確認寫入）`, () => getDoc(doc(db, 'users', uid)));
      this.createdAt = savedUser.data()?.createdAt || this.createdAt;
      this.lastPrivateJson = stableJson(privateCompare);
      if (this.termsAcceptedAt) localStorage.removeItem(`nicecu-terms:${uid}`);
    }
    const publicRef = doc(db, 'publicProfiles', uid);
    if (this.state.profile.paused) {
      if (this.lastPublicJson !== '__paused__') {
        await firestoreRequest(`publicProfiles/${uid}（刪除暫停曝光資料）`, () => deleteDoc(publicRef));
        this.lastPublicJson = '__paused__';
      }
    } else {
      const publicData = this.publicProfile();
      const publicCompare = { ...publicData, lastActiveAt: undefined };
      const serializedPublic = stableJson(publicCompare);
      if (serializedPublic !== this.lastPublicJson) {
        await firestoreRequest(`publicProfiles/${uid}（建立／更新）`, () => setDoc(publicRef, publicData, { merge: false }));
        this.lastPublicJson = serializedPublic;
      }
    }
    const friendData = this.friendProfile();
    const serializedFriend = stableJson(friendData);
    if (serializedFriend !== this.lastFriendJson) {
      await firestoreRequest(`friendProfiles/${uid}（建立／更新）`, () => setDoc(doc(db, 'friendProfiles', uid), friendData, { merge: false }));
      this.lastFriendJson = serializedFriend;
    }
    await firestoreRequest(`blocks/${uid}（建立／更新）`, () => setDoc(doc(db, 'blocks', uid), buildBlocksDocument({ uid, blockedUids: this.state.blocked || [], updatedAt: serverTimestamp(), limit: LIST_MAX }), { merge: true }));
    await this.persistInvitations();
    await this.persistChats();
    try {
      await this.persistGroups();
    } catch (error) {
      this.reportOptionalError(error, error?.firebasePath || 'groups/*（活動同步）');
    }
  }

  invitationPayload(invite, fromUid, toUid, status) {
    const profileByUid = (uid) => uid === this.user.uid ? this.state.profile : this.state.candidates.find((person) => person.id === uid) || {};
    const from = profileByUid(fromUid);
    const to = profileByUid(toUid);
    const name = (profile) => String(profile.nickname || '同學').slice(0, 20);
    const major = (profile) => {
      const privacy = profile.privacy || {};
      const parts = [];
      if (profile.major) parts.push(privacy.major === 'verified' ? profile.major : '科系未公開');
      if (profile.year) parts.push(privacy.year === 'verified' ? profile.year : '年級未公開');
      return parts.join('・').slice(0, 80);
    };
    return {
      fromUid, toUid, status,
      fromNickname: name(from), fromAvatar: from.avatar || 'cat', fromMajor: major(from),
      toNickname: name(to), toAvatar: to.avatar || 'cat', toMajor: major(to),
      displayNickname: name(from), displayAvatar: from.avatar || 'cat', displayMajor: major(from),
      recipientRead: Boolean(invite.recipientRead),
      updatedAt: serverTimestamp()
    };
  }

  async persistInvitations() {
    const uid = this.user.uid;
    const writes = [];
    const all = [
      ...(this.state.requests || []).map((invite) => ({ invite, incoming: true })),
      ...(this.state.outgoingInvites || []).map((invite) => ({ invite, incoming: false }))
    ];
    const seen = new Set();
    for (const { invite, incoming } of all) {
      const person = this.state.candidates.find((candidate) => candidate.id === invite.personId);
      if (!person || person.isMock || !invite.personId || seen.has(invite.personId)) continue;
      seen.add(invite.personId);
      const fromUid = incoming ? invite.personId : uid;
      const toUid = incoming ? uid : invite.personId;
      const status = ({ pending: 'pending', accepted: 'accepted', cancelled: 'withdrawn', declined: 'skipped' })[invite.status] || invite.status;
      const inviteRef = doc(db, 'invitations', pairId(fromUid, toUid));
      const path = `invitations/${pairId(fromUid, toUid)}`;
      let existing;
      try {
        existing = await firestoreRequest(`${path}（邀請狀態讀取）`, () => getDoc(inviteRef));
      } catch (error) {
        // A failed status lookup must never turn into an unconditional write.
        // Surface it as a local warning and leave other persisted collections usable.
        this.reportOptionalError(error, `${path}（邀請狀態讀取）`);
        continue;
      }
      const previous = existing.data();
      if (previous?.status === 'pending' && (previous.fromUid !== fromUid || previous.toUid !== toUid)) continue;
      const recipientRead = incoming ? Boolean(invite.read) : Boolean(previous?.recipientRead);
      if (previous?.status === status && previous.fromUid === fromUid && previous.toUid === toUid && previous.recipientRead === recipientRead) continue;
      const restarting = previous && previous.status !== 'pending' && status === 'pending';
      const createdAt = !previous || restarting ? serverTimestamp() : previous.createdAt;
      const payloadInvite = { ...invite, recipientRead: restarting ? false : recipientRead };
      const payload = this.invitationPayload(payloadInvite, fromUid, toUid, status);
      if (previous && !restarting) {
        for (const key of ['fromNickname','fromAvatar','fromMajor','toNickname','toAvatar','toMajor','displayNickname','displayAvatar','displayMajor']) {
          if (previous[key] !== undefined) payload[key] = previous[key];
        }
      }
      writes.push(firestoreRequest(`${path}（${previous ? '狀態更新' : '建立'}）`, () => setDoc(inviteRef, { ...payload, fromUid, toUid, status, createdAt }, { merge: true })));
    }
    await Promise.all(writes);
  }

  async persistChats() {
    const uid = this.user.uid;
    for (const friend of this.state.friends || []) {
      if (friend.isMock || !friend.peerUid) continue;
      try {
        await this.persistChat(friend, uid);
      } catch (error) {
        this.reportOptionalError(error, error?.firebasePath || `chats/${friend.id}（聊天同步）`);
      }
    }
  }

  async persistChat(friend, uid) {
    const chatRef = doc(db, 'chats', friend.id);
    const chatSnap = await firestoreRequest(`chats/${friend.id}（聊天讀取）`, () => getDoc(chatRef));
    if (!chatSnap.exists()) {
      const invitationId = pairId(uid, friend.peerUid);
      const accepted = await firestoreRequest(`invitations/${invitationId}（建立聊天前確認同意）`, () => getDoc(doc(db, 'invitations', invitationId)));
      if (!accepted.exists() || accepted.data().status !== 'accepted') return;
      await firestoreRequest(`chats/${friend.id}（同意後建立）`, () => setDoc(chatRef, { participants: [uid, friend.peerUid].sort(), lastMessage: friend.last || '', lastAt: serverTimestamp(), unreadByUid: { [uid]: 0, [friend.peerUid]: 0 } }));
    }
    if ((friend.unread || 0) === 0 && chatSnap.exists()) await firestoreRequest(`chats/${friend.id}（讀取未讀狀態更新）`, () => updateDoc(chatRef, { [`unreadByUid.${uid}`]: 0 }));
  }

  async sendDirectMessage(friend, message) {
    const uid = this.user.uid;
    const chatRef = doc(db, 'chats', friend.id);
    const messageRef = doc(db, 'chats', friend.id, 'messages', message.id);
    const existing = await firestoreRequest(`chats/${friend.id}/messages/${message.id}（確認重送）`, () => getDoc(messageRef));
    if (existing.exists()) {
      const data = existing.data();
      if (data.senderUid === uid && (data.clientMessageId || data.id) === (message.clientMessageId || message.id) && data.content === String(message.text || '').slice(0, 1000)) return;
      throw Object.assign(new Error('訊息識別碼已存在但內容不符，為避免重複送出已停止重送。'), { code: 'app/message-id-conflict', firebasePath: `chats/${friend.id}/messages/${message.id}` });
    }
    await this.persistChat(friend, uid);
    const batch = writeBatch(db);
    batch.set(messageRef, {
      senderUid: uid, clientMessageId: message.clientMessageId || message.id, content: String(message.text || '').slice(0, 1000), createdAt: serverTimestamp(), recalled: false
    });
    batch.update(chatRef, {
      lastMessage: String(message.text || '').slice(0, 1000), lastAt: serverTimestamp(),
      [`unreadByUid.${friend.peerUid}`]: increment(1), [`unreadByUid.${uid}`]: 0
    });
    await firestoreRequest(`chats/${friend.id}/messages/${message.id}（傳送訊息）`, () => batch.commit());
  }

  async recallDirectMessage(friend, message) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'chats', friend.id, 'messages', message.id), { content: '訊息已收回', recalled: true });
    if (friend.messages.at(-1)?.id === message.id) batch.update(doc(db, 'chats', friend.id), { lastMessage: '訊息已收回' });
    await firestoreRequest(`chats/${friend.id}/messages/${message.id}（收回訊息）`, () => batch.commit());
  }

  async persistGroups() {
    const uid = this.user.uid;
    for (const activity of this.state.activities || []) {
      if (activity.isMock || this.cancelledGroupIds.has(activity.id)) continue;
      const membershipVersion = this.groupMembershipVersions.get(activity.id) || 0;
      const groupRef = doc(db, 'groups', activity.id);
      const existing = await firestoreRequest(`groups/${activity.id}（讀取）`, () => getDoc(groupRef));
      if (this.cancelledGroupIds.has(activity.id) || membershipVersion !== (this.groupMembershipVersions.get(activity.id) || 0)) continue;
      const participantUids = (activity.participants || []).map((item) => item.userId === 'me' ? uid : item.userId).filter(Boolean);
      const waitlistUids = (activity.waitlist || []).map((item) => item.userId === 'me' ? uid : item.userId).filter(Boolean);
      const pendingUids = (activity.joinRequests || []).filter((item) => item.status === 'pending').map((item) => item.userId === 'me' ? uid : item.userId).filter(Boolean);
      const availabilityUids = (activity.availabilityNotifications || []).map((userId) => userId === 'me' ? uid : userId).filter(Boolean);
      const previous = this.groupMemberships.get(activity.id);
      if (activity.hostUserId === 'me' || activity.hostUserId === uid || !existing.exists()) {
        const start = new Date(activity.startsAt || activity.date);
        const end = new Date(activity.endsAt || start.getTime() + 2 * 60 * 60 * 1000);
        const fields = {
          title: String(activity.title || '').slice(0, 80), category: String(activity.category || '校園活動').slice(0, 24),
          startsAt: Timestamp.fromDate(start), endsAt: Timestamp.fromDate(end), place: String(activity.place || '').slice(0, 120),
          description: String(activity.description || '').slice(0, 500), limit: Math.max(2, Math.min(100, Number(activity.limit) || 2)),
          joinMode: activity.joinMode === '自由加入' ? 'direct' : 'approval', hostUid: uid,
          participantUids: participantUids.length ? participantUids : [uid], waitlistUids, pendingUids, availabilityUids,
          status: activity.status || 'open', createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await firestoreRequest(`groups/${activity.id}（建立／更新）`, () => setDoc(groupRef, fields, { merge: true }));
      } else if (previous) {
        const addParticipant = participantUids.includes(uid) && !previous.participant;
        const removeParticipant = !participantUids.includes(uid) && previous.participant;
        const addWaitlist = waitlistUids.includes(uid) && !previous.waitlisted;
        const removeWaitlist = !waitlistUids.includes(uid) && previous.waitlisted;
        const addPending = pendingUids.includes(uid) && !previous.pending;
        const removePending = !pendingUids.includes(uid) && previous.pending;
        const addNotice = availabilityUids.includes(uid) && !previous.availabilityNotice;
        const removeNotice = !availabilityUids.includes(uid) && previous.availabilityNotice;
        const patch = {};
        if (addParticipant) patch.participantUids = arrayUnion(uid);
        if (removeParticipant) patch.participantUids = arrayRemove(uid);
        if (addWaitlist) patch.waitlistUids = arrayUnion(uid);
        if (removeWaitlist) patch.waitlistUids = arrayRemove(uid);
        if (addPending) patch.pendingUids = arrayUnion(uid);
        if (removePending) patch.pendingUids = arrayRemove(uid);
        if (addNotice) patch.availabilityUids = arrayUnion(uid);
        if (removeNotice) patch.availabilityUids = arrayRemove(uid);
        if (Object.keys(patch).length) await firestoreRequest(`groups/${activity.id}（成員狀態更新）`, () => updateDoc(groupRef, { ...patch, updatedAt: serverTimestamp() }));
      }
      if (membershipVersion === (this.groupMembershipVersions.get(activity.id) || 0)) this.groupMemberships.set(activity.id, { participant: participantUids.includes(uid), waitlisted: waitlistUids.includes(uid), pending: pendingUids.includes(uid), availabilityNotice: availabilityUids.includes(uid) });
      const known = this.persistedGroupMessages.get(activity.id) || new Set();
      for (const message of activity.messages || []) {
        if (message.from !== 'me' || known.has(message.id)) continue;
        await firestoreRequest(`groups/${activity.id}/messages/${message.id}（傳送訊息）`, () => setDoc(doc(db, 'groups', activity.id, 'messages', message.id), { senderUid: uid, content: String(message.text || '').slice(0, 1000), createdAt: serverTimestamp() }));
        known.add(message.id);
      }
      this.persistedGroupMessages.set(activity.id, known);
    }
  }

  async createAccount(email, password, agreedToTerms) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!schoolEmailPattern.test(normalized)) throw new Error('註冊只接受 @g.ncu.edu.tw 學校信箱。');
    if (!agreedToTerms) throw new Error('請先閱讀並同意隱私政策與使用條款。');
    rateLimit('register', 3, 60 * 60 * 1000);
    const credential = await authSdk.createUserWithEmailAndPassword(auth, normalized, password);
    const acceptedAt = new Date();
    this.termsAcceptedAt = Timestamp.fromDate(acceptedAt);
    localStorage.setItem(`nicecu-terms:${credential.user.uid}`, acceptedAt.toISOString());
    try {
      await authSdk.sendEmailVerification(credential.user, this.emailVerificationActionSettings());
    } catch (error) {
      // Keep the newly created account signed in so the verification page can
      // offer resend after a transient send or configuration failure.
      throw firebaseAuthOperationError(error);
    }
    this.state.session = { email: normalized, verified: false, uid: credential.user.uid };
    this.state.firebaseStatus = 'ready';
    emit('firebaseauthchange');
  }

  async login(email, password) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!schoolEmailPattern.test(normalized)) throw new Error('請使用 @g.ncu.edu.tw 學校信箱登入。');
    rateLimit('login', 20, 60 * 60 * 1000);
    await authSdk.signInWithEmailAndPassword(auth, normalized, password);
  }

  async resendVerification() {
    if (!auth.currentUser) throw Object.assign(new Error('登入狀態已失效，請重新登入後重寄驗證信。'), { code: 'auth/no-current-user' });
    if (auth.currentUser.emailVerified) throw Object.assign(new Error('此帳號已完成驗證，請直接登入。'), { code: 'auth/email-already-verified' });
    rateLimit('verify', 3, 60 * 60 * 1000);
    try {
      await authSdk.sendEmailVerification(auth.currentUser, this.emailVerificationActionSettings());
    } catch (error) {
      throw firebaseAuthOperationError(error);
    }
  }

  emailVerificationActionSettings() {
    return { url: new URL('./', window.location.href).href, handleCodeInApp: false };
  }

  async refreshVerification() {
    if (!auth.currentUser) return false;
    await authSdk.reload(auth.currentUser);
    const user = auth.currentUser;
    this.state.session = { email: user.email, verified: Boolean(user.emailVerified), uid: user.uid };
    if (user.emailVerified) await this.handleAuthChange(user);
    else emit('firebaseauthchange');
    return Boolean(user.emailVerified);
  }

  async sendPasswordReset(email) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!schoolEmailPattern.test(normalized)) throw new Error('請輸入 @g.ncu.edu.tw 學校信箱。');
    rateLimit('reset', 3, 60 * 60 * 1000);
    await authSdk.sendPasswordResetEmail(auth, normalized);
  }

  async signOut() {
    this.stopAllListeners();
    await authSdk.signOut(auth);
  }

  retry() {
    return this.user ? this.handleAuthChange(this.user) : Promise.resolve(false);
  }

  async createReport(targetUid, reason = '其他') {
    if (!this.user || !targetUid || this.state.candidates.find((item) => item.id === targetUid)?.isMock) return;
    await firestoreSdk.addDoc(collection(db, 'reports'), { reporterUid: this.user.uid, targetUid, reason: ['騷擾','假帳號','不當內容','其他'].includes(reason) ? reason : '其他', createdAt: serverTimestamp() });
  }

  async unblock(uid) {
    this.state.blocked = (this.state.blocked || []).filter((item) => item !== uid);
    await setDoc(doc(db, 'blocks', this.user.uid), buildBlocksDocument({ uid: this.user.uid, blockedUids: this.state.blocked, updatedAt: serverTimestamp(), limit: LIST_MAX }), { merge: true });
    emit();
  }

  async deleteAccount(password) {
    const user = this.user;
    if (!user) throw new Error('目前沒有登入帳號，請重新登入後再操作。');
    await deleteFirebaseAccount({
      user,
      password,
      authSdk,
      clearFirestore: (uid) => deleteUserFirestoreData(uid, { db, sdk: firestoreSdk }),
      afterDelete: (uid) => localStorage.removeItem(`nicecu-terms:${uid}`)
    });
  }

  stop() { this.stopAllListeners(); this.authUnsubscribe?.(); }
  reset() { return this.deleteAccount(); }
}
