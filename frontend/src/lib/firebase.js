// MINADICTION — Firebase + Firestore bootstrap.
// All Firebase initialization lives here. Other modules import the helpers
// they need (auth, db, signInGoogle, etc.). The public web config below is
// read from REACT_APP_* env vars and contains no secrets — it's safe to
// ship to clients (Firebase enforces security via Auth state + Security Rules).
//
// On WEB we use signInWithPopup(). On native Capacitor (Android) we use the
// @codetrix-studio/capacitor-google-auth plugin to drive the Google account
// picker natively, then exchange the returned idToken for a Firebase credential.

import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, onAuthStateChanged, signOut } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey:            process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain:        process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId:     process.env.REACT_APP_FIREBASE_MEASUREMENT_ID,
};

// Avoid double-init in dev fast-refresh / HMR.
export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db   = getFirestore(firebaseApp);

// ─── Capacitor native detection ─────────────────────────────────────────────
let isNative = false;
let GoogleAuthPlugin = null;
try {
  // eslint-disable-next-line global-require
  const cap = require("@capacitor/core");
  isNative = !!(cap.Capacitor && cap.Capacitor.isNativePlatform && cap.Capacitor.isNativePlatform());
  if (isNative) {
    // eslint-disable-next-line global-require
    GoogleAuthPlugin = require("@codetrix-studio/capacitor-google-auth").GoogleAuth;
  }
} catch (_) { /* running on web */ }

let nativeInitialized = false;
async function ensureNativeInit() {
  if (!isNative || !GoogleAuthPlugin || nativeInitialized) return;
  try {
    await GoogleAuthPlugin.initialize({
      // The webClientId is the OAuth 2.0 Web client ID from your Firebase
      // project — you'll need to paste it in capacitor.config.ts and into the
      // env var below once Google Sign-In is enabled in the Firebase Console.
      clientId: process.env.REACT_APP_GOOGLE_OAUTH_WEB_CLIENT_ID,
      scopes: ["profile", "email"],
      grantOfflineAccess: false,
    });
    nativeInitialized = true;
  } catch (_) { /* surface errors later in signInGoogle() */ }
}

// ─── PUBLIC API ─────────────────────────────────────────────────────────────

/** Sign in with Google.
 *  • Web: opens a Firebase signInWithPopup() window.
 *  • Android (Capacitor): launches the native account picker and exchanges
 *    the idToken for a Firebase credential.
 *  Returns the Firebase User object on success, throws on failure.
 */
export async function signInGoogle() {
  if (isNative && GoogleAuthPlugin) {
    await ensureNativeInit();
    const result = await GoogleAuthPlugin.signIn();
    const idToken = result?.authentication?.idToken;
    if (!idToken) throw new Error("No idToken from native Google Sign-In");
    const credential = GoogleAuthProvider.credential(idToken);
    const cred = await signInWithCredential(auth, credential);
    return cred.user;
  }
  // Web fallback
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutGoogle() {
  try { if (isNative && GoogleAuthPlugin) await GoogleAuthPlugin.signOut(); } catch (_) {}
  await signOut(auth);
}

/** Subscribe to auth state changes. Calls cb(user|null) and returns the
 *  unsubscribe function. */
export function onAuth(cb) {
  return onAuthStateChanged(auth, cb);
}
