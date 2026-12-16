import { firebaseMode, firebaseNotice, repository } from '../data/data-access.js?v=group-cleanup-20261216';
import { migrateProfileTags } from '../data/profile-tag-migration.js?v=profile-tag-taxonomy-20261215';

const makeId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const clock = () => new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
const localDateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function ensureActivityCollections(activity) {
  activity.joinRequests ||= [];
  activity.participants ||= [];
  activity.waitlist ||= [];
  activity.availabilityNotifications ||= [];
  activity.members = Math.max(0, Number(activity.members) || 0);
  const me = repository.state.profile;
  if (activity.joined && !activity.participants.some((person) => person.userId === 'me')) {
    activity.participants.push({ userId: 'me', nickname: me.nickname || '我', avatar: me.avatar || 'cat', avatarBg: me.avatarBg });
  }
  return activity;
}

function promoteActivityWaitlist(activity) {
  activity.lastPromoted = null;
  while (activity.members < activity.limit && activity.waitlist.length) {
    const next = activity.waitlist.shift();
    if (next.userId === 'me') {
      activity.joined = true;
      activity.participants.push(next);
    } else {
      activity.participants.push(next);
    }
    activity.members += 1;
    activity.lastPromoted = next.userId;
  }
  if (activity.members < activity.limit && activity.availabilityNotifications.includes('me')) {
    activity.availabilityNotice = 'me';
    activity.availabilityNotifications = activity.availabilityNotifications.filter((userId) => userId !== 'me');
  }
}

function leaveActivity(activity, userId = 'me') {
  activity.participants = activity.participants.filter((person) => person.userId !== userId);
  if (userId === 'me') activity.joined = false;
  activity.members = Math.max(0, activity.members - 1);
  promoteActivityWaitlist(activity);
  return activity.lastPromoted === 'me' ? 'promoted' : 'left';
}

function syncDemoScheduleMatches(state, keys) {
  const normalizeCourse = (value) => String(value || '').split('｜')[0].trim();
  for (const key of keys) {
    for (const person of state.candidates) {
      const generated = person.demoGeneratedMatchValues?.[key] || [];
      person[key] = (person[key] || []).filter((value) => !generated.includes(value));
      person.demoGeneratedMatchValues ||= {};
      person.demoGeneratedMatchValues[key] = [];
    }
    const profileValues = [...new Set((state.profile[key] || []).filter(Boolean))];
    const privacyKey = key;
    const eligible = state.candidates.filter((person) => person.privacy?.[privacyKey] !== 'hidden');
    if (!eligible.length) continue;
    profileValues.forEach((value, valueIndex) => {
      const matches = (candidate) => key === 'courses'
        ? (candidate.courses || []).some((item) => normalizeCourse(item) === normalizeCourse(value))
        : (candidate.availability || []).includes(value);
      let count = eligible.filter(matches).length;
      const target = Math.min(eligible.length, Math.max(5, Math.ceil(eligible.length * 0.15)));
      for (let offset = 0; offset < eligible.length && count < target; offset += 1) {
        const person = eligible[(valueIndex * 13 + offset * 7) % eligible.length];
        if (matches(person)) continue;
        person[key] ||= [];
        person[key].push(value);
        person.demoGeneratedMatchValues[key].push(value);
        count += 1;
      }
    });
  }
}

function hasFriendForPerson(state, personId, nickname = '') {
  return state.friends.some((friend) => personId
    ? friend.personId === personId || (!friend.personId && nickname && friend.nickname === nickname)
    : nickname && friend.nickname === nickname);
}

function reconcileInviteFriendState(state = repository.state) {
  let changed = false;
  for (const request of state.requests || []) {
    if (request.status === 'pending' && hasFriendForPerson(state, request.personId, request.nickname)) {
      request.status = 'accepted';
      request.read = true;
      changed = true;
    }
  }
  for (const invite of state.outgoingInvites || []) {
    if (invite.status === 'pending' && hasFriendForPerson(state, invite.personId, invite.nickname)) {
      invite.status = 'accepted';
      changed = true;
    }
  }
  if (changed) repository.save();
}

