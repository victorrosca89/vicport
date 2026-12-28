// ======================================================================
// VicPort — Firebase client (Auth)
// Config-ul real (apiKey etc.) e preluat LIVE de la backend, nu e
// hardcodat în acest fișier.
// ======================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, sendEmailVerification, signOut, onAuthStateChanged, updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

let app, auth, googleProvider;
let _ready = null;

export function initFirebase() {
  if (_ready) return _ready;
  _ready = fetch(`${window.VICPORT_API_BASE}/api/firebase-web-config`)
    .then(r => r.json())
    .then(cfg => {
      if (!cfg.apiKey || String(cfg.apiKey).includes("PUNE_AICI")) {
        console.warn("VicPort: Firebase Web Config necompletat pe server.");
        return null;
      }
      app = initializeApp(cfg);
      auth = getAuth(app);
      googleProvider = new GoogleAuthProvider();
      return auth;
    })
    .catch(e => {
      console.warn("VicPort: Firebase config indisponibil (backend deconectat).", e);
      return null;
    });
  return _ready;
}

function requireAuth() {
  if (!auth) throw new Error("Backend-ul nu este conectat — autentificarea nu e disponibilă momentan.");
  return auth;
}

export async function registerWithEmail(email, password, displayName) {
  await initFirebase();
  const a = requireAuth();
  const cred = await createUserWithEmailAndPassword(a, email, password);
  if (displayName) await updateProfile(cred.user, { displayName });
  return cred.user;
}

export async function loginWithEmail(email, password) {
  await initFirebase();
  const a = requireAuth();
  const cred = await signInWithEmailAndPassword(a, email.trim().replace(/@vicport$/i, "@vicport.local"), password);
  return cred.user;
}

export async function loginWithGoogle() {
  await initFirebase();
  const a = requireAuth();
  const cred = await signInWithPopup(a, googleProvider);
  return cred.user;
}

export async function resetPassword(email) {
  await initFirebase();
  const a = requireAuth();
  await sendPasswordResetEmail(a, email);
}

export async function sendVerification() {
  await initFirebase();
  await sendEmailVerification(requireAuth().currentUser);
}

export async function logout() {
  await initFirebase();
  if (!auth) return;
  await signOut(auth);
}

export async function getIdToken() {
  await initFirebase();
  if (!auth || !auth.currentUser) return null;
  return await auth.currentUser.getIdToken();
}

export function onAuthChange(callback) {
  initFirebase().then(async () => {
    if (!auth) return callback(null);
    // Așteptăm restaurarea sesiunii din browser ÎNAINTE de primul apel, ca paginile
    // să nu creadă că utilizatorul e deconectat în timp ce Firebase încă se încarcă.
    try { await auth.authStateReady(); } catch {}
    onAuthStateChanged(auth, callback);
  }).catch(() => callback(null));
}

export function getAuthInstance() { return auth; }
