import { initialState } from './mock-data.js?v=nicecu-firebase-prototype-20261215';
import { firebaseAppCheckSiteKey, firebaseConfigured, firebaseEnabled, firebaseInitError } from '../firebase/firebase-client.js';
import { hasFirebaseConfig } from '../../firebase-config.js';

export class MockRepository {
  constructor() {
    this.state = this.load();
  }

  load() {
    const state = structuredClone(initialState);
    state.candidates = state.candidates.map((person) => ({ ...person, isMock: true }));
    state.activities = state.activities.map((activity) => ({ ...activity, isMock: true }));
    state.requests = state.requests.map((request) => ({ ...request, isMock: true }));
    state.friends = state.friends.map((friend) => ({ ...friend, isMock: true }));
    return state;
  }

  save() {
    window.dispatchEvent(new CustomEvent('appstatechange'));
  }

  reset() {
    this.state = this.load();
    window.dispatchEvent(new CustomEvent('appstatechange'));
  }
}

let repositoryInstance = new MockRepository();
export let firebaseMode = false;
export let firebaseNotice = '';

if (firebaseEnabled) {
  try {
    const { FirebaseRepository } = await import('../firebase/firebase-repository.js');
    repositoryInstance = new FirebaseRepository();
    firebaseMode = true;
  } catch (error) {
    firebaseNotice = error?.message || 'Firebase 資料層無法初始化；目前使用示範模式。';
  }
} else if (firebaseConfigured && firebaseInitError) {
  firebaseNotice = 'Firebase SDK 無法載入；目前使用示範模式。';
} else if (hasFirebaseConfig() && !firebaseAppCheckSiteKey.trim()) {
  firebaseNotice = 'Firebase App Check 尚未設定；目前仍使用示範模式。';
}

export const repository = repositoryInstance;