export const service = {
  state: () => repository.state,
  isFirebaseMode: () => firebaseMode,
  firebaseNotice: () => firebaseNotice,
  firebaseReady: () => repository.state.firebaseStatus === 'ready',
  hasMoreCandidates: () => Boolean(repository.hasMoreCandidates),
  hasMoreGroups: () => Boolean(repository.hasMoreGroups),
  loadMoreCandidates: () => repository.loadMoreCandidates?.(),
  loadMoreGroups: () => repository.loadMoreGroups?.(),
  watchView: (view, friendId, groupId) => repository.watchView?.(view, friendId, groupId),
  async registerSchoolEmail(email, password, agreedToTerms) {
    if (!firebaseMode) throw new Error('Firebase 專案尚未設定，目前是示範登入模式。');
    if (String(password || '').length < 8) throw new Error('密碼至少需要 8 個字元。');
    return repository.createAccount(email, password, agreedToTerms);
  },
  async loginSchoolEmail(email, password) {
    if (!firebaseMode) throw new Error('Firebase 專案尚未設定，目前是示範登入模式。');
    return repository.login(email, password);
  },
  async resendVerificationEmail() { return repository.resendVerification?.(); },
  async refreshEmailVerification() { return repository.refreshVerification?.(); },
  async sendPasswordReset(email) { return repository.sendPasswordReset?.(email); },
  async retryFirebase() { return repository.retry?.(); },
  signInSchoolEmail(email = 'student@g.ncu.edu.tw') {
    if (firebaseMode) throw new Error('請使用學校信箱與密碼登入。');
    const schoolEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@g\.ncu\.edu\.tw$/.test(schoolEmail)) throw new Error('請使用 @g.ncu.edu.tw 中央大學學生信箱。');
    repository.state.session = { email: schoolEmail, verified: true };
    repository.save();
  },
  signOut() {
    if (firebaseMode) return repository.signOut();
    repository.state.session = null; repository.save();
  },
  updateProfile(changes) {
    const state = repository.state;
    const previousNickname = state.profile.nickname;
    Object.assign(state.profile, changes);
    Object.assign(state.profile, migrateProfileTags(state.profile));
    const nextNickname = state.profile.nickname;
    if (nextNickname && nextNickname !== previousNickname) {
      for (const activity of state.activities || []) {
        const ownsActivity = activity.hostUserId === 'me' || (!activity.hostUserId && activity.host === previousNickname);
        if (ownsActivity) {
          activity.hostUserId = 'me';
          activity.host = nextNickname;
        }
        for (const participant of activity.participants || []) {
          if (participant.userId !== 'me') continue;
          participant.nickname = nextNickname;
          participant.avatar = state.profile.avatar || participant.avatar;
          participant.avatarBg = state.profile.avatarBg || participant.avatarBg;
        }
        for (const request of activity.joinRequests || []) {
          if (request.userId === 'me') {
            request.nickname = nextNickname;
            request.avatar = state.profile.avatar || request.avatar;
            request.applicantProfile = { ...request.applicantProfile, nickname: nextNickname, avatar: state.profile.avatar || request.avatar };
          }
        }
        for (const message of activity.messages || []) if (message.from === 'me') message.nickname = nextNickname;
      }
    }
    const scheduleKeys = ['courses', 'availability'].filter((key) => Array.isArray(changes[key]));
    if (scheduleKeys.length) syncDemoScheduleMatches(state, scheduleKeys);
    repository.save();
  },
  updatePrivacy(key, value) { repository.state.profile.privacy[key] = value; repository.save(); },
  setTheme(theme) { repository.state.theme = theme; repository.state.profile.theme = theme; repository.save(); },
  skipCandidate(id) {
    if (!repository.state.session?.verified) throw new Error('請先模擬登入。');
    const date = localDateKey();
    repository.state.skippedToday = (repository.state.skippedToday || []).filter((entry) => entry.date === date && entry.id !== id);
    repository.state.skippedToday.push({ id, date });
    repository.save();
  },
  undoSkipCandidate(id) {
    repository.state.skippedToday = (repository.state.skippedToday || []).filter((entry) => entry.id !== id);
    repository.save();
  },
  markNotInterested(id) {
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    repository.state.notInterested = (repository.state.notInterested || []).filter((entry) => entry.date === date && entry.id !== id);
    repository.state.notInterested.push({ id, date });
    repository.save();
  },
  resetExploreQueue() {
    const sentOrAcceptedInvites = (repository.state.outgoingInvites || [])
      .filter((invite) => ['pending', 'accepted'].includes(invite.status))
      .map((invite) => invite.personId);
    const protectedIds = new Set([
      ...(repository.state.blocked || []),
      ...(repository.state.friends || []).map((friend) => friend.personId),
      ...sentOrAcceptedInvites
    ].filter(Boolean));
    const today = localDateKey();
    repository.state.dismissed = (repository.state.dismissed || []).filter((id) => protectedIds.has(id));
    repository.state.skippedToday = (repository.state.skippedToday || []).filter((entry) => entry.date !== today);
    repository.save();
  },
  sendInvite(id) {
    rateLimitAction('invite', 20, 24 * 60 * 60 * 1000);
    if (!repository.state.session?.verified) throw new Error('請先模擬登入。');
    const person = repository.state.candidates.find((p) => p.id === id);
    if (!person) throw new Error('找不到這位同學。');
    if ((repository.state.blocked || []).includes(id)) throw new Error('你已封鎖這位同學，請先解除封鎖再送出邀請。');
    if (hasFriendForPerson(repository.state, id, person.nickname)) throw new Error('你們已經是好友，可以直接前往聊天。');
    if ((repository.state.outgoingInvites || []).some((invite) => invite.personId === id && invite.status === 'accepted')
      || (repository.state.requests || []).some((request) => request.personId === id && request.status === 'accepted')) {
      throw new Error('你們已成為好友，請直接前往聊天。');
    }
    if (firebaseMode && repository.state.requests.some((request) => request.personId === id && request.status === 'pending')) throw new Error('對方已送出邀請，請到收到邀請中回覆。');
    if (repository.state.outgoingInvites.some((x) => x.personId === id && x.status === 'pending')) throw new Error('你已送出邀請，請等待對方回覆。');
    const major = person.privacy?.major === 'hidden' ? '科系未公開' : person.major;
    const year = person.privacy?.year === 'hidden' ? '年級未公開' : person.year;
    const shared = person.privacy?.interests === 'hidden' ? [] : [...new Set((person.interests || []).filter((tag) => (repository.state.profile.interests || []).includes(tag)))];
    const invite = { id: makeId('i'), personId: id, nickname: person.nickname, avatar: person.avatar, major: `${major}・${year}`, shared, sentAt: Date.now(), status: 'pending' };
    repository.state.outgoingInvites.unshift(invite);
    if (!repository.state.dismissed.includes(id)) repository.state.dismissed.push(id);
    repository.save();
    return invite;
  },
  cancelInvite(id) { const x = repository.state.outgoingInvites.find((r) => r.id === id); if (x?.status === 'pending') x.status = 'cancelled'; repository.save(); },
  withdrawInvite(id) {
    const x = repository.state.outgoingInvites.find((r) => r.id === id);
    if (x?.status === 'pending') {
      x.status = 'cancelled';
      repository.state.dismissed = repository.state.dismissed.filter((dismissedId) => dismissedId !== x.personId);
    }
    repository.save();
  },
  markMatchedCandidate(id) {
    if (!repository.state.dismissed.includes(id)) repository.state.dismissed.push(id);
    repository.save();
  },
  respondToRequest(id, accept) {
    const req = repository.state.requests.find((item) => item.id === id);
    if (!req || req.status !== 'pending') return;
    req.status = accept ? 'accepted' : 'declined';
    req.read = true;
    if (accept) {
      const outgoing = repository.state.outgoingInvites.find((invite) => invite.personId === req.personId && invite.status === 'pending');
      if (outgoing) outgoing.status = 'accepted';
    }
    if (accept && !hasFriendForPerson(repository.state, req.personId, req.nickname)) {
      const person = repository.state.candidates.find((candidate) => candidate.id === req.personId);
      const uid = repository.state.session?.uid;
      const chatId = firebaseMode && uid ? [uid, req.personId].sort().join('__') : makeId('f');
      repository.state.friends.unshift({ id: chatId, chatId, peerUid: firebaseMode ? req.personId : undefined, isMock: false, personId: req.personId, nickname: person?.nickname || req.nickname, avatar: person?.avatar || req.avatar, avatarBg: person?.avatarBg, last: '你們已成為好友，打聲招呼吧！', time: '剛剛', unread: 0, messages: [] });
    }
    reconcileInviteFriendState();
    repository.save();
  },
  async sendMessage(friendId, text) {
    rateLimitAction('message', 200, 24 * 60 * 60 * 1000);
    const friend = repository.state.friends.find((item) => item.id === friendId);
    if (!friend) throw new Error('目前無法傳送訊息。');
    friend.messages ||= [];
    const message = { id: makeId('m'), clientMessageId: makeId('cm'), from: 'me', text, time: clock(), sentAt: Date.now(), status: firebaseMode ? 'sending' : 'sent' };
    friend.messages.push(message);
    friend.last = text;
    friend.time = message.time;
    repository.save();
    try {
      if (firebaseMode) await repository.sendDirectMessage(friend, message);
      message.status = 'sent';
      repository.save();
    } catch (error) {
      message.status = 'failed';
      repository.save();
      throw error;
    }
    return message;
  },
  async retryMessage(friendId, messageId) {
    const friend = repository.state.friends.find((item) => item.id === friendId);
    const message = friend?.messages.find((item) => item.id === messageId && item.from === 'me' && item.status === 'failed');
    if (!friend || !message) throw new Error('找不到可重送的訊息。');
    message.status = 'sending';
    repository.save();
    try {
      if (firebaseMode) await repository.sendDirectMessage(friend, message);
      message.status = 'sent';
      repository.save();
      return message;
    } catch (error) {
      message.status = 'failed';
      repository.save();
      throw error;
    }
  },
  sendGroupMessage(activityId, text) {
    rateLimitAction('group-message', 200, 24 * 60 * 60 * 1000);
    const activity = repository.state.activities.find((item) => item.id === activityId);
    const end = new Date(activity?.endsAt || '');
    const expired = !Number.isNaN(end.getTime()) && end.getTime() <= Date.now();
    if (!activity?.joined || activity.status !== 'open' || expired) throw new Error('只有活動成員可在活動期間傳訊。');
    activity.messages ||= [];
    activity.messages.push({ id: makeId('gm'), from: 'me', nickname: repository.state.profile.nickname, avatar: repository.state.profile.avatar, text, time: clock() });
    repository.save();
  },
  async recallMessage(friendId, messageId) {
    const friend = repository.state.friends.find((item) => item.id === friendId);
    const message = friend?.messages.find((item) => item.id === messageId);
    if (!message || message.from !== 'me') throw new Error('只能收回自己送出的訊息。');
    if (Date.now() - message.sentAt > 5 * 60 * 1000) throw new Error('訊息送出超過 5 分鐘，無法收回。');
    if (firebaseMode) await repository.recallDirectMessage(friend, message);
    message.text = '訊息已收回';
    message.recalled = true;
    if (friend.messages.at(-1)?.id === messageId) friend.last = '訊息已收回';
    repository.save();
  },
  markRead(friendId) {
    const friend = repository.state.friends.find((item) => item.id === friendId);
    if (friend) { friend.unread = 0; repository.save(); }
  },
  markRequestsRead() {
    let changed = false;
    for (const request of repository.state.requests) {
      if (request.status === 'pending' && !request.read) { request.read = true; changed = true; }
    }
    if (changed) repository.save();
  },
  joinActivity(id) {
    const activity = repository.state.activities.find((item) => item.id === id);
    if (!activity || activity.status !== 'open') throw new Error('活動目前無法加入。');
    ensureActivityCollections(activity);
    if (activity.joined) {
      return this.leaveActivityMember(id, 'me');
    }
    const request = activity.joinRequests.find((r) => r.userId === 'me' && r.status === 'pending');
    if (request) {
      request.status = 'cancelled';
      repository.save();
      return 'application-cancelled';
    }
    const waitingIndex = activity.waitlist.findIndex((person) => person.userId === 'me');
    if (waitingIndex >= 0) {
      activity.waitlist.splice(waitingIndex, 1);
      repository.save();
      return 'waitlist-cancelled';
    }
    if (activity.members >= activity.limit) throw new Error('活動名額已滿，請選擇候補。');
    if (activity.joinMode === '審核加入') {
      const profile = repository.state.profile;
      activity.joinRequests.push({
        id: makeId('jr'), userId: 'me', nickname: profile.nickname, avatar: profile.avatar, status: 'pending', createdAt: new Date().toISOString(),
        applicantProfile: { nickname: profile.nickname, avatar: profile.avatar, major: profile.major, year: profile.year, interests: [...(profile.interests || [])] }
      });
      repository.save();
      return 'application-pending';
    } else {
      const profile = repository.state.profile;
      activity.joined = true;
      activity.members += 1;
      activity.availabilityNotice = null;
      activity.participants.push({ userId: 'me', nickname: profile.nickname || '我', avatar: profile.avatar || 'cat', avatarBg: profile.avatarBg });
      repository.save();
      return 'joined';
    }
  },
  joinActivityWaitlist(id) {
    const activity = repository.state.activities.find((item) => item.id === id);
    if (!activity || activity.status !== 'open') throw new Error('活動目前無法候補。');
    ensureActivityCollections(activity);
    if (activity.members < activity.limit) throw new Error('目前還有空位，可以直接加入。');
    const existing = activity.waitlist.findIndex((person) => person.userId === 'me');
    if (existing >= 0) {
      activity.waitlist.splice(existing, 1);
      repository.save();
      return 'waitlist-cancelled';
    }
    const profile = repository.state.profile;
    activity.waitlist.push({ userId: 'me', nickname: profile.nickname || '我', avatar: profile.avatar || 'cat', avatarBg: profile.avatarBg, joinedAt: new Date().toISOString() });
    repository.save();
    return 'waitlisted';
  },
  toggleActivityAvailabilityNotification(id) {
    const activity = repository.state.activities.find((item) => item.id === id);
    if (!activity || activity.status !== 'open') throw new Error('活動目前無法設定空位通知。');
    ensureActivityCollections(activity);
    if (activity.members < activity.limit) throw new Error('目前已有空位，可以直接加入。');
    const enabled = activity.availabilityNotifications.includes('me');
    if (enabled) activity.availabilityNotifications = activity.availabilityNotifications.filter((userId) => userId !== 'me');
    else activity.availabilityNotifications.push('me');
    repository.save();
    return enabled ? 'notification-cancelled' : 'notification-enabled';
  },
  leaveActivityMember(id, userId = 'me') {
    const activity = repository.state.activities.find((item) => item.id === id);
    if (!activity || activity.status !== 'open') throw new Error('活動目前無法退出。');
    ensureActivityCollections(activity);
    if (!activity.participants.some((person) => person.userId === userId)) throw new Error('找不到這位活動參加者。');
    if (firebaseMode && !activity.isMock) {
      if (userId !== 'me') throw new Error('真人帳號只能退出自己的活動。');
      const participantUids = activity.participants.map((person) => person.userId === 'me' ? repository.state.session.uid : person.userId).filter((uid) => uid && uid !== repository.state.session.uid);
      const waitlistUids = activity.waitlist.map((person) => person.userId === 'me' ? repository.state.session.uid : person.userId).filter(Boolean);
      const promoted = activity.members - 1 < activity.limit ? waitlistUids[0] : null;
      if (promoted) {
        participantUids.push(promoted);
        waitlistUids.shift();
      }
      return repository.leaveGroupMember(id, { participantUids, waitlistUids }).then(() => {
        const result = leaveActivity(activity, userId);
        repository.save();
        return activity.availabilityNotice === 'me' ? 'notified' : result;
      });
    }
    const result = leaveActivity(activity, userId);
    repository.save();
    return activity.availabilityNotice === 'me' ? 'notified' : result;
  },
  async respondActivityRequest(activityId, requestId, accept) {
    const activity = repository.state.activities.find((item) => item.id === activityId);
    const request = activity?.joinRequests?.find((item) => item.id === requestId);
    if (!activity || !request || request.status !== 'pending') return;
    ensureActivityCollections(activity);
    if (accept && activity.members >= activity.limit) throw new Error('活動名額已滿，無法核准。');
    if (firebaseMode && !activity.isMock) await repository.respondToGroupRequest(activityId, request.userId, accept);
    request.status = accept ? 'accepted' : 'declined';
    if (accept) {
      if (!activity.participants.some((person) => person.userId === request.userId)) {
        activity.members += 1;
        activity.participants.push({ userId: request.userId, nickname: request.nickname, avatar: request.avatar });
      }
      if (request.userId === 'me') activity.joined = true;
    }
    repository.save();
  },
  cancelActivity(id) {
    const activity = repository.state.activities.find((item) => item.id === id);
    if (!(activity?.hostUserId === 'me' || activity?.host === repository.state.profile.nickname)) throw new Error('只有發起人可取消活動。');
    if (activity.status !== 'open') return;
    const removeLocally = () => {
      repository.state.activities = repository.state.activities.filter((item) => item.id !== id);
      repository.save();
    };
    if (firebaseMode && !activity.isMock) {
      const deletion = repository.cancelGroup(id);
      removeLocally();
      return deletion.catch((error) => {
        if (!repository.state.activities.some((item) => item.id === id)) repository.state.activities.unshift(activity);
        repository.save();
        throw error;
      });
    }
    removeLocally();
  },
  createActivity(data) {
    rateLimitAction('activity', 5, 24 * 60 * 60 * 1000);
    const limit = Number(data.limit);
    if (!Number.isSafeInteger(limit) || limit < 2) throw new Error('請填寫至少 2 人的活動人數上限。');
    const profile = repository.state.profile;
    const host = { userId: 'me', nickname: profile.nickname || '我', avatar: profile.avatar || 'cat', avatarBg: profile.avatarBg };
    repository.state.activities.unshift({ id: makeId('a'), ...data, limit, members: 1, joined: true, participants: [host], waitlist: [], joinRequests: [], messages: [], status: 'open', hostUserId: 'me', host: profile.nickname || '我', createdAt: new Date().toISOString() });
    repository.save();
  },
  report(target, reason = '') {
    repository.state.lastReport = { target, reason, createdAt: new Date().toISOString(), status: 'mock-received' };
    repository.save();
    if (firebaseMode) repository.createReport?.(target, reason).catch((error) => repository.reportError?.(error));
  },
  block(id) { repository.state.blocked = [...new Set([...(repository.state.blocked || []), id])]; repository.save(); },
  unblock(id) {
    if (firebaseMode) return repository.unblock(id);
    repository.state.blocked = (repository.state.blocked || []).filter((value) => value !== id);
    repository.save();
  },
  updateNotificationSetting(key, enabled) {
    if (!['invitations','messages'].includes(key)) return;
    repository.state.profile.notifications ||= { invitations: true, messages: true };
    repository.state.profile.notifications[key] = Boolean(enabled);
    repository.save();
  },
  pauseDiscovery(value) { repository.state.profile.paused = value; repository.save(); },
  deleteAccount(password) {
    if (firebaseMode) return repository.deleteAccount(password);
    repository.reset();
  }
};

function rateLimitAction(key, max, period) {
  try {
    const storageKey = `nicecu-rate-${key}`;
    const now = Date.now();
    const recent = JSON.parse(sessionStorage.getItem(storageKey) || '[]').filter((time) => now - time < period);
    if (recent.length >= max) throw new Error('操作次數已達上限，請稍後再試。');
    recent.push(now);
    sessionStorage.setItem(storageKey, JSON.stringify(recent));
  } catch (error) {
    if (error instanceof Error && error.message === '操作次數已達上限，請稍後再試。') throw error;
  }
}

reconcileInviteFriendState();
