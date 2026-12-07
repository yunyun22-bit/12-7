import { initialState } from './mock-data.js';

const STORAGE_KEY = 'campus-friends-prototype-v1';

export class MockRepository {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return structuredClone(initialState);
      const loaded = JSON.parse(stored);
      return { ...structuredClone(initialState), ...loaded, profile: { ...structuredClone(initialState.profile), ...(loaded.profile || {}) }, outgoingInvites: loaded.outgoingInvites || [] };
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
