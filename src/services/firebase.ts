// Firebase setup. Config comes from EXPO_PUBLIC_FIREBASE_* variables in `.env`
// (see `.env.example`). If they are missing, the app still works and keeps
// history on the device only.
import { getApp, getApps, initializeApp } from 'firebase/app';
import { Firestore, initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let db: Firestore | null = null;

export function getDb(): Firestore | null {
  if (!firebaseEnabled) return null;
  if (db) return db;
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  // Long-polling detection makes Firestore reliable on React Native networks.
  db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  return db;
}

/** Name of the Firestore collection that stores finished matches. */
export const MATCHES_COLLECTION = 'rangMatches';
