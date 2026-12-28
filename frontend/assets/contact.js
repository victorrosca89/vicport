const V = "?v=20261223d";
const api = async () => (await import("./api.js" + V)).Api;
const make = (tag, cls, text, parent) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; parent.appendChild(e); return e; };
const foot = document.querySelector(".footer");
if (foot) { const s = document.createElement("div"); s.className = "contact contact-links";
  s.innerHTML = `<a href="mailto:victorrosca89@gmail.com">victorrosca89@gmail.com</a><a href="tel:+37369048176">+373 (69) 048176</a>`; foot.prepend(s); }

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ADMIN = svg('<circle cx="12" cy="9" r="4"/><path d="M4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5M5 10V9a7 7 0 0 1 14 0v1"/><path d="M5 9v3M19 9v3c0 2-2 2.5-5 2.5"/>');
const open = make("button", "chat-open", "", document.body); open.innerHTML = `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden="true"><defs><filter id="admin-glass-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8"/></filter></defs><circle cx="16.5" cy="12.5" r="4.8" fill="currentColor" fill-opacity="0.45" filter="url(#admin-glass-blur)"/><path d="M16 7H19C20.6569 7 22 8.34315 22 10V15C22 16.6569 20.6569 18 19 18H18.5V20.5L15.5 18H13C11.8954 18 11 17.1046 11 16V15" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="2" y="3" width="14" height="12" rx="3.5" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 15V18L9 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.6 7.3C7.6 6.4 8.2 5.8 9.1 5.8C10 5.8 10.6 6.4 10.6 7.2C10.6 7.9 10.1 8.3 9.5 8.6C9.2 8.8 9 9.1 9 9.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="9" cy="11.6" r="0.9" fill="currentColor"/></svg>`; open.setAttribute("aria-label", "Chat cu administratorul");
const box = make("section", "chat-box", "", document.body); box.hidden = true; box.setAttribute("aria-label", "Chat cu administratorul");
const bar = make("div", "chat-bar", "", box);
make("span", "chat-avatar", "", bar).innerHTML = ADMIN;
const back = make("button", "btn btn-ghost btn-sm", "Înapoi", bar), title = make("b", "", "Administrator", bar);
const close = make("button", "btn btn-ghost btn-sm", "Închide", bar);
const list = make("div", "chat-list", "", box); list.setAttribute("aria-live", "polite");
const form = make("form", "chat-form", "", box);
const input = make("input", "", "", form); input.maxLength = 1000; input.placeholder = "Scrie un mesaj"; input.setAttribute("aria-label", "Mesaj");
const send = make("button", "chat-send", "", form); send.innerHTML = svg('<path d="M4 12l16-8-6 16-3-6z"/>'); send.setAttribute("aria-label", "Trimite");
const wrap = document.createElement("span"); wrap.className = "chat-field"; input.before(wrap); wrap.append(input);
const emo = make("button", "chat-emo", "", wrap); emo.type = "button"; emo.setAttribute("aria-label", "Emoji");
emo.innerHTML = '<img src="assets/emoji/1f913.png" width="24" height="24" alt="">';
emo.onpointerdown = (e) => e.preventDefault();
emo.onclick = (e) => { e.stopPropagation(); input.focus(); window.vpEmoji?.(undefined, emo); };
const file = make("input", "", "", form); file.type = "file"; file.hidden = true;
const clip = document.createElement("button"); clip.type = "button"; clip.className = "chat-clip"; clip.setAttribute("aria-label", "Atașează un fișier");
clip.innerHTML = svg('<path d="M20 11l-8 8a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8"/>'); form.prepend(clip);
clip.onclick = () => file.click();
file.onchange = async () => { const f = file.files[0], to = uid; if (!f || !data) return; clip.disabled = true;
  const msg = { id: "tmp" + Date.now(), text: f.name, to, fromAdmin: data.admin, sending: true }; pending.push(msg); pop(); draw(); list.scrollTop = list.scrollHeight;
  try { const A = await api(), { key } = await A.uploadFile(f, "chat"); await A.chatSend(f.name.slice(0, 1000), to, key); }
  catch (err) { alert(err.message); }
  pending = pending.filter((m) => m !== msg); clip.disabled = false; file.value = ""; if (data) draw(); load(); };
