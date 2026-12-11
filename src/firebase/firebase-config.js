// Firebase Web configuration is public client data, not a server credential.
// Public Firebase Web app configuration; never put server credentials here.
export const firebaseConfig = {
  apiKey: 'AIzaSyD6Hg8-K_MlvkDauZF5omk86bSaPY_-2Co',
  authDomain: 'ncu-campus-friends-20261211.firebaseapp.com',
  projectId: 'ncu-campus-friends-20261211',
  storageBucket: 'ncu-campus-friends-20261211.firebasestorage.app',
  messagingSenderId: '222240398536',
  appId: '1:222240398536:web:112482497183a03ba899fd'
};

export const firebaseConfigured = Object.values(firebaseConfig).every((value) =>
  typeof value === 'string' && value.length > 0 && !value.includes('YOUR_FIREBASE_')
);
