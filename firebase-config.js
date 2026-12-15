// Firebase Web config is public client configuration, not a service-account key.
// Paste the Web App config from Firebase Console here after creating the project.
// Keep this file free of passwords and private service-account credentials.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};

// App Check > reCAPTCHA v3 site key. This is a public site key.
export const firebaseAppCheckSiteKey = '';

export function hasFirebaseConfig(config = firebaseConfig) {
  return ['apiKey', 'authDomain', 'projectId', 'appId'].every((key) => {
    const value = String(config[key] || '').trim();
    return value.length > 0 && !/your[-_ ]|placeholder|replace[-_ ]/i.test(value);
  });
}
