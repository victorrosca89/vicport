import { initFirebase, logout } from "./firebase.js?v=102";
const root = document.getElementById("settingsPage"), P = window.vpPrefs, FB = "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
const api = async () => (await import("./api.js?v=112")).Api;
const el = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent?.appendChild(e); return e; };
const card = (title, id) => { const c = el("section", "set-card", "", root); if (id) c.id = id; el("h2", "", title, c); return c; };
const field = (c, label, node) => { const l = el("label", "set-row", "", c); el("span", "", label, l); l.append(node); return node; };
const input = (c, label, type = "text") => { const i = el("input"); i.type = type; i.autocomplete = type === "password" ? "new-password" : "off"; return field(c, label, i); };
const button = (c, text, fn) => { const b = el("button", "btn btn-ghost", text, c); b.type = "button"; b.onclick = async () => { b.disabled = true; try { await fn(); } catch (e) { say(e.code === "auth/invalid-credential" || e.code === "auth/wrong-password" ? "Parola veche este greșită." : e.message); } b.disabled = false; }; return b; };
const toast = el("div", "set-toast", "", document.body); toast.setAttribute("role", "status"); let timer;
const say = (t) => { toast.textContent = t; toast.classList.add("on"); clearTimeout(timer); timer = setTimeout(() => toast.classList.remove("on"), 4000); };
const save = (k, v) => { P[k] = v; localStorage.setItem("vp-prefs", JSON.stringify(P)); sessionStorage.setItem("vp-saved", "1"); location.reload(); };
const top = el("header", "st-head", "", root); const ht = el("div", "st-head-txt", "", top); el("small", "", "VicPort · preferințele tale", ht); el("h1", "", "Setări", ht); el("p", "", "Preferințele de aspect se păstrează în acest browser. Contul și documentele sunt în cloud.", ht); el("span", "st-ver", "v101", top);
if (sessionStorage.getItem("vp-saved")) { sessionStorage.removeItem("vp-saved"); setTimeout(() => say("Salvat automat"), 100); }

