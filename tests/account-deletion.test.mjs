import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { deleteFirebaseAccount } from '../src/firebase/account-deletion.js';

function fakeAuthSdk(events, { reauthError, deleteError } = {}) {
  return {
    EmailAuthProvider: {
      credential(email, password) {
        events.push(['credential', email, password]);
        return { email, password };
      }
    },
    async reauthenticateWithCredential(user, credential) {
      events.push(['reauthenticate', user.uid, credential.email]);
      if (reauthError) throw reauthError;
    },
    async deleteUser(user) {
      events.push(['deleteUser', user.uid]);
      if (deleteError) throw deleteError;
    }
  };
}

const user = { uid: 'test-user', email: 'student@g.ncu.edu.tw' };

test('delete-account UI renders on the shared personal page and handles its reauthentication form', async () => {
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(app, /id="delete-account-reauth-form"/);
  assert.match(app, /form\.id === 'delete-account-reauth-form'[\s\S]*?submitDeleteAccountForm\(form\)/);
  assert.match(app, /data-action="delete-account"/);
  assert.match(styles, /\.personal-layout \.safety-settings\{display:block;order:3/);
});

test('account deletion reauthenticates, clears Firestore, then deletes Auth', async () => {
  const events = [];
  await deleteFirebaseAccount({
    user,
    password: 'test-password',
    authSdk: fakeAuthSdk(events),
    clearFirestore: async (uid) => events.push(['clearFirestore', uid]),
    afterDelete: async (uid) => events.push(['afterDelete', uid])
  });

  assert.deepEqual(events.map(([name]) => name), [
    'credential', 'reauthenticate', 'clearFirestore', 'deleteUser', 'afterDelete'
  ]);
  assert.deepEqual(events[2], ['clearFirestore', user.uid]);
  assert.deepEqual(events[3], ['deleteUser', user.uid]);
});

test('Firestore permission failure keeps Auth account and identifies the failing path', async () => {
  const events = [];
  const firestoreError = Object.assign(new Error('denied'), { code: 'permission-denied' });

  await assert.rejects(
    deleteFirebaseAccount({
      user,
      password: 'test-password',
      authSdk: fakeAuthSdk(events),
      clearFirestore: async () => {
        firestoreError.firebasePath = 'users/test-user';
        firestoreError.firebaseStage = '刪除私人個人資料';
        throw firestoreError;
      },
      afterDelete: async () => events.push(['afterDelete'])
    }),
    (error) => error.code === 'permission-denied'
      && error.firebasePath === 'users/test-user'
      && error.firebaseStage === '刪除私人個人資料'
  );

  assert.deepEqual(events.map(([name]) => name), ['credential', 'reauthenticate']);
  assert.ok(!events.some(([name]) => name === 'deleteUser'));
});

test('requires-recent-login or wrong-password reauthentication failure happens before data cleanup', async () => {
  const events = [];
  const authError = Object.assign(new Error('recent login required'), { code: 'auth/requires-recent-login' });

  await assert.rejects(
    deleteFirebaseAccount({
      user,
      password: 'test-password',
      authSdk: fakeAuthSdk(events, { reauthError: authError }),
      clearFirestore: async () => events.push(['clearFirestore']),
      afterDelete: async () => events.push(['afterDelete'])
    }),
    (error) => error.code === 'auth/requires-recent-login'
      && error.firebasePath === 'Firebase Authentication / reauthenticateWithCredential'
  );

  assert.deepEqual(events.map(([name]) => name), ['credential', 'reauthenticate']);
});

test('Auth deletion failure reports its Firebase step after cleanup and does not report success', async () => {
  const events = [];
  const authError = Object.assign(new Error('recent login required'), { code: 'auth/requires-recent-login' });

  await assert.rejects(
    deleteFirebaseAccount({
      user,
      password: 'test-password',
      authSdk: fakeAuthSdk(events, { deleteError: authError }),
      clearFirestore: async (uid) => events.push(['clearFirestore', uid]),
      afterDelete: async () => events.push(['afterDelete'])
    }),
    (error) => error.code === 'auth/requires-recent-login'
      && error.firebasePath === 'Firebase Authentication / deleteUser'
      && error.firebaseStage === '刪除登入帳號'
  );

  assert.deepEqual(events.map(([name]) => name), [
    'credential', 'reauthenticate', 'clearFirestore', 'deleteUser'
  ]);
});

test('missing password is rejected before authentication or Firestore changes', async () => {
  const events = [];
  await assert.rejects(
    deleteFirebaseAccount({
      user,
      password: '',
      authSdk: fakeAuthSdk(events),
      clearFirestore: async () => events.push(['clearFirestore'])
    }),
    (error) => error.code === 'account/password-required'
  );
  assert.deepEqual(events, []);
});
