const { createHash, randomBytes } = require('node:crypto');
const admin = require('firebase-admin');
const { setGlobalOptions } = require('firebase-functions/v2');
const { HttpsError, onCall } = require('firebase-functions/v2/https');
const { defineString } = require('firebase-functions/params');

admin.initializeApp();
setGlobalOptions({ region: 'asia-east1', maxInstances: 10 });

const db = admin.firestore();
const allowedDomainsParam = defineString('STUDENT_EMAIL_DOMAINS', { default: 'g.ncu.edu.tw' });
const publicAppUrlParam = defineString('PUBLIC_APP_URL', {
  default: 'https://yunyun22-bit.github.io/12-7/'
});
const TOKEN_LIFETIME_MS = 30 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_REQUESTS_PER_DAY = 5;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function normalizeStudentEmail(value) {
  if (typeof value !== 'string') throw new HttpsError('invalid-argument', '請輸入學校信箱。');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError('invalid-argument', '學校信箱格式不正確。');
  }
  const allowedDomains = allowedDomainsParam.value().split(',').map((domain) => domain.trim().toLowerCase()).filter(Boolean);
  const domain = email.slice(email.lastIndexOf('@') + 1);
  if (!allowedDomains.includes(domain)) {
    throw new HttpsError('invalid-argument', `請使用 ${allowedDomains.map((item) => `@${item}`).join(' 或 ')} 信箱。`);
  }
  return email;
}

