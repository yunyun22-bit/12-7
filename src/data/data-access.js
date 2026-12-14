import { initialState } from './mock-data.js?v=profile-activity-setup-20261214-r1';

export class MockRepository {
  constructor() {
    this.state = this.load();
  }

  load() {
    return structuredClone(initialState);
  }

  save() {
    window.dispatchEvent(new CustomEvent('appstatechange'));
  }

  reset() {
    this.state = structuredClone(initialState);
    window.dispatchEvent(new CustomEvent('appstatechange'));
  }
}

export const repository = new MockRepository();
