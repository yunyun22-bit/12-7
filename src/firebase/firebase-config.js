// Firebase Web configuration is public client data, not a server credential.
// Replace these values with the Web app configuration from your Firebase project.
export const firebaseConfig = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_FIREBASE_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_FIREBASE_PROJECT_ID',
  appId: 'YOUR_FIREBASE_APP_ID'
};

export const firebaseConfigured = Object.values(firebaseConfig).every((value) =>
  typeof value === 'string' && value.length > 0 && !value.includes('YOUR_FIREBASE_')
);