const snd = card("Sunet de apel"), ring = field(snd, "Ton", el("select")), test = new Audio();
[1, 2, 3, 4].forEach((i) => ring.add(new Option("Ton " + i, i))); ring.value = localStorage.getItem("vp-ring") || "1";
ring.onchange = () => { localStorage.setItem("vp-ring", ring.value); test.pause(); say("Salvat"); };
const vol = input(snd, "Volum", "range"); vol.min = 0; vol.max = 100; vol.value = localStorage.getItem("vp-vol") ?? 80; vol.onchange = () => { localStorage.setItem("vp-vol", vol.value); say("Salvat"); };
const notifSel = field(snd, "Sunet de notificare", el("select"));
notifSel.add(new Option("Clopoțel cristalin (recomandat)", "bell")); notifSel.add(new Option("Clasic", "classic"));
notifSel.value = localStorage.getItem("vp-notify-sound") || "bell";
notifSel.onchange = () => { localStorage.setItem("vp-notify-sound", notifSel.value); say("Salvat"); };
const listen = (text, file) => button(snd, text, async () => { test.pause(); test.src = `assets/sounds/${file()}`; test.volume = vol.value / 100; await test.play(); });
listen("Redă tonul de apel", () => "ring" + ring.value + ".mp3");
listen("Redă sunetul de notificare", () => (localStorage.getItem("vp-notify-sound") === "classic" ? "notify.mp3" : "bell.wav"));
button(snd, "Oprește", async () => test.pause());
el("p", "set-hint", "Clopoțelul cristalin se aude la mesaje noi, cereri de intrare în apel și notificări. Tonul de apel rămâne separat, pentru când te sună cineva.", snd);
// Notificări push: ajung și cu site-ul închis (mesaje, cereri și apeluri).
const pushCard = card("Notificări și push"); el("p", "set-hint", "", pushCard);
const pushRow = el("div", "set-actions", "", pushCard);
const pushState = el("p", "set-hint", "Se verifică…", pushCard);
(async () => {
  try {
    const P = await import("./push.js?v=110");
    if (!P.pushSupported()) { pushState.textContent = "Browserul nu suportă notificări push. Notificările din site și clopoțelul funcționează în continuare."; return; }
    const draw = () => { const on = P.isSubscribed(); pushState.textContent = on ? "Notificările push sunt active pe acest dispozitiv — primești mesaje și apeluri și când site-ul este închis." : "Notificările push sunt oprite. Activează-le ca să primești mesaje și apeluri și cu site-ul închis."; };
    button(pushRow, "Activează notificările", async () => { const ok = await P.enablePush(); say(ok ? "Notificările push au fost activate." : "Permisiunea nu a fost acordată."); draw(); });
    button(pushRow, "Oprește notificările", async () => { await P.disablePush(); say("Notificările push au fost oprite."); draw(); });
    button(pushRow, "Trimite o notificare de probă", async () => {
      const { getIdToken } = await import("./firebase.js?v=102");
      const r = await fetch(window.VICPORT_API_BASE + "/api/push/test", { method: "POST", headers: { Authorization: "Bearer " + (await getIdToken()) } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.detail || "Proba nu a putut fi trimisă.");
      say("Notificarea de probă a plecat către " + d.devices + (d.devices === 1 ? " dispozitiv." : " dispozitive.") + " Verifică notificările sistemului.");
    });
    draw();
  } catch (e) { pushState.textContent = "Notificările push nu sunt disponibile: " + e.message; }
})();
const themeCard = card("Mod întunecat"), theme = field(themeCard, "Temă", el("select")); theme.add(new Option("Luminoasă", "")); theme.add(new Option("Întunecată", "dark")); theme.value = localStorage.getItem("vp-theme") || "";
theme.onchange = () => { localStorage.setItem("vp-theme", theme.value); document.documentElement.dataset.theme = theme.value; };
const rep = card("Raportează o problemă"), where = field(rep, "Pagina", el("select")); ["Feed", "Apel", "Chat", "Grupuri", "Calendar", "Studio", "Setări", "Alta"].forEach((v) => where.add(new Option(v)));
const part = field(rep, "Secțiunea", el("input")), what = field(rep, "Descrierea problemei (obligatoriu)", el("textarea"));
button(rep, "Trimite în chat", async () => { if (!what.value.trim()) throw new Error("Descrie problema."); location.href = "chat.html?ask=" + encodeURIComponent(`Problemă pe pagina ${where.value}, secțiunea ${part.value || "-"}: ${what.value.trim()}`); });
el("p", "set-hint", "Captura de ecran o poți atașa apoi în chat.", rep);
const acc = card("Cont și profil"), note = el("p", "", "Se încarcă contul…", acc);
(async () => {
  const auth = await initFirebase(); await auth?.authStateReady(); const user = auth?.currentUser;
  if (!user) { note.textContent = "Autentifică-te ca să-ți modifici contul și să exporți datele."; const a = el("a", "btn btn-dark", "Autentificare", acc); a.href = "index.html?login=1"; return; }
  note.textContent = user.email;
  const A = await api(), F = await import(FB);
  const name = input(acc, "Nume"), handle = input(acc, "Nume de utilizator"), bio = field(acc, "Descriere", el("textarea"));
  name.value = user.displayName || "";
  button(acc, "Salvează profilul", async () => { const body = {}; if (name.value.trim()) body.displayName = name.value.trim(); if (handle.value) body.username = handle.value.toLowerCase(); if (bio.value) body.bio = bio.value;
    await A.updateProfile(body); if (body.displayName) await F.updateProfile(user, { displayName: body.displayName }); await user.reload(); await user.getIdToken(true); name.value = auth.currentUser.displayName || ""; say("Profil salvat."); });
  const pf = el("a", "btn btn-ghost", "Schimbă avatarul și coperta", acc); pf.href = "profile.html?uid=" + encodeURIComponent(user.uid);
  const sec = card("Securitate");
  const old = input(sec, "Parola veche", "password"), next = input(sec, "Parola nouă", "password"), mail = input(sec, "E-mail nou", "email");
  const reauth = () => F.reauthenticateWithCredential(user, F.EmailAuthProvider.credential(user.email, old.value));
  button(sec, "Schimbă parola", async () => { if (next.value.length < 8) throw new Error("Parola nouă trebuie să aibă cel puțin 8 caractere."); await reauth(); await F.updatePassword(user, next.value); old.value = next.value = ""; say("Parola a fost schimbată."); });
  button(sec, "Schimbă e-mailul", async () => { await reauth(); await F.verifyBeforeUpdateEmail(user, mail.value); say("Confirmă din linkul trimis pe noua adresă."); });
  button(sec, "Nu știu parola veche", async () => { location.href = "chat.html?ask=" + encodeURIComponent("Salut! Nu îmi mai știu parola și am nevoie de ajutor."); });
  el("p", "set-hint", "Sesiunea curentă: " + (navigator.userAgentData?.platform || navigator.platform) + ". Celelalte dispozitive sunt deconectate în cel mult o oră.", sec);
  button(sec, "Deconectează toate sesiunile", async () => { await A.revokeSessions(); await logout(); location.reload(); });
  const exp = card("Exportă datele mele"); el("p", "set-hint", "Un zip cu profilul, postările, comentariile, aprecierile, mesajele, activitatea și fișierele tale.", exp);
  const fmt = field(exp, "Format", el("select")); ["json", "txt"].forEach((v) => fmt.add(new Option(v.toUpperCase(), v)));
  const withFiles = input(exp, "Include și fișierele (până la 150 MB)", "checkbox");
  button(exp, "Descarcă arhiva", async () => { say("Se pregătește arhiva…");
    const r = await fetch(`${window.VICPORT_API_BASE}/api/export?format=${fmt.value}&files=${withFiles.checked ? 1 : 0}`, { headers: { Authorization: "Bearer " + (await user.getIdToken()) } });
    if (!r.ok) throw new Error("Exportul a eșuat (" + r.status + "): " + ((await r.json().catch(() => ({}))).detail || "serverul nu a dat detalii"));
    const a = el("a"); a.href = URL.createObjectURL(await r.blob()); a.download = "vicport-date.zip"; a.click(); });
  if (!user.providerData.some((p) => p.providerId === "password")) {
    const np = field(sec, "Adaugă o parolă (contul folosește doar Google)", el("input")); np.type = "password"; np.autocomplete = "new-password";
    button(sec, "Adaugă parola", async () => { if (np.value.length < 8) throw new Error("Parola trebuie să aibă cel puțin 8 caractere.");
      await F.reauthenticateWithPopup(user, new F.GoogleAuthProvider());
      await F.linkWithCredential(user, F.EmailAuthProvider.credential(user.email, np.value)); say("Parola a fost adăugată. Poți intra cu Google sau cu parola."); setTimeout(() => location.reload(), 1500); });
  }
  root.insertBefore(sec, look); root.insertBefore(exp, about);
})().catch((e) => (note.textContent = "Contul nu s-a putut încărca: " + e.message));

const look = card("Aspect și personalizare");
el("p", "set-hint", "Local, în acest browser. Se salvează automat (afișarea postărilor se sincronizează cu contul).", look);
const choose = (label, key, options) => { const s = field(look, label, el("select")); options.forEach(([v, t]) => s.add(new Option(t, v))); s.value = P[key]; s.onchange = () => save(key, s.value); };
const check = (label, key) => { const i = input(look, label, "checkbox"); i.checked = P[key]; i.onchange = () => save(key, i.checked); };
choose("Densitatea interfeței", "density", [["compact", "Compact"], ["normal", "Normal"], ["relaxed", "Relaxat"]]);
choose("Dimensiunea textului", "size", [["90", "Mic"], ["100", "Normal"], ["115", "Mare"]]);
choose("Fontul interfeței", "font", [["default", "VicPort"], ["serif", "Serif"], ["system", "Sistem"], ["mono", "Monospace"]]);
choose("Culoarea de accent", "accent", [["#24558c", "Albastru"], ["#0f766e", "Turcoaz"], ["#2f6b3f", "Verde"], ["#7c3aed", "Violet"], ["#b4235a", "Zmeură"], ["#b45309", "Chihlimbar"]]);
choose("Emoji", "emoji", [["vicport", "VicPort"], ["system", "Ale sistemului"]]);
check("Animații", "anim"); check("Efecte de iarnă", "season"); check("Efecte vizuale reduse", "reduce"); check("Previzualizarea fișierelor", "preview"); check("Linkurile externe în filă nouă", "newtab");
el("p", "set-hint", "Tipul de sticlă pentru bare și butoane:", look);
const pick = el("div", "vp-glasspick", "", look);
[["liquid", "Liquid Glass"], ["frosted", "Mat"], ["dark", "Întunecat"], ["off", "Fără sticlă"]].forEach(([kind, label]) => {
  const b = el("button", "", "", pick); b.type = "button"; b.dataset.kind = kind;
  const back = el("span", "lg-back", "", b); back.dataset.glass = kind; el("span", "lg-sample", "Text", back); el("span", "", label, b);
  b.setAttribute("aria-pressed", String((document.documentElement.dataset.glass || "liquid") === kind));
  b.onclick = () => { try { localStorage.setItem("vp-glass-kind", kind); } catch {} document.documentElement.dataset.glass = kind;
    pick.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); say("Salvat pe acest dispozitiv."); };
});
const view = field(look, "Afișarea postărilor", el("select")); [["list", "List"], ["tiles", "Tiles"], ["gallery", "Gallery"]].forEach(([v, t]) => view.add(new Option(t, v)));
view.value = localStorage.getItem("vp-view") || "tiles";
view.onchange = async () => { localStorage.setItem("vp-view", view.value); try { await (await api()).setPrefs({ feedView: view.value }); } catch {} say("Salvat."); };
button(look, "Resetează preferințele", async () => { localStorage.removeItem("vp-prefs"); localStorage.removeItem("vp-view"); location.reload(); });