let uid = null, timer = 0, data = null, pending = [], seen = null, audio = null;
const note = (t) => { list.textContent = ""; data = null; make("p", "", t, list); };
const pop = () => { try { const a = new Audio("assets/sounds/" + (localStorage.getItem("vp-notify-sound") === "classic" ? "notify.mp3" : "bell.wav")); a.volume = Number(localStorage.getItem("vp-vol") ?? 80) / 100; a.play().catch(() => {}); } catch {} };
const profile = async () => { try { const id = data?.admin ? uid : await (await import("./app-common.js" + V)).getOwnerUid(); if (id) location.href = "profile.html?uid=" + encodeURIComponent(id); } catch {} };
const groupsLink = Object.assign(document.createElement("a"), { className: "btn btn-ghost chat-groups", textContent: "Grupuri", href: new URL("../grupuri.html", import.meta.url).href }); queueMicrotask(() => title.after(groupsLink));
title.className = "chat-name"; title.tabIndex = 0; title.onclick = profile; title.onkeydown = (e) => e.key === "Enter" && profile();
const shownText = new Map();
// text codat care se descifrează în mesajul nou
const scramble = (el, text) => { const chars = Array.from(text), pool = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&*+=?<>", start = performance.now();
  const step = (t) => { const done = Math.floor(Math.max(0, t - start - 250) / 700 * chars.length);
    el.textContent = chars.map((c, i) => (i < done || c === " " ? c : pool[Math.floor(Math.random() * pool.length)])).join("");
    if (done < chars.length && el.isConnected) requestAnimationFrame(step); else el.textContent = text; };
  requestAnimationFrame(step); };
const popOut = async (ids) => { const gone = [...list.querySelectorAll(".chat-msg")].filter((e) => ids.includes(e.dataset.id));
  if (!gone.length) return; gone.forEach((e) => e.classList.add("out")); await new Promise((r) => setTimeout(r, 320)); };
const links = new Map();
const linkFor = async (key) => { const c = links.get(key); if (c && Date.now() - c.at < 240000) return c.url;
  const { url } = await (await api()).signedUrl(key, false); links.set(key, { url, at: Date.now() }); return url; };
