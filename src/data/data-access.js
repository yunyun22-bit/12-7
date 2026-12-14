import { initialState } from './mock-data.js?v=invite-search-course-20261214';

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
