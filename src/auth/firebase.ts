// The only file that talks to Firebase Authentication. Loaded after the first screen, so opening stays fast.
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, deleteUser, GoogleAuthProvider, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged,
  reauthenticateWithPopup, signInWithCredential, signInWithPopup, signOut as fbSignOut, type Auth,
} from 'firebase/auth';
import type { Cloud } from '../data/cloud';
import { FirestoreCloud } from '../data/firestore';
import type { AuthPort } from './session';

const e = import.meta.env;
export const configured = Boolean(e.VITE_FIREBASE_API_KEY && e.VITE_FIREBASE_AUTH_DOMAIN && e.VITE_FIREBASE_PROJECT_ID && e.VITE_FIREBASE_APP_ID);

const MESSAGES: Record<string, string> = {
  'auth/popup-closed-by-user': 'The Google window was closed before sign-in finished.', 'auth/cancelled-popup-request': 'The Google window was closed before sign-in finished.',
  'auth/popup-blocked': 'This browser blocked the Google window. Allow pop-ups for this site, then try again.',
  'auth/unauthorized-domain': 'This address is not approved in Firebase yet. See the set-up guide, step B3.7.',
  'auth/network-request-failed': "You're offline. Signing in needs the internet.", 'auth/user-disabled': 'This Google account is switched off for Jarvis.',
  'auth/operation-not-allowed': 'Google sign-in is not switched on in Firebase yet. See the set-up guide, step B3.',
};
export const authMessage = (err: unknown): string => {
  const code = String((err as { code?: string })?.code ?? '');
  return MESSAGES[code] ?? `Sign-in did not work${code ? ` (${code.replace('auth/', '')})` : ''}. Please try again.`;
};

/** prepareWindow: phones block a sign-in window that opens too long after the tap, so on the sign-in screen Firebase gets ready beforehand. */
export function createFirebase({ emulator, prepareWindow = false }: { emulator?: { auth?: string; firestore: string }; prepareWindow?: boolean } = {}): AuthPort {
  const app: FirebaseApp = initializeApp({ apiKey: e.VITE_FIREBASE_API_KEY || 'demo', authDomain: e.VITE_FIREBASE_AUTH_DOMAIN, projectId: e.VITE_FIREBASE_PROJECT_ID || 'demo-jarvis', appId: e.VITE_FIREBASE_APP_ID || 'demo' });
  const auth: Auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], ...(prepareWindow && configured ? { popupRedirectResolver: browserPopupRedirectResolver } : {}) });
  if (import.meta.env.MODE === 'test' && emulator?.auth) connectAuthEmulator(auth, `http://${emulator.auth}`, { disableWarnings: true });
  const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });
  return {
    current: () => new Promise(done => { const stop = onAuthStateChanged(auth, u => { stop(); done(u ? u.uid : null); }); }),
    popup: async () => (await signInWithPopup(auth, provider, browserPopupRedirectResolver)).user.uid,
    withToken: async idToken => (await signInWithCredential(auth, GoogleAuthProvider.credential(idToken))).user.uid,
    signOut: () => fbSignOut(auth),
    confirmAgain: async () => { if (auth.currentUser) await reauthenticateWithPopup(auth.currentUser, provider, browserPopupRedirectResolver); },
    deleteAccount: async () => { if (auth.currentUser) await deleteUser(auth.currentUser); },
    cloud: (uid): Cloud => FirestoreCloud.for(app, uid, emulator?.firestore),
    message: authMessage, configured: configured || Boolean(emulator),
  };
}