const keys = card("Scurtături", "scurtaturi");
[["G apoi F", "Feed"], ["G apoi C", "Chat"], ["G apoi S", "Setări"], ["G apoi V", "Salvate"], ["G apoi I", "Inbox"], ["/", "Căutare"], ["?", "Lista scurtăturilor"]].forEach(([k, t]) => { const r = el("div", "set-row", "", keys); el("span", "", t, r); const keysBox = el("span", "set-keys", "", r); k.split(" apoi ").forEach((x) => el("kbd", "", x, keysBox)); });

const about = card("Despre VicPort");
el("p", "", "Versiunea web v101 · aplicația 3.2.0 · ultima actualizare: 1 ianuarie 2027.", about);
[["Jurnalul modificărilor", "v101: blocare temporară a paginilor din Studio Admin, notificări push reparate, contorul „0 s” eliminat, fără postări demonstrative la erori de rețea, apeluri cu cod și link, aprobare și programare în calendar, raport după apel, „Ridică mâna”, 123P reparat, zoom în fullscreen, Picture-in-Picture, sunet nou de clopoțel cristalin, notificări push. 28: Setări, export de date, scurtături. 27: formatare reparată, previzualizare în chat, pagini 404 și offline. 25: adrese curate, criptarea mesajelor."],
 ["Termeni și condiții", "Folosește platforma legal și respectuos. Nu publica și nu trimite conținut care nu îți aparține sau care dăunează altora. Administratorul poate modera conținutul."],
 ["Politica de confidențialitate", "Păstrăm datele contului, postările, mesajele și fișierele (Firebase și Backblaze). Mesajele de chat sunt criptate în baza de date, dar administratorul le poate citi. Poți exporta datele de aici și poți cere ștergerea lor prin chat."],
 ["Contact și suport", "victorrosca89@gmail.com · +373 (69) 048176 · sau prin chat."],
 ["Credite și copyright", "© 2027 VicPort, Roșca Victor."]].forEach(([t, body]) => { const d = el("details", "", "", about); el("summary", "", t, d); el("p", "", body, d); });
