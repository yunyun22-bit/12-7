import { initialState } from './mock-data.js?v=compact-explore-backgrounds-20261209';

const STORAGE_KEY = 'campus-friends-prototype-v1';

function normalizeAvailability(values = []) {
  const periods = { '上午': ['第1節','第2節','第3節','第4節'], '下午': ['第5節','第6節','第7節','第8節'], '晚上': ['第A節','第B節','第C節','第D節'] };
  return [...new Set((Array.isArray(values) ? values : []).flatMap((value) => {
    const match = String(value).match(/^(週[一二三四五六日])(上午|下午|晚上)$/);
    return match ? ['週六','週日'].includes(match[1]) ? [match[1]] : periods[match[2]].map((period) => `${match[1]}${period}`) : [value];
  }))];
}

export class MockRepository {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return structuredClone(initialState);
      const loaded = JSON.parse(stored);
      const candidateMap = new Map([...structuredClone(initialState.candidates), ...(Array.isArray(loaded.candidates) ? loaded.candidates : [])].map((person) => [person.id, person]));
      const state = { ...structuredClone(initialState), ...loaded, profile: { ...structuredClone(initialState.profile), ...(loaded.profile || {}), privacy: { ...structuredClone(initialState.profile.privacy), ...(loaded.profile?.privacy || {}) } }, candidates: [...candidateMap.values()], outgoingInvites: loaded.outgoingInvites || [] };
      delete state.profile.intro;
      delete state.profile.privacy.intro;
      for (const key of ['interests', 'personalityTags', 'appearanceTags']) {
        if (!Array.isArray(state.profile[key]) || !state.profile[key].some((tag) => String(tag).trim())) {
          state.profile[key] = [...(initialState.profile[key] || [])];
        }
      }
      state.profile.availability = normalizeAvailability(state.profile.availability);
      state.candidates = (state.candidates || []).map((person) => {
        const { intro, ...candidate } = person;
        person = candidate;
        if (person.privacy) delete person.privacy.intro;
        const sample = initialState.candidates.find((candidate) => candidate.id === person.id) || person;
        const interests = Array.isArray(sample.interests) && sample.interests.length ? sample.interests : ['咖啡廳','聊天','看電影'];
        const personalityTags = Array.isArray(sample.personalityTags) && sample.personalityTags.length ? sample.personalityTags : ['好相處','慢熟'];
        const appearanceTags = Array.isArray(sample.appearanceTags) && sample.appearanceTags.length ? sample.appearanceTags : ['休閒風','戴眼鏡'];
        const validTags = new Set([...interests, ...personalityTags, ...appearanceTags]);
        const featuredTags = [...new Set((person.featuredTags || []).filter((tag) => validTags.has(tag)))].slice(0, 3);
        return { ...person, gender: person.gender || sample.gender, religion: person.religion || sample.religion, city: person.city || sample.city, privacy: { ...(sample.privacy || {}), ...(person.privacy || {}) }, interests, personalityTags, appearanceTags, tagSubcategories: sample.tagSubcategories || person.tagSubcategories, featuredTags: featuredTags.length ? featuredTags : [...interests, ...personalityTags, ...appearanceTags].slice(0, 3), availability: normalizeAvailability(person.availability) };
      });
      state.requests = (state.requests || []).map((request) => {
        if (!request.applicantProfile) return request;
        const { intro, ...applicantProfile } = request.applicantProfile;
        return { ...request, applicantProfile };
      });
      return state;
    } catch {
      return structuredClone(initialState);
    }
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    window.dispatchEvent(new CustomEvent('appstatechange'));
  }

  reset() {
    this.state = structuredClone(initialState);
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('appstatechange'));
  }
}

export const repository = new MockRepository();
