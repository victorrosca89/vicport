// Sonerie de apel, cereri de aprobare, anunț, cookie-uri și permisiunea pentru notificări.
import { initFirebase, getIdToken, onAuthChange } from "./firebase.js?v=102";
import { syncPush, enablePush, pushSupported } from "./push.js?v=102";
import { callUrl } from "./call-links.js?v=103";
const API = window.VICPORT_API_BASE, page = callUrl();
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const card = (cls, text, ...actions) => { const d = document.body.appendChild(document.createElement("div")); d.className = "vp-pop " + cls; d.appendChild(document.createElement("p")).textContent = text;
  for (const [name, fn] of actions) { const b = d.appendChild(document.createElement("button")); b.type = "button"; b.textContent = name; b.onclick = () => { d.remove(); fn?.(); }; } return d; };
const ask = () => !get("vp-ask-call") && "Notification" in window && Notification.permission === "default" && (set("vp-ask-call", "1"), 1) && card("ask", "Vrei notificări când te sună cineva sau primești un mesaj (și cu site-ul închis)?", ["Permite", () => Notification.requestPermission().then(() => enablePush().catch(() => {}))], ["Mai târziu"]);
if (!get("vp-cookies")) card("cookie", "🍪 VicPort păstrează în browser doar ce e necesar: autentificarea și preferințele tale. Fără reclame.", ["Am înțeles", () => { set("vp-cookies", "ok"); ask(); }]);
else ask();
fetch(API + "/api/announce").then((r) => r.json()).then((a) => {
  const box = document.getElementById("vpAnnounce"); if (box) { box.value = a.text || ""; box.dispatchEvent(new Event("input")); }
  if (a.text && get("vp-announce") !== String(a.at)) card("announce", a.text, ["Închide", () => set("vp-announce", a.at)]);
}).catch(() => {});
const save = document.getElementById("vpAnnounceSave");
if (save) {
  const $ = (id) => document.getElementById(id), box = $("vpAnnounce"), clear = $("vpAnnounceClear");
  const draw = () => { $("annCount").textContent = `${box.value.length} / 500`; $("annDemo").textContent = box.value.trim() || "Scrie un mesaj și îl vezi aici."; };
  box.addEventListener("input", () => { $("annStatus").textContent = ""; draw(); }); draw();
  const send = async (text, done) => {
    save.disabled = clear.disabled = true; $("annStatus").textContent = "Se trimite…";
    try {
      const f = new FormData(); f.append("text", text);
      const r = await fetch(API + "/api/announce", { method: "POST", body: f, headers: { Authorization: "Bearer " + (await getIdToken()) } });
      if (!r.ok) throw 0;
      box.value = text; draw(); $("annStatus").textContent = done;
    } catch { $("annStatus").textContent = "Nu s-a trimis. Încearcă din nou."; }
    save.disabled = clear.disabled = false;
  };
  save.onclick = () => send(box.value.trim(), box.value.trim() ? "Publicat" : "Anunț retras");
  clear.onclick = () => send("", "Anunț retras");
}
let ringing = null, tone;
const stop = () => { clearInterval(tone); ringA.pause(); ringA.currentTime = 0; ringing?.el.remove(); ringing = null; };
const ringA = new Audio();
const beep = () => { if (!ringA.paused) return; ringA.src = new URL(`sounds/ring${+localStorage.getItem("vp-ring") || 1}.mp3`, import.meta.url).href; ringA.volume = (localStorage.getItem("vp-vol") ?? 80) / 100; ringA.play().catch(() => {}); };
const notifyAudio = () => { const a = new Audio(new URL("sounds/" + (get("vp-notify-sound") === "classic" ? "notify.mp3" : "bell.wav"), import.meta.url).href); a.volume = Number(get("vp-vol") ?? 80) / 100; return a; };
const said = new Set();
async function poll(auth) {
  try {
    if (auth.currentUser && !document.querySelector(".cl")) {
      const headers = { Authorization: "Bearer " + (await getIdToken()) };
      const items = (await (await fetch(API + "/api/calls", { headers })).json()).items || [];
      const c = items.find((x) => x.ring);
      if (ringing && ringing.id !== c?.id) stop();
      if (c && !ringing) {
        ringing = { id: c.id, el: card("ring", `${c.caller} te sună · ${c.name}`, ["Acceptă", () => { stop(); if (window.vpJoin) window.vpJoin(c.id); else location.href = page + "?join=" + c.id; }],
          ["Refuză", () => { clearInterval(tone); ringA.pause(); ringA.currentTime = 0; stop(); fetch(`${API}/api/calls/${c.id}/decline`, { method: "POST", headers }); }]) };
        beep(); tone = setInterval(beep, 1500);
        if (document.hidden && window.Notification?.permission === "granted") { const n = new Notification("Apel VicPort", { body: `${c.caller} · ${c.name}`, tag: c.id, icon: new URL("logo-180.png", import.meta.url).href }); n.onclick = () => { window.focus(); location.href = page + "?join=" + c.id; }; }
      }
      // Cereri de intrare în apelurile mele: popup cu Aprobă / Respinge + clopoțelul cristalin.
      for (const x of items) for (const r of x.requests || []) {
        const k = x.id + ":" + r.uid + ":" + r.at; if (said.has(k)) continue; said.add(k);
        notifyAudio().play().catch(() => {});
        const link = callUrl({ code: x.code || "" });
        const d = document.body.appendChild(document.createElement("div")); d.className = "vp-pop ask cl-req-pop"; d.setAttribute("role", "alert");
        const p = d.appendChild(document.createElement("p")); p.textContent = `🔔 ${r.name} cere să intre în apelul „${x.name}” (${x.code || ""}).`;
        const ok = d.appendChild(document.createElement("button")); ok.type = "button"; ok.textContent = "Aprobă";
        const no = d.appendChild(document.createElement("button")); no.type = "button"; no.textContent = "Respinge";
        const go = d.appendChild(document.createElement("a")); go.href = link; go.textContent = "Deschide apelul";
        const decide = async (yes) => {
          ok.disabled = no.disabled = true;
          try {
            const response = await fetch(`${API}/api/calls/${x.id}/approve`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ uid: r.uid, ok: yes }) });
            if (!response.ok) { const error = await response.json(); throw new Error(error.detail || "Decizia nu a putut fi trimisă."); }
            d.remove();
          } catch (error) { p.textContent = error.message; ok.disabled = no.disabled = false; }
        };
        ok.onclick = () => decide(true); no.onclick = () => decide(false);
        setTimeout(() => d.remove(), 60000);
        if (document.hidden && window.Notification?.permission === "granted") new Notification("Cerere de intrare în apel", { body: `${r.name} · ${x.name}`, tag: k });
      }
    }
  } catch {}
  setTimeout(() => poll(auth), 5000);
}
initFirebase().then((auth) => auth && poll(auth));
onAuthChange((u) => { if (u) setTimeout(() => syncPush(), 1500); });