if (location.hash === "#scurtaturi") keys.scrollIntoView();

// Termeni și condiții: toți îi citesc, doar adminul îi editează
(() => {
  [...about.querySelectorAll("details")].find((x) => x.querySelector("summary").textContent === "Termeni și condiții")?.remove();
  const d = card("Termeni și condiții"); d.id = "termeni";
  el("p", "set-hint admin-only", "Ești administrator: poți edita textul. Modificarea apare imediat tuturor.", d);
  let text = window.vpTerms;
  const view = el("p", "", text, d); view.className = "terms-view"; view.tabIndex = 0;
  const area = el("textarea", "", "", d); area.rows = 20; area.maxLength = 40000; area.hidden = true; area.setAttribute("aria-label", "Textul termenilor");
  area.style.cssText = "width:100%;box-sizing:border-box;padding:12px;border-radius:10px;font:14px/1.6 var(--font-ui)";
  const mode = (on) => { area.hidden = ok.hidden = no.hidden = !on; view.hidden = edit.hidden = on; };
  const edit = button(d, "Editează termenii", async () => { area.value = text; mode(true); });
  const ok = button(d, "Salvează termenii", async () => {
    if (!area.value.trim()) throw new Error("Textul nu poate fi gol.");
    const { getIdToken } = await import("./firebase.js?v=102");
    const fd = new FormData(); fd.append("text", area.value.trim());
    const r = await fetch(window.VICPORT_API_BASE + "/api/terms", { method: "POST", headers: { Authorization: "Bearer " + (await getIdToken()) }, body: fd });
    if (!r.ok) throw new Error(r.status === 404 ? "Serverul nu are încă editorul. Urcă backend/app.py pe Hugging Face." : "Nu s-a salvat (eroare " + r.status + ").");
    text = view.textContent = area.value.trim(); mode(false); say("Termenii au fost salvați.");
  });
  const no = button(d, "Renunță", async () => mode(false));
  [edit, ok, no].forEach((b) => b.classList.add("admin-only")); mode(false);
  fetch(window.VICPORT_API_BASE + "/api/terms").then((r) => r.json()).then((j) => { if (j.text) text = view.textContent = j.text; }).catch(() => {});
})();

