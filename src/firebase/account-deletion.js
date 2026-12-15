async function runAuthStep(path, stage, operation) {
  try {
    return await operation();
  } catch (error) {
    if (error && typeof error === 'object') {
      error.firebasePath ||= path;
      error.firebaseStage ||= stage;
    }
    throw error;
  }
}

/** Reauthenticate first, then clear Firestore, and only then remove the Auth user. */
export async function deleteFirebaseAccount({ user, password, authSdk, clearFirestore, afterDelete }) {
  if (!user) throw new Error('目前沒有登入帳號，請重新登入後再操作。');
  if (!user.email) throw new Error('帳號沒有可用的學校信箱，請重新登入後再試。');
  if (!String(password || '').trim()) {
    const error = new Error('請輸入目前的學校信箱密碼以重新驗證。');
    error.code = 'account/password-required';
    error.firebasePath = 'Firebase Authentication / reauthenticateWithCredential';
    error.firebaseStage = '重新驗證';
    throw error;
  }

  const credential = await runAuthStep(
    'Firebase Authentication / EmailAuthProvider.credential',
    '建立重新驗證憑證',
    () => authSdk.EmailAuthProvider.credential(user.email, password)
  );
  await runAuthStep(
    'Firebase Authentication / reauthenticateWithCredential',
    '重新驗證密碼',
    () => authSdk.reauthenticateWithCredential(user, credential)
  );

  await clearFirestore(user.uid);

  await runAuthStep(
    'Firebase Authentication / deleteUser',
    '刪除登入帳號',
    () => authSdk.deleteUser(user)
  );
  await afterDelete?.(user.uid);
  return true;
}