// Cont restricționat, termeni la primul acces, decor 2027.
const nav = document.querySelector(".nav-links");
if (nav) for (const [href, text] of [["grupuri", "Chat"], ["calendar", "Calendar"], ["noutati", "Noutăți"]]) { const a = nav.appendChild(document.createElement("a")); a.href = new URL(`../${href}.html`, import.meta.url).href; a.textContent = text; }
if (!document.querySelector(".cl-bnav")) {
  const bar = document.body.appendChild(document.createElement("nav")); bar.className = "cl-bnav"; bar.setAttribute("aria-label", "Meniu principal");
  const sheet = document.body.appendChild(document.createElement("nav")); sheet.className = "cl-more"; sheet.hidden = true; sheet.setAttribute("aria-label", "Mai multe pagini");
  const I = { files: "M3 6h7l2 2h9v11H3z", chat: "M4 5h16v11H9l-5 4z", admin: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4", portofoliu: "M3 8h18v12H3zM8 8V5h8v3", download: "M12 4v11M7 11l5 5 5-5M5 20h14", termeni: "M6 3h9l4 4v14H6zM9 12h6M9 16h6", raportare: "M5 21V4h13l-2 4 2 4H5", index: "M3 11l9-8 9 8v10h-6v-6H9v6H3z", grupuri: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M18 14a6 6 0 014 7", apel: "M5 3h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z", inbox: "M3 5h18v14H3zM3 6l9 7 9-7", more: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    calendar: "M4 5h16v16H4zM4 10h16M8 2v5M16 2v5", despre: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7h.01", saved: "M6 3h12v18l-6-4-6 4z", studio: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3", settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4", noutati: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5", profile: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" };
  const here = (page) => location.pathname.endsWith(`/${page}.html`);
  const item = (parent, page, name, tag = "a") => { const a = parent.appendChild(document.createElement(tag)); if (tag === "a") { a.href = new URL(page === "index" ? "../index.html" : `../${page}.html`, import.meta.url).href; if (here(page)) a.setAttribute("aria-current", "page"); } a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[page]}"/></svg><span>${name}</span>`; return a; };
  item(bar, "index", "Feed"); item(bar, "grupuri", "Chat"); item(bar, "apel", "Apel"); item(bar, "inbox", "Inbox");
  const more = item(bar, "more", "Mai mult", "button"); more.type = "button"; more.setAttribute("aria-expanded", "false");
  const open = (on) => { sheet.hidden = !on; more.setAttribute("aria-expanded", String(on)); };
  more.onclick = () => {
    if (!sheet.hidden) return open(false);
    sheet.textContent = "";
    // Toate paginile, grupate. Admin apare doar conturilor de administrator.
    const admin = document.querySelector(".acc-admin") || localStorage.getItem("vp-admin") === "1";
    for (const [title, list] of [
      ["Conținut", [["saved", "Salvate"], ["files", "Fișiere"], ["noutati", "Noutăți"]]],
      ["Instrumente", [["studio", "Studio"], ["calendar", "Calendar"], ["chat", "Mesaje"], ...(admin ? [["admin", "Admin Studio"]] : [])]],
      ["Cont și platformă", [["profile", "Profil"], ["portofoliu", "Portofoliu"], ["despre", "Despre"], ["download", "Instalare"], ["termeni", "Termeni"], ["raportare", "Raportare"]]],
    ]) { sheet.appendChild(document.createElement("h2")).textContent = title; for (const [page, name] of list) item(sheet, page, name); }
    open(true);
  };
  addEventListener("click", (e) => { if (!sheet.contains(e.target) && !more.contains(e.target)) open(false); });
  addEventListener("keydown", (e) => e.key === "Escape" && open(false));
}
setInterval(async () => { try {
  const auth = await initFirebase(); if (!auth?.currentUser) return;
  const r = await fetch(API + "/api/calendar", { headers: { Authorization: "Bearer " + (await getIdToken()) } });
  for (const e of (await r.json()).items || []) { const late = Date.now() - Date.parse(e.start), key = "vp-ev-" + e.id;
    if (late < 0 || late > 600000 || get(key)) continue; set(key, 1); card("event", "Acum: " + e.title, ["Închide"]);
    if (window.Notification?.permission === "granted") new Notification("Calendar VicPort", { body: e.title, tag: e.id }); }
} catch {} }, 60000);
initFirebase().then((auth) => auth && onAuthChange(async (u) => {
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
}));

window.vpNotify = true;

// Notificare la ora evenimentului (cât timp VicPort este deschis)
if (window === top) setInterval(async () => { try {
  const auth = await initFirebase(); if (!auth?.currentUser) return;
  const r = await fetch(API + "/api/calendar", { headers: { Authorization: "Bearer " + (await getIdToken()) } }); if (!r.ok) return;
  for (const x of (await r.json()).items) { const late = Date.now() - new Date(x.start), key = "vp-ev-" + x.id;
    if (late < 0 || late > 300000 || localStorage.getItem(key)) continue;
    localStorage.setItem(key, "1"); notifyAudio().play().catch(() => {});
    if (window.Notification?.permission === "granted") new Notification("Calendar VicPort", { body: x.title, tag: key, icon: new URL("logo-180.png", import.meta.url).href });
    const box = document.body.appendChild(document.createElement("div")); box.className = "vp-pop"; box.setAttribute("role", "alert"); box.textContent = "📅 " + x.title; box.onclick = () => box.remove(); setTimeout(() => box.remove(), 30000); }
} catch {} }, 30000);

if (window !== top) document.documentElement.classList.add("embed");
// Linkurile către alte site-uri cer confirmare.
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]"); if (!a || a.closest(".vp-leave") || !/^https?:$/.test(a.protocol) || a.host === location.host) return;
  e.preventDefault(); e.stopPropagation();
  const d = document.body.appendChild(document.createElement("dialog")); d.className = "vp-view vp-leave";
  d.appendChild(document.createElement("h3")).textContent = "Părăsești VicPort"; d.appendChild(document.createElement("p")).textContent = a.href;
  const go = d.appendChild(document.createElement("a")); go.className = "btn btn-dark"; go.textContent = "Continuă"; go.href = a.href; go.target = "_blank"; go.rel = "noopener noreferrer";
  const no = d.appendChild(document.createElement("button")); no.className = "btn btn-ghost"; no.textContent = "Rămân aici";
  go.addEventListener("click", () => d.close()); no.onclick = () => d.close(); d.onclose = () => d.remove(); d.showModal();
}, true);
// Artă ASCII, câte una pe pagină.
const ART = { index: "  [ </> ] Tehnologie    ( @ ) Biologie    { * } Diverse\n  -----o-----o-----o-----o-----o-----o-----o-----", grupuri: " .------.      .------.\n | salut |  <>  | hey! |\n '--v----'      '----v-'", calendar: " _||___||_\n |  L M M |\n |  # . . |\n '-------'", inbox: " .-------.\n | \\   / |\n |  '-'  |\n '-------'", saved: "  ______\n /     //\n/_____//\n(____(/", despre: "  __      ___      ___          _\n  \\ \\    / (_)__  | _ \\___ _ _| |_\n   \\ \\/\\/ /| / _| |  _/ _ \\ '_|  _|\n    \\_/\\_/ |_\\__| |_| \\___/_|  \\__|", noutati: "   *  .  NOU  .  *\n  ---==[ VicPort ]==---", studio: "  .---.\n  | A |  ==>  [doc]\n  '---'", settings: "  [ o----- ]\n  [ ----o- ]\n  [ --o--- ]" };
const artPage = location.pathname.replace(/\/$/, "").split("/").pop().replace(".html", "");
const art = ART[artPage] ?? (document.querySelector("#tabs, [data-testid=feed]") ? ART.index : ""), host = document.querySelector("main");
if (art && host && window === top && artPage !== "grupuri") { const pre = document.createElement("pre"); pre.className = "ascii"; pre.setAttribute("aria-hidden", "true"); pre.textContent = art; host.prepend(pre); }