function attach(p, m) {
  const name = m.text, ext = (name.split(".").pop() || "").toLowerCase();
  p.querySelector(".chat-text").remove();
  const card = document.createElement("span"); card.className = "chat-card"; p.prepend(card); card.onclick = (e) => e.stopPropagation();
  const row = make("button", "chat-file", "", card); row.type = "button"; row.setAttribute("aria-expanded", "false");
  make("b", "", ext.slice(0, 4).toUpperCase() || "?", row); make("span", "", name, row);
  const menu = make("span", "chat-menu", "", card); menu.hidden = true;
  row.onclick = () => { menu.hidden = !menu.hidden; row.setAttribute("aria-expanded", String(!menu.hidden)); };
  const option = (label, fn) => { const o = make("button", "", label, menu); o.type = "button"; o.onclick = async () => { try { await fn(); menu.hidden = true; } catch (err) { alert(err.message); } }; };
  option("Deschide", async () => {
    const url = await linkFor(m.fileKey), d = make("dialog", "vp-view", "", document.body), x = make("button", "btn btn-dark", "Închide", d);
    const tag = /^(png|jpe?g|gif|webp|avif)$/.test(ext) ? "img" : /^(mp4|webm|mov)$/.test(ext) ? "video" : /^(mp3|wav|ogg|m4a)$/.test(ext) ? "audio" : ext === "pdf" ? "iframe" : "";
    if (tag) { const v = make(tag, "", "", d); v.src = url; if (tag === "video" || tag === "audio") v.controls = true; } else make("p", "", "Acest tip de fișier nu se poate afișa. Folosește Descarcă.", d);
    x.onclick = () => d.close(); d.onclose = () => d.remove(); d.showModal();
  });
  option("Descarcă", async () => { location.href = (await (await api()).signedUrl(m.fileKey, true)).url; });
  if (/^(docx|xlsx|xls|csv|pptx|txt)$/.test(ext)) option("Previzualizează", async () => (await import("./app-common.js" + V)).openFilePreview({ name, key: m.fileKey }));
}
async function change(m, text) {
  if (!text) await popOut([m.id]);
  const old = { ...m };
  if (text) { m.text = text; if (!data.admin) m.edited = true; } else if (data.admin) data.items.splice(data.items.indexOf(m), 1); else Object.assign(m, { text: "", deleted: true });
  draw();
  try { await (await api()).chatEdit(old.id, text || null, uid); } catch (err) { alert(err.message); load(); }
}
function draw() {
  list.querySelectorAll(":scope > :not(.chat-msg)").forEach((e) => e.remove());
  box.classList.toggle("admin", !!data.admin); box.classList.toggle("thread", !!(data.admin && uid)); box.classList.toggle("threads", !!data.threads);
  back.hidden = !(data.admin && uid); form.hidden = Boolean(data.threads);
  if (data.threads) { title.textContent = "Mesaje primite"; list.textContent = "";
    data.threads.forEach((t) => { const b = make("button", "chat-thread", "", list); make("b", "", t.name, b); make("span", "", t.last, b);
      b.onclick = () => { uid = t.id; title.textContent = t.name; seen = null; list.textContent = ""; load(); }; });
    if (!data.threads.length) make("p", "", "Niciun mesaj încă.", list);
    return; }
  const all = [...data.items, ...pending.filter((m) => m.to === uid)], known = seen; seen = new Set(all.map((m) => m.id));
  const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  list.textContent = "";
  all.forEach((m) => { const mine = m.fromAdmin === data.admin;
    const p = make("p", "chat-msg" + (mine ? " mine" : "") + (known && !known.has(m.id) ? " pop" : "") + (m.sending ? " sending" : ""), "", list);
    p.dataset.id = m.id; const body = make("span", "chat-text", m.deleted ? "Mesajul a fost șters" : m.text, p);
    const before = shownText.get(m.id); shownText.set(m.id, m.deleted ? null : m.text);
    if (!m.deleted && before && before !== m.text) scramble(body, m.text);
    make("time", "", (m.edited && !m.deleted ? "Editat · " : "") + (m.sending ? "se trimite…" : m.createdAt ? new Date(m.createdAt).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" }) : ""), p);
    if (mine && !m.deleted && !m.sending) p.querySelector("time").append(data.seen && new Date(data.seen) >= new Date(m.createdAt) ? " · Văzut" : " · Trimis");
    if (mine && !m.deleted && !m.sending) make("button", "chat-more", "Opțiuni", p.querySelector("time"));
    if (m.fileKey && !m.deleted) attach(p, m);
    if (mine && !m.deleted && !m.sending) p.onclick = () => { if (p.querySelector(".chat-act")) return p.querySelector(".chat-act").remove();
      const act = make("span", "chat-act", "", p);
      make("button", "", "Editează", act).onclick = (e) => { e.stopPropagation(); const t = prompt("Editează mesajul", m.text); if (t && t.trim()) change(m, t.trim()); };
      make("button", "", "Șterge", act).onclick = (e) => { e.stopPropagation(); if (confirm("Ștergi mesajul?")) change(m, ""); }; };
  });
  if (!all.length) make("p", "", "Scrie întrebarea ta. Îți răspunde administratorul.", list);
  if (atEnd || !known) list.scrollTop = list.scrollHeight;
}
async function load() {
  if (box.hidden || list.querySelector(".chat-act")) return;
  try {
    const fb = await import("./firebase.js?v=101"), auth = await fb.initFirebase(); await auth?.authStateReady();
    if (!auth?.currentUser) { form.hidden = back.hidden = true; data = null; note("Chatul devine disponibil după autentificare, din butonul de sus."); return; }
    const asked = uid, next = await (await api()).chat(asked);
    if (asked !== uid || JSON.stringify(next) === JSON.stringify(data)) return;
    if (seen && next.items?.some((m) => !seen.has(m.id) && m.fromAdmin !== next.admin)) pop();
    if (data?.items && next.items) await popOut(data.items.filter((m) => !m.deleted && !next.items.some((n) => n.id === m.id && !n.deleted)).map((m) => m.id));
    if (asked !== uid) return;
    data = next; draw();
  } catch (err) {
    form.hidden = back.hidden = true; note(err instanceof TypeError ? "Chatul nu s-a putut încărca. Încearcă din nou." : err.message);
  }
}
// fereastra crește din buton și se strânge înapoi în el
const grow = (dir) => box.animate([{ transform: "translateY(40px) scale(.1)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)", direction: dir });
const show = (on) => { clearInterval(timer);
  if (on) { box.hidden = false; grow("normal"); seen = null; note("Se încarcă…"); load();  }
  else grow("reverse").onfinish = () => { box.hidden = true; }; };
open.onclick = () => matchMedia("(max-width: 820px)").matches ? (location.href = "chat.html") : show(box.hidden); close.onclick = () => show(false);
back.onclick = () => { uid = null; seen = null; list.textContent = ""; title.textContent = "Administrator"; load(); };
form.onsubmit = async (e) => { e.preventDefault(); const text = input.value.trim(); if (!text || !data) return; input.value = "";
  const msg = { id: "tmp" + Date.now(), text, to: uid, fromAdmin: data.admin, sending: true }; pending.push(msg); pop(); draw(); list.scrollTop = list.scrollHeight;
  try { await (await api()).chatSend(text, uid); const next = await (await api()).chat(msg.to); pending = pending.filter((m) => m !== msg);
    if (msg.to === uid) { seen = new Set(next.items.map((m) => m.id)); data = next; draw(); } }
  catch (err) { pending = pending.filter((m) => m !== msg); input.value = text; draw(); alert(err.message); } };
if (new URLSearchParams(location.search).has("chat")) setTimeout(() => show(true), 1500);

// verificare la 0,5 s: se cer date noi doar când s-a schimbat ceva pe server
let version = null, asking = false;
setInterval(async () => {
  if (asking || document.hidden || !window.VICPORT_API_BASE) return; asking = true;
  try { const { v } = await (await fetch(window.VICPORT_API_BASE + "/api/version", { cache: "no-store" })).json();
    if (version !== null && v !== version) { dispatchEvent(new Event("vp:changed")); await load(); await unread(); }
    version = v;
  } catch {} finally { asking = false; }
}, 500);

// punct roșu când a venit un mesaj și chatul e închis
let latest = "";
const seenKey = "vp-chat-seen";
async function unread() {
  try { latest = (await (await api()).chatUnread()).stamp;
    if (!box.hidden) localStorage.setItem(seenKey, latest);
    open.classList.toggle("has-new", !!latest && latest !== localStorage.getItem(seenKey)); } catch {}
}
open.addEventListener("click", () => { open.classList.remove("has-new"); if (latest) try { localStorage.setItem(seenKey, latest); } catch {} });
setTimeout(unread, 3000); setInterval(() => !document.hidden && unread(), 60000);

import("./firebase.js?v=101").then((f) => f.onAuthChange(() => { data = null; load(); }));
const page = document.getElementById("chatPage");
if (page) { page.appendChild(box); box.hidden = false; box.classList.add("in-page"); open.hidden = true; close.hidden = true; seen = null; note("Se încarcă…"); load(); }
const ask = new URLSearchParams(location.search).get("ask");
if (page && ask) input.value = ask.slice(0, 500);
