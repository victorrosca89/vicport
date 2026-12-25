// Sonerie de apel, anunț, cookie-uri și permisiunea pentru notificări.
import { initFirebase, getIdToken } from "./firebase.js?v=v52";
const API = window.VICPORT_API_BASE, page = new URL("../apel.html", import.meta.url).href;
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const card = (cls, text, ...actions) => { const d = document.body.appendChild(document.createElement("div")); d.className = "vp-pop " + cls; d.appendChild(document.createElement("p")).textContent = text;
  for (const [name, fn] of actions) { const b = d.appendChild(document.createElement("button")); b.type = "button"; b.textContent = name; b.onclick = () => { d.remove(); fn?.(); }; } return d; };
const ask = () => "Notification" in window && Notification.permission === "default" && card("ask", "Vrei notificări când te sună cineva?", ["Permite", () => Notification.requestPermission()], ["Mai târziu"]);
if (!get("vp-cookies")) card("cookie", "VicPort folosește cookie-uri și stocare locală pentru autentificare și preferințe.", ["Accept", () => { set("vp-cookies", "all"); ask(); }], ["Doar necesare", () => { set("vp-cookies", "min"); ask(); }]);
else ask();
fetch(API + "/api/announce").then((r) => r.json()).then((a) => {
  const box = document.getElementById("vpAnnounce"); if (box) box.value = a.text || "";
  if (a.text && get("vp-announce") !== String(a.at)) card("announce", a.text, ["Închide", () => set("vp-announce", a.at)]);
}).catch(() => {});
const save = document.getElementById("vpAnnounceSave");
if (save) save.onclick = async () => { const f = new FormData(); f.append("text", document.getElementById("vpAnnounce").value);
  const r = await fetch(API + "/api/announce", { method: "POST", body: f, headers: { Authorization: "Bearer " + (await getIdToken()) } }); save.textContent = r.ok ? "Publicat" : "Eroare"; };
let ringing = null, tone;
const stop = () => { clearInterval(tone); ringing?.el.remove(); ringing = null; };
const beep = () => { try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; g.gain.value = 0.08; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.5); o.onended = () => a.close(); } catch {} };
async function poll(auth) {
  try {
    if (auth.currentUser && !document.querySelector(".cl")) {
      const headers = { Authorization: "Bearer " + (await getIdToken()) };
      const c = (await (await fetch(API + "/api/calls", { headers })).json()).items?.find((x) => x.ring);
      if (ringing && ringing.id !== c?.id) stop();
      if (c && !ringing) {
        ringing = { id: c.id, el: card("ring", `${c.caller} te sună · ${c.name}`, ["Acceptă", () => { stop(); if (window.vpJoin) window.vpJoin(c.id); else location.href = page + "?join=" + c.id; }],
          ["Refuză", () => { clearInterval(tone); fetch(`${API}/api/calls/${c.id}/decline`, { method: "POST", headers }); }]) };
        beep(); tone = setInterval(beep, 1500);
        if (window.Notification?.permission === "granted") { const n = new Notification("Apel VicPort", { body: `${c.caller} · ${c.name}`, tag: c.id }); n.onclick = () => { window.focus(); location.href = page + "?join=" + c.id; }; }
      }
    }
  } catch {}
  setTimeout(() => poll(auth), 4000);
}
initFirebase().then((auth) => auth && poll(auth));

// Cont restricționat, termeni la primul acces, decor 2027.
if (!get("vp-2027-" + new Date().toDateString())) { set("vp-2027-" + new Date().toDateString(), 1);
  const t = document.body.appendChild(document.createElement("div")); t.className = "vp-2027"; t.textContent = "2027"; t.setAttribute("aria-hidden", "true"); setTimeout(() => t.remove(), 2200); }
const brand = document.querySelector(".brand"); if (brand) brand.appendChild(document.createElement("sup")).textContent = "2027";
initFirebase().then((auth) => auth && import("./firebase.js?v=v52").then((f) => f.onAuthChange(async (u) => {
  document.querySelector(".vp-terms")?.remove();
  if (!u) return;
  const headers = { Authorization: "Bearer " + (await getIdToken()) };
  const r = await fetch(API + "/api/account/state", { headers }); if (!r.ok) return;
  const s = await r.json();
  if (s.banned || s.until) return location.replace(new URL("../restricted.html", import.meta.url).href);
  if (s.termsOk) return;
  const custom = await fetch(API + "/api/terms").then((x) => x.json()).catch(() => ({}));
  const wrap = document.body.appendChild(document.createElement("div")); wrap.className = "vp-terms";
  const box = wrap.appendChild(document.createElement("div")); box.appendChild(document.createElement("h2")).textContent = "Termeni și condiții";
  box.appendChild(document.createElement("p")).textContent = custom.text || window.vpTerms || "";
  const yes = box.appendChild(document.createElement("button")), no = box.appendChild(document.createElement("button"));
  yes.textContent = "Accept"; yes.className = "btn btn-dark"; no.textContent = "Deconectare"; no.className = "btn btn-ghost";
  yes.onclick = async () => { if ((await fetch(API + "/api/account/accept-terms", { method: "POST", headers })).ok) wrap.remove(); };
  no.onclick = () => auth.signOut().then(() => wrap.remove());
})));
