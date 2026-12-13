import { initialState } from './mock-data.js?v=profile-edit-partial-save-no-pagecount-20261210';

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
