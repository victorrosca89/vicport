// Ecranul „în reparații”. Serverul decide cine are acces.
import { initFirebase, getIdToken, loginWithEmail, loginWithGoogle, logout, sendVerification, registerWithEmail } from "./firebase.js?v=v54";
const API = window.VICPORT_API_BASE || "https://victorrosca89-room89.hf.space";
let box = null;
function show(message, user) {
  if (box) return;
  box = document.body.appendChild(document.createElement("div")); box.className = "mnt"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
  box.innerHTML = `<div class="mnt-card"><img src="assets/logo-144.png" width="72" height="72" alt=""><h1>Suntem în reparații</h1><p class="mnt-msg">Revenim curând.</p>
    <button type="button" class="btn btn-dark" data-google style="width:100%">Continuă cu Google</button>
    <details><summary>Intră cu e-mail și parolă</summary><form><input type="email" placeholder="E-mail" autocomplete="username" required><input type="password" placeholder="Parola" autocomplete="current-password" required>
    <button class="btn btn-dark">Intră</button><button type="button" class="btn btn-ghost" data-new>Nu am cont: creează unul</button></form></details>
    <button type="button" class="btn btn-dark" data-verify hidden>Trimite e-mail de confirmare</button><button type="button" class="btn btn-ghost" data-out hidden>Ieși din cont</button><p class="mnt-err" role="alert"></p></div>`;
  if (message) box.querySelector(".mnt-msg").textContent = message;
  [...document.body.children].forEach((e) => e !== box && (e.inert = true));
  document.documentElement.style.overflow = "hidden";
  const run = async (fn) => { try { await fn(); location.reload(); } catch (e) { box.querySelector(".mnt-err").textContent = {
    "auth/popup-blocked": "Fereastra Google a fost blocată. Permite ferestrele pop-up sau deschide site-ul în Chrome ori Edge.",
    "auth/popup-closed-by-user": "Fereastra Google a fost închisă înainte de autentificare.",
    "auth/unauthorized-domain": "Domeniul " + location.hostname + " nu este autorizat în Firebase.",
    "auth/operation-not-allowed": "Autentificarea Google nu este activată în Firebase."
  }[e.code] || "Autentificarea nu a reușit: " + e.message; } };
  const form = box.querySelector("form");
  form.onsubmit = (e) => { e.preventDefault(); run(() => loginWithEmail(form[0].value, form[1].value)); };
  box.querySelector("[data-new]").onclick = () => form.reportValidity() && run(async () => { await registerWithEmail(form[0].value, form[1].value); await sendVerification(); alert("Cont creat. Confirmă e-mailul din mesajul primit (vezi și Spam), apoi revino."); });
  box.querySelector("[data-google]").onclick = () => run(loginWithGoogle);
  const out = box.querySelector("[data-out]");
  if (user) { out.hidden = false; out.onclick = () => run(logout); box.querySelector(".mnt-err").textContent = "Contul " + user.email + " nu are acces acum."; }
  if (user && !user.emailVerified) {
    const v = box.querySelector("[data-verify]"), note = box.querySelector(".mnt-err"); v.hidden = false;
    note.textContent = "E-mailul " + user.email + " nu este confirmat. Dacă ești pe lista de acces, confirmă-l, apoi reîncarcă pagina.";
    v.onclick = async () => { v.disabled = true; try { await sendVerification(); note.textContent = "Am trimis mesajul. Verifică și folderul Spam."; } catch (e) { v.disabled = false; note.textContent = "Nu s-a trimis: " + e.message; } };
  }
}
(async () => {
  const auth = await initFirebase().catch(() => null); await auth?.authStateReady?.();
  const user = auth?.currentUser;
  if (user && !user.emailVerified) { await user.reload(); if (user.emailVerified) await user.getIdToken(true); }
  const headers = user ? { Authorization: "Bearer " + (await getIdToken()) } : {};
  const state = await (await fetch(API + "/api/maintenance", { headers, cache: "no-store" })).json();
  if (state.on && !state.allowed) show(state.message, user);
  const why = { unlisted: "nu este pe lista de acces.", unverified: "este pe listă, dar e-mailul nu este confirmat.", blocked: "este blocat." }[state.reason];
  if (state.on && !state.allowed && user && why) box.querySelector(".mnt-err").textContent = "Contul " + user.email + " " + why;
})().catch(() => {});