function requireGoogleUser(request) {
  const uid = request.auth?.uid;
  const provider = request.auth?.token?.firebase?.sign_in_provider;
  if (!uid) throw new HttpsError('unauthenticated', '請先使用 Google 帳號登入。');
  if (provider !== 'google.com') throw new HttpsError('permission-denied', '此功能只接受 Google 帳號登入。');
  return uid;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

exports.requestStudentEmailVerification = onCall(async (request) => {
  const uid = requireGoogleUser(request);
  const email = normalizeStudentEmail(request.data?.email);
  const emailHash = sha256(email);
  const token = randomBytes(32).toString('base64url');
  const tokenHash = sha256(token);
  const nowMs = Date.now();
  const now = admin.firestore.Timestamp.fromMillis(nowMs);
  const today = new Date(nowMs).toISOString().slice(0, 10);

  const userRef = db.collection('users').doc(uid);
  const emailClaimRef = db.collection('studentEmailClaims').doc(emailHash);
  const tokenRef = db.collection('studentEmailVerificationTokens').doc(tokenHash);
  const mailRef = db.collection('mail').doc();
  const appUrl = publicAppUrlParam.value().replace(/#.*$/, '').replace(/\/$/, '');
  const verificationUrl = `${appUrl}/#student-verification=${token}`;
  const safeEmail = escapeHtml(email);

  await db.runTransaction(async (transaction) => {
    const [userSnapshot, claimSnapshot] = await Promise.all([
      transaction.get(userRef),
      transaction.get(emailClaimRef)
    ]);
    const user = userSnapshot.data() || {};
    const claim = claimSnapshot.data();

    if (user.studentVerified) throw new HttpsError('failed-precondition', '這個帳號已完成學生信箱驗證。');
    if (claim && claim.uid !== uid) throw new HttpsError('already-exists', '這個學校信箱已綁定其他帳號。');

    const lastSentMs = user.studentVerificationLastSentAt?.toMillis?.() || 0;
    if (nowMs - lastSentMs < RESEND_COOLDOWN_MS) {
      throw new HttpsError('resource-exhausted', '請稍候一分鐘再重新寄送驗證連結。');
    }
    const requestCount = user.studentVerificationDay === today ? (user.studentVerificationRequestCount || 0) : 0;
    if (requestCount >= MAX_REQUESTS_PER_DAY) {
      throw new HttpsError('resource-exhausted', '今天的驗證信寄送次數已達上限，請明天再試。');
    }

    const previousTokenHash = user.studentVerificationTokenHash;
    if (previousTokenHash) {
      transaction.delete(db.collection('studentEmailVerificationTokens').doc(previousTokenHash));
    }
    transaction.create(tokenRef, {
      uid,
      email,
      emailHash,
      createdAt: now,
      expiresAt: admin.firestore.Timestamp.fromMillis(nowMs + TOKEN_LIFETIME_MS)
    });
    transaction.set(userRef, {
      uid,
      pendingStudentEmail: email,
      studentVerificationTokenHash: tokenHash,
      studentVerificationLastSentAt: now,
      studentVerificationDay: today,
      studentVerificationRequestCount: requestCount + 1,
      updatedAt: now
    }, { merge: true });
    transaction.create(mailRef, {
      to: email,
      message: {
        subject: '中央大學校園交友平台｜學生信箱驗證',
        text: `請在 30 分鐘內開啟此連結完成學生信箱驗證：${verificationUrl}\n\n這不會更改你的 Google 登入帳號。若不是你提出申請，請忽略此信。`,
        html: `<p>請在 30 分鐘內點擊下方按鈕，完成學生信箱驗證。</p><p><a href="${verificationUrl}">驗證學生信箱</a></p><p>登入帳號仍是你的 Google 帳號，不會被更改為學校信箱。</p><p>若不是你提出申請，請忽略此信。</p><p>${safeEmail}</p>`
      }
    });
  });

  return { accepted: true, pendingStudentEmail: email, expiresInMinutes: 30 };
});

exports.completeStudentEmailVerification = onCall(async (request) => {
  const token = request.data?.token;
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
    throw new HttpsError('invalid-argument', '驗證連結無效或格式不正確。');
  }

  const tokenRef = db.collection('studentEmailVerificationTokens').doc(sha256(token));
  const now = admin.firestore.Timestamp.now();
  const result = await db.runTransaction(async (transaction) => {
    const tokenSnapshot = await transaction.get(tokenRef);
    if (!tokenSnapshot.exists) throw new HttpsError('not-found', '驗證連結已失效，請重新寄送。');
    const challenge = tokenSnapshot.data();
    if (challenge.expiresAt.toMillis() <= now.toMillis()) {
      transaction.delete(tokenRef);
      return { expired: true };
    }

    const userRef = db.collection('users').doc(challenge.uid);
    const claimRef = db.collection('studentEmailClaims').doc(challenge.emailHash);
    const [userSnapshot, claimSnapshot] = await Promise.all([
      transaction.get(userRef),
      transaction.get(claimRef)
    ]);
    const user = userSnapshot.data() || {};
    const claim = claimSnapshot.data();

    if (challenge.usedAt) {
      if (user.studentVerified && user.verifiedStudentEmail === challenge.email) {
        return { verified: true, verifiedStudentEmail: challenge.email };
      }
      throw new HttpsError('failed-precondition', '這個驗證連結已使用，請重新寄送。');
    }
    if (user.studentVerificationTokenHash !== tokenRef.id || user.pendingStudentEmail !== challenge.email) {
      throw new HttpsError('failed-precondition', '這個連結已被新的驗證申請取代。');
    }
    if (claim && claim.uid !== challenge.uid) {
      throw new HttpsError('already-exists', '這個學校信箱已綁定其他帳號。');
    }

    transaction.set(claimRef, { uid: challenge.uid, verifiedAt: now });
    transaction.set(userRef, {
      studentVerified: true,
      verifiedStudentEmail: challenge.email,
      pendingStudentEmail: admin.firestore.FieldValue.delete(),
      studentVerificationTokenHash: admin.firestore.FieldValue.delete(),
      studentEmailVerifiedAt: now,
      updatedAt: now
    }, { merge: true });
    transaction.update(tokenRef, { usedAt: now });
    return { verified: true, verifiedStudentEmail: challenge.email };
  });
  if (result.expired) throw new HttpsError('deadline-exceeded', '驗證連結已過期，請重新寄送。');
  return result;
});

exports.getStudentEmailVerificationStatus = onCall(async (request) => {
  const uid = requireGoogleUser(request);
  const snapshot = await db.collection('users').doc(uid).get();
  const user = snapshot.data() || {};
  return {
    verified: user.studentVerified === true,
    verifiedStudentEmail: user.verifiedStudentEmail || null,
    pendingStudentEmail: user.pendingStudentEmail || null
  };
});
