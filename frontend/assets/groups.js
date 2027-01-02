import { initFirebase, getIdToken, sendVerification } from "./firebase.js?v=102";
import { unlock, encrypt, decrypt } from "./e2e.js?v=102";
let user, me;
const call = async (path, data) => { const body = data && new FormData(); for (const k in data) body.append(k, data[k]); const r = await fetch(window.VICPORT_API_BASE + path, { method: data ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } }); const j = await r.json(); if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Eroare"); return j; };
// Cheile de criptare cer e-mail confirmat. Token-ul vechi se reîmprospătează; dacă adresa nu e confirmată, oferim mesajul de confirmare.
async function verified() {
  if (user.emailVerified) return;
  await user.reload();
  if (user.emailVerified) return void (await user.getIdToken(true));
  if (confirm(`Adresa ${user.email} nu este confirmată, de aceea nu poți trimite în grup. Trimit acum e-mailul de confirmare?`)) {
    await sendVerification();
    throw new Error("Am trimis e-mailul. Deschide linkul (verifică și Spam), apoi încearcă din nou.");
  }
  throw new Error("Confirmă adresa de e-mail, apoi încearcă din nou.");
}
const secret = () => (me ||= verified().then(() => unlock(user.uid, call)).catch((e) => { me = null; throw e; }));
const root = document.getElementById("groups");
const el = (tag, parent, text, cls) => { const e = parent.appendChild(document.createElement(tag)); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const api = async (path, data) => { const body = data && new FormData(); for (const k in data) body.append(k, data[k]);
  const r = await fetch(window.VICPORT_API_BASE + "/api/groups" + path, { method: data ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } });
  const j = await r.json(); if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Eroare"); return j; };
const form = (parent, fields, label, fn) => { const f = el("form", parent);
  const inputs = fields.map(([type, hint, optional]) => { const l = type === "date" || type === "time" ? el("label", f, hint) : f, i = el(type === "area" ? "textarea" : "input", l); if (type !== "area") i.type = type; i.placeholder = hint; i.setAttribute("aria-label", hint); i.required = !optional; return i; });
  const send = el("button", f, label, "btn btn-dark");
  f.onsubmit = async (e) => { e.preventDefault(); send.disabled = true; try { await fn(...inputs.map((i) => i.value.trim())); f.reset(); } catch (x) { alert(x.message); } send.disabled = false; };
  return f; };
let timer, admin, current;
async function list() {
  const d = await api(""); admin = d.admin; clearTimeout(timer); current = null; root.textContent = ""; root.className = "container gr mc";
  const side = el("aside", root, "", "mc-side"), main = el("section", root, "", "mc-main");
  el("h2", side, "Chat");
  const support = el("button", side, "", "mc-item"); support.type = "button"; el("i", support, "A"); el("span", support, admin ? "Mesaje private" : "Administrator");
  support.onclick = () => { clearTimeout(timer); current = null; side.querySelectorAll(".mc-item").forEach((x) => x.removeAttribute("aria-current")); support.setAttribute("aria-current", "true"); root.classList.add("opened", "private"); main.textContent = "";
    const wrap = el("div", main, "", "mc-private");
    const top = el("header", wrap, "", "mc-private-head");
    const back = el("button", top, "‹ Conversații", "mc-back"); back.type = "button"; back.onclick = () => { root.classList.remove("opened", "private"); main.textContent = ""; el("p", main, "Alege o conversație din stânga.", "mc-empty"); };
    el("h3", top, admin ? "Mesaje private" : "Administrator");
    const frame = el("iframe", wrap, "", "mc-frame"); frame.title = "Conversație privată"; frame.src = "chat.html"; };
  el("small", side, "Grupuri");
  if (!d.items.length) el("p", side, "Nu faci parte încă din niciun grup.");
  for (const g of d.items) { const b = el("button", side, "", "mc-item"); b.type = "button"; el("i", b, g.name.slice(0, 1).toUpperCase()); el("span", b, g.name);
    b.onclick = () => { side.querySelectorAll(".mc-item").forEach((x) => x.removeAttribute("aria-current")); b.setAttribute("aria-current", "true"); root.classList.remove("private"); root.classList.add("opened"); open(g, main); }; }
  if (admin) { const more = el("details", side); el("summary", more, "+ Grup nou", "btn btn-dark"); form(more, [["text", "Numele grupului nou"]], "Creează grupul", async (name) => { await api("", { name }); await list(); }); }
  el("p", main, "Alege o conversație din stânga.", "mc-empty");
}
const iso = (date, time) => new Date(`${date}T${time}`).toISOString();
const unpack = (text) => { text = text.trim(); if (!text.startsWith("vp1:")) return null; try { return JSON.parse(text.slice(4)); } catch { return null; } };
function open(g, view) {
  clearTimeout(timer); current = g.id; view.textContent = "";
  const top = el("header", view), back = el("button", top, "‹", "mc-back"); back.type = "button"; back.setAttribute("aria-label", "Înapoi la conversații"); back.onclick = () => root.classList.remove("opened");
  el("h3", top, g.name);
  const callBtn = el("button", top, "Apelează", "btn btn-ghost"); callBtn.title = "Creează un apel cu cod și trimite linkul grupului"; callBtn.onclick = () => { sessionStorage.setItem("vp-call", JSON.stringify({ title: g.name })); location.href = "apel.html"; };
  const info = el("button", top, "Detalii", "btn btn-ghost"), details = el("div", view, "", "mc-details"); details.hidden = true; info.onclick = () => (details.hidden = !details.hidden);
  el("h4", details, `Membri (${g.members.length})`);
  for (const email of g.members) { const row = el("div", details, "", "gr-member"); el("i", row, email.slice(0, 1).toUpperCase()); el("span", row, email);
    if (admin) { const x = el("button", row, "−", "gr-round"); x.setAttribute("aria-label", "Scoate " + email); x.onclick = async () => { if (!confirm("Scoți " + email + "?")) return; try { await api(`/${g.id}/members`, { email, remove: true }); await list(); } catch (e) { alert(e.message); } }; } }
  if (admin) form(details, [["email", "Adaugă după e-mail"]], "+", async (email) => { await api(`/${g.id}/members`, { email }); await list(); });
  el("h4", details, "Calendarul grupului"); const cal = el("div", details);
  const events = async () => { try { const { items } = await api(`/${g.id}/events`); cal.textContent = "";
      if (!items.length) el("p", cal, "Niciun eveniment programat.");
      items.forEach((x) => { const row = el("p", cal, new Date(x.start).toLocaleString("ro-RO", { dateStyle: "medium", timeStyle: "short" }) + " · " + x.title + " ");
        if (admin) el("button", row, "Șterge", "btn btn-ghost").onclick = async () => { await api(`/${g.id}/events/${x.id}/delete`, {}); events(); }; });
    } catch (x) { cal.textContent = x.message; } };
  const log = el("div", view, "", "gr-log");
  let last;
  const send = async (text) => { const keys = await secret(), people = (await api(`/${g.id}/keys`)).keys, missing = g.members.filter((m) => !people[m]);
    if (missing.length && !confirm("Nu au activat încă criptarea și nu vor putea citi mesajul: " + missing.join(", ") + ". Trimiți?")) throw new Error("Mesaj netrimis.");
    await api(`/${g.id}/messages`, { text: await encrypt(keys, people, text) }); last = null; await load(); };
  const pack = (data) => send("vp1:" + JSON.stringify(data));
  const who = (m) => m.uid || m.name;
  // Răspunsurile (voturi, accept/refuz) sunt tot mesaje criptate; contează ultimul răspuns al fiecărui membru.
  const tally = (items, type, ref) => { const out = new Map(); for (const m of items) { const d = unpack(m.text); if (d?.t === type && d.ref === ref) out.set(who(m), d.v); } return out; };
  const act = (b, fn) => (b.onclick = async () => { b.disabled = true; try { await fn(); } catch (x) { alert(x.message); b.disabled = false; } });
  async function rsvp(m, d, yes) {
    const api2 = async (path, data) => call("/api/calendar" + path, data);
    const title = (d.place ? `${d.title} · ${d.place}` : d.title).slice(0, 120), mine = (await api2("")).items.filter((x) => x.title === title && x.start === d.start && String(x.owner).startsWith("u:"));
    if (yes && !mine.length) await api2("", { title, start: d.start });
    if (!yes) for (const x of mine) await api2(`/${x.id}/delete`, {});
    await pack({ t: "rsvp", ref: m.id, v: yes });
  }
  function draw(items) {
    log.textContent = "";
    for (const m of items) {
      const d = unpack(m.text); if (d && (d.t === "vote" || d.t === "rsvp")) continue;
      const own = m.uid ? m.uid === user.uid : m.name === (user.displayName || user.email);
      const p = el("div", log, "", own ? "mc-msg own" : "mc-msg"); el("b", p, m.name);
      if (d?.t === "poll" && Array.isArray(d.options)) {
        el("strong", p, d.q); const votes = tally(items, "vote", m.id), total = votes.size, mineV = votes.get(user.uid);
        d.options.forEach((option, i) => { const n = [...votes.values()].filter((v) => v === i).length, pct = total ? Math.round((n / total) * 100) : 0;
          const b = el("button", p, "", "mc-option"); b.type = "button"; b.style.setProperty("--p", pct + "%"); b.setAttribute("aria-pressed", String(mineV === i)); el("span", b, option); el("small", b, `${n} · ${pct}%`); act(b, () => pack({ t: "vote", ref: m.id, v: i })); });
        el("small", p, total === 1 ? "1 vot" : `${total} voturi`);
      } else if (d?.t === "event") {
        el("strong", p, d.title); el("span", p, new Date(d.start).toLocaleString("ro-RO", { dateStyle: "full", timeStyle: "short" }) + (d.place ? " · " + d.place : "")); if (d.desc) el("span", p, d.desc);
        const answers = tally(items, "rsvp", m.id), mineA = answers.get(user.uid), row = el("div", p, "", "mc-rsvp");
        for (const [label, v] of [["Acceptă", true], ["Refuză", false]]) { const b = el("button", row, label, "btn btn-ghost"); b.type = "button"; b.setAttribute("aria-pressed", String(mineA === v)); act(b, () => rsvp(m, d, v)); }
        const yes = [...answers.values()].filter(Boolean).length; el("small", p, `${yes} acceptă · ${answers.size - yes} refuză`);
      } else { const body = el("span", p); m.text.split(/(https?:\/\/\S+)/).forEach((part, i) => { if (i % 2) el("a", body, part).href = part; else body.append(part); }); }
    }
  }
  const load = async () => { try { const { items } = await api(`/${g.id}/messages`); if (current !== g.id) return;
      if (items.at(-1)?.id !== last || !last) { if (user.emailVerified && items.some((m) => m.text.startsWith("e2e1:"))) { const keys = await secret(); for (const m of items) m.text = await decrypt(keys, user.email.toLowerCase(), m.text); }
        const low = !log.childElementCount || log.scrollHeight - log.scrollTop - log.clientHeight < 80, at = log.scrollTop; last = items.at(-1)?.id; draw(items); log.scrollTop = low ? log.scrollHeight : at; }
    } catch {} if (current === g.id) { clearTimeout(timer); timer = setTimeout(load, 4000); } };
  const sheet = el("div", view, "", "mc-sheet"); sheet.hidden = true;
  const compose = form(view, [["text", "Scrie un mesaj"]], "Trimite", send); compose.className = "mc-compose";
  const plus = document.createElement("button"); plus.type = "button"; plus.textContent = "+"; plus.className = "mc-plus"; plus.setAttribute("aria-label", "Adaugă sondaj sau eveniment"); compose.prepend(plus);
  const close = () => { sheet.hidden = true; sheet.textContent = ""; };
  const panel = (title) => { sheet.textContent = ""; sheet.hidden = false; el("h4", sheet, title); const x = el("button", sheet, "Renunță", "btn btn-ghost mc-x"); x.type = "button"; x.onclick = close; };
  plus.onclick = () => {
    if (!sheet.hidden) return close();
    panel("Adaugă în grup");
    el("button", sheet, "Sondaj", "btn btn-dark").onclick = () => { panel("Sondaj nou");
      const f = form(sheet, [["text", "Întrebarea"], ["text", "Varianta 1"], ["text", "Varianta 2"], ["text", "Varianta 3 (opțional)", true], ["text", "Varianta 4 (opțional)", true]], "Trimite sondajul", async (q, ...options) => { await pack({ t: "poll", q, options: options.filter(Boolean) }); close(); }); f.querySelector("input").focus(); };
    el("button", sheet, "Programează eveniment", "btn btn-dark").onclick = () => { panel("Eveniment nou");
      form(sheet, [["text", "Titlu"], ["date", "Data"], ["time", "Ora"], ["text", "Locația"], ["area", "Descrierea", true]], "Trimite evenimentul", async (title, date, time, place, desc) => { await pack({ t: "event", title, start: iso(date, time), place, desc }); close(); }); };
  };
  load(); events();
}
initFirebase().then(async (auth) => { await auth?.authStateReady(); user = auth?.currentUser; if (user) { await list(); if (user.emailVerified) secret().catch(() => {}); } }).catch((e) => (root.textContent = e.message));
