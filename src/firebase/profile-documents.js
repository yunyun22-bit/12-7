export const publicProfileFieldNames = [
  'nickname','major','year','gender','zodiac','mbti','religion','hometown','dorm','languages',
  'courses','availability','clubs','interests','personalityTags','appearanceTags','avatar','avatarBg',
  'studentType','city'
];

export function buildPublicProfileDocument({ uid, profile = {}, lastActiveAt }) {
  const privacy = profile.privacy || {};
  const result = { uid, isMock: false, privacy: {} };
  for (const key of publicProfileFieldNames) {
    const scope = privacy[key] || 'hidden';
    const canShow = scope === 'verified';
    result.privacy[key] = canShow ? 'verified' : 'hidden';
    if (canShow && profile[key] !== undefined && profile[key] !== '') result[key] = profile[key];
  }
  result.nickname = String(profile.nickname || '匿名同學').slice(0, 20);
  result.avatar = profile.avatar || 'cat';
  result.avatarBg = profile.avatarBg || '#CBE4F6';
  result.lastActiveAt = lastActiveAt;
  return result;
}

export function buildFriendProfileDocument({ uid, profile = {} }) {
  const privacy = profile.privacy || {};
  const result = { uid, privacy: {} };
  for (const key of publicProfileFieldNames) {
    const scope = privacy[key] || 'hidden';
    result.privacy[key] = scope;
    if ((scope === 'verified' || scope === 'friends') && profile[key] !== undefined && profile[key] !== '') result[key] = profile[key];
  }
  result.nickname = String(profile.nickname || '匿名同學').slice(0, 20);
  result.avatar = profile.avatar || 'cat';
  result.avatarBg = profile.avatarBg || '#CBE4F6';
  return result;
}

export function buildBlocksDocument({ uid, blockedUids = [], updatedAt, limit = 300 }) {
  return {
    ownerUid: uid,
    blockedUids: blockedUids.filter((item) => typeof item === 'string').slice(0, limit),
    updatedAt
  };
}