// Moderare (doar admin): blocare după e-mail și raportări
(() => {
  const c = card("Moderare"); c.remove(); // mutat doar în Studio Admin
  const call = async (path, data) => { const { getIdToken } = await import("./firebase.js?v=102"); let body; if (data) { body = new FormData(); Object.entries(data).forEach(([k, v]) => body.append(k, v)); }
    const r = await fetch(window.VICPORT_API_BASE + path, { method: data ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.detail || "Eroare " + r.status); return j; };
  const mail = input(c, "E-mailul utilizatorului", "email");
  [["Blochează", true], ["Deblochează", false]].forEach(([t, banned]) => button(c, t, async () => { if (!mail.value || !confirm(t + " " + mail.value + "?")) return; await call("/api/moderation/ban", { email: mail.value, banned }); say("Gata: " + mail.value); }));
  const list = el("div", "", "", c);
  const load = async () => { const { items } = await call("/api/reports"); list.textContent = items.length ? "" : "Nu există raportări deschise.";
    items.forEach((x) => { const row = el("div", "", "", list); el("p", "", `${x.email || "?"}: ${x.reason}`, row);
      if (x.url.startsWith(location.origin)) { const a = el("a", "btn btn-ghost", "Deschide pagina", row); a.href = x.url; }
      button(row, "Rezolvat", async () => { await call("/api/reports/close", { id: x.id }); await load(); }); }); };
  button(c, "Arată raportările", load);
})();

// Mod reparații (doar admin)
(() => {
  const c = card("Mod reparații"); c.remove(); // mutat doar în Studio Admin
  el("p", "set-hint", "Când e pornit, intră doar administratorii și adresele din listă.", c);
  const onRow = el("label", "set-row", "", c); el("span", "", "Ascunde platforma", onRow); const on = el("input", "", "", onRow); on.type = "checkbox";
  const msg = input(c, "Mesajul afișat");
  let state = null;
  const call = async (path, options = {}) => { const { getIdToken } = await import("./firebase.js?v=102");
    const r = await fetch(window.VICPORT_API_BASE + path, { ...options, headers: { Authorization: "Bearer " + (await getIdToken()) } });
    if (!r.ok) throw new Error(r.status === 404 ? "Urcă întâi noul backend/app.py pe Hugging Face." : "Nu s-a salvat (eroare " + r.status + ")."); return r.json(); };
  const push = async (next) => { if (!state) throw new Error("Setările nu s-au încărcat. Reîncarcă pagina.");
    const body = new FormData(); body.append("on", next.on); body.append("message", next.message); body.append("emails", next.emails.join("\n"));
    await call("/api/maintenance", { method: "POST", body }); state = next; draw(); };
  button(c, "Salvează starea și mesajul", async () => {
    if (on.checked && !confirm("Ascunzi platforma pentru toți ceilalți?")) return;
    await push({ ...state, on: on.checked, message: msg.value }); say(on.checked ? "Platforma este ascunsă." : "Platforma este vizibilă.");
  });
  el("h3", "", "Cine are acces", c);
  const add = input(c, "Scrie un e-mail și apasă Enter", "email"), list = el("ul", "mail-list", "", c);
  const clean = (v) => { const m = v.trim().toLowerCase(); if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(m)) throw new Error("Adresa nu este validă."); return m; };
  const enter = (field, fn) => field.addEventListener("keydown", async (e) => { if (e.key !== "Enter" || e.isComposing) return; e.preventDefault(); field.disabled = true;
    try { await fn(clean(field.value)); } catch (err) { say(err.message); } field.disabled = false; if (field.isConnected) field.focus(); });
  enter(add, async (m) => { if (state?.emails.includes(m)) throw new Error("Adresa este deja în listă."); await push({ ...state, emails: [...(state?.emails || []), m] }); add.value = ""; say("Adăugat: " + m); });
  function draw() {
    list.textContent = ""; if (!state.emails.length) el("li", "", "Lista este goală.", list);
    state.emails.forEach((m) => { const li = el("li", "", "", list); el("span", "", m, li);
      button(li, "Editează", async () => { li.textContent = ""; const f = el("input", "", "", li); f.type = "email"; f.value = m; f.setAttribute("aria-label", "Editează adresa, apoi Enter"); f.focus();
        enter(f, async (n) => { await push({ ...state, emails: [...new Set(state.emails.map((x) => (x === m ? n : x)))] }); say("Modificat."); }); button(li, "Renunță", async () => draw()); });
      button(li, "Șterge", async () => { if (confirm("Ștergi " + m + "?")) await push({ ...state, emails: state.emails.filter((x) => x !== m) }); }); });
  }
  const load = () => call("/api/maintenance/settings").then((m) => { state = m; on.checked = m.on; msg.value = m.message; draw(); });
  new MutationObserver((_, o) => { if (document.body.classList.contains("is-admin")) { o.disconnect(); load().catch((e) => say(e.message)); } }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();

// Cuprins: un buton pentru fiecare secțiune, în ordinea în care apar
(() => {
  const nav = document.createElement("nav"); nav.className = "set-nav"; nav.setAttribute("aria-label", "Secțiuni");
  root.querySelector(".st-head").after(nav);
  const draw = () => { nav.textContent = ""; root.querySelectorAll(".set-card").forEach((c) => { const h = c.querySelector("h2"); if (!h) return;
    const b = el("button", c.classList.contains("admin-only") ? "admin-only" : "", h.textContent, nav); b.type = "button"; b.onclick = () => c.scrollIntoView({ behavior: "smooth" }); }); };
  new MutationObserver(draw).observe(root, { childList: true }); draw();
  if (location.hash === "#termeni") setTimeout(() => document.getElementById("termeni")?.scrollIntoView(), 400);
})();
