// Firebase Web config is public client configuration, not a service-account key.
// Keep this file free of passwords and private service-account credentials.
export const firebaseConfig = {
  apiKey: 'AIzaSyAUfrffkogW1pf5UaRt-yzfjCUQnWah4nc',
  authDomain: 'nicecu.firebaseapp.com',
  projectId: 'nicecu',
  storageBucket: 'nicecu.firebasestorage.app',
  messagingSenderId: '812801299671',
  appId: '1:812801299671:web:665ede554541df0a484c92'
};

// App Check > reCAPTCHA v3 site key. This is a public site key.
export const firebaseAppCheckSiteKey = '';

export function hasFirebaseConfig(config = firebaseConfig) {
  return ['apiKey', 'authDomain', 'projectId', 'appId'].every((key) => {
    const value = String(config[key] || '').trim();
    return value.length > 0 && !/your[-_ ]|placeholder|replace[-_ ]/i.test(value);
  });
}
