 function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } }import { initializeApp } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
} from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

/**
 * Firebase project configuration.
 * Values are read from Vite env vars (see .env.example). Create a project at
 * https://console.firebase.google.com, enable Email/Password Auth, Firestore
 * and Storage, then copy your web app config into a local `.env` file.
 */
const firebaseConfig = {
  apiKey: _nullishCoalesce(import.meta.env.VITE_FIREBASE_API_KEY, () => ( '')),
  authDomain: _nullishCoalesce(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, () => ( '')),
  projectId: _nullishCoalesce(import.meta.env.VITE_FIREBASE_PROJECT_ID, () => ( '')),
  storageBucket: _nullishCoalesce(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, () => ( '')),
  messagingSenderId: _nullishCoalesce(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID, () => ( '')),
  appId: _nullishCoalesce(import.meta.env.VITE_FIREBASE_APP_ID, () => ( '')),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

// Initialize only when configured so the UI can show a setup screen otherwise.
const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const storage = app ? getStorage(app) : null;

if (auth) {
  // Persistent login sessions: the user stays signed in across reloads and
  // browser restarts until they explicitly sign out.
  setPersistence(auth, browserLocalPersistence).catch(() => {
    /* fall back silently to default persistence */
  });
}

if (db) {
  // Offline persistence makes the PWA usable with a flaky connection.
  enableIndexedDbPersistence(db).catch(() => {
    /* multiple tabs open or unsupported browser — safe to ignore */
  });
}

export { browserLocalPersistence, browserSessionPersistence, inMemoryPersistence };
