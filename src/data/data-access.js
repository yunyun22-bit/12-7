import { initialState } from './mock-data.js?v=profile-edit-partial-save-no-pagecount-20261210';

const STORAGE_KEY = 'campus-friends-prototype-v1';

export class MockRepository {
  constructor() {
    this.state = this.load();
  }

  load() {
    // Prototype mode: every reload starts clean; discard saved state from older builds.
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage may be unavailable */ }
    return structuredClone(initialState);
  }

  save() {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage may be unavailable */ }
    window.dispatchEvent(new CustomEvent('appstatechange'));
  }

  resetProfile() {
    this.state.profile = structuredClone(initialState.profile);
  }

  reset() {
    this.state = structuredClone(initialState);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage may be unavailable */ }
    window.dispatchEvent(new CustomEvent('appstatechange'));
  }
}

export const repository = new MockRepository();
