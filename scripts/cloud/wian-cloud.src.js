/* WIAN accounts: Firebase Auth + Firestore Lite, bundled into /assets/js/vendor/wian-cloud.js
   Build: see scripts/cloud/README.md. Exposes window.WianCloud.
   Each customer has one document: users/{uid} = { name, phone, consent, car, wishlist, removed, updated }.
   Security rules (firestore.rules) only let a signed-in customer read and write their own document. */
import { initializeApp } from "firebase/app";
import {
  initializeAuth, browserLocalPersistence, browserPopupRedirectResolver, onAuthStateChanged,
  GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, sendEmailVerification, updateProfile, signOut as fbSignOut, deleteUser
} from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, deleteDoc } from "firebase/firestore/lite";

let app, auth, db, current = null, readyResolve;
const ready = new Promise((r) => (readyResolve = r));
const listeners = [];

function init(cfg) {
  if (app) return ready;
  app = initializeApp(cfg);
  auth = initializeAuth(app, { persistence: browserLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  db = getFirestore(app);
  let first = true;
  onAuthStateChanged(auth, (u) => {
    current = u ? { uid: u.uid, email: u.email || "", name: u.displayName || "", verified: !!u.emailVerified, provider: (u.providerData[0] || {}).providerId || "" } : null;
    try { if (current) localStorage.setItem("wian-cloud", "1"); else localStorage.removeItem("wian-cloud"); } catch (e) {}
    if (first) { first = false; readyResolve(current); }
    listeners.forEach((cb) => { try { cb(current); } catch (e) {} });
  });
  return ready;
}

const need = () => { if (!auth.currentUser) throw new Error("Not signed in"); return auth.currentUser; };
const ref = () => doc(db, "users", need().uid);

window.WianCloud = {
  init,
  ready: () => ready,
  user: () => current,
  onUser: (cb) => listeners.push(cb),
  signInGoogle: () => signInWithPopup(auth, new GoogleAuthProvider()),
  signUpEmail: async (email, pw, name) => {
    const c = await createUserWithEmailAndPassword(auth, email, pw);
    if (name) await updateProfile(c.user, { displayName: name });
    try { await sendEmailVerification(c.user); } catch (e) {}
    return c;
  },
  signInEmail: (email, pw) => signInWithEmailAndPassword(auth, email, pw),
  resetPassword: (email) => sendPasswordResetEmail(auth, email),
  signOut: () => fbSignOut(auth),
  load: async () => { const s = await getDoc(ref()); return s.exists() ? s.data() : null; },
  save: async (data) => setDoc(ref(), Object.assign({}, data, { updated: Date.now() }), { merge: true }),
  deleteAccount: async () => { const u = need(); await deleteDoc(ref()); await deleteUser(u); }
};
