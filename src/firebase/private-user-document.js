export const privateProfileFieldNames = [
  'nickname','major','year','age','gender','region','studentType','courses','dorm','clubs','availability','mbti','zodiac',
  'interests','languages','personalityTags','appearanceTags','bloodType','religion','workField','city','hometown','avatar',
  'avatarBg','onboardingComplete','onboardingVersion','theme','paused','privacy','privacyDefaultsVersion','tagSubcategories',
  'customTagOptions','customLanguageOptions'
];

const privateProfileFields = new Set(privateProfileFieldNames);

export function cleanPrivateProfile(profile) {
  return Object.fromEntries(Object.entries(profile || {}).filter(([key]) => privateProfileFields.has(key)));
}

export function buildPrivateUserDocument({ uid, email, profile, theme, notifications, completion, discovery, termsAcceptedAt, createdAt, lastActiveAt }) {
  return {
    uid,
    email,
    profile: cleanPrivateProfile(profile),
    theme,
    notifications,
    completion,
    discovery,
    ...(termsAcceptedAt ? { termsAcceptedAt } : {}),
    createdAt,
    lastActiveAt
  };
}
