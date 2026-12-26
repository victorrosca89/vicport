import { initFirebase, getIdToken } from "./firebase.js?v=v58";
import { unlock, encrypt, decrypt } from "./e2e.js?v=v58";
let user, me;
const call = async (path, data) => { const body = data && new FormData(); for (const k in data) body.append(k, data[k]); const r = await fetch(window.VICPORT_API_BASE + path, { method: data ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } }); const j = await r.json(); if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Eroare"); return j; };
const secret = () => (me ||= unlock(user.uid, call).catch((e) => { me = null; throw e; }));
const root = document.getElementById("groups");
const el = (tag, parent, text, cls) => { const e = parent.appendChild(document.createElement(tag)); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const api = async (path, data) => { const body = data && new FormData(); for (const k in data) body.append(k, data[k]);
  const r = await fetch(window.VICPORT_API_BASE + "/api/groups" + path, { method: data ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } });
  const j = await r.json(); if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Eroare"); return j; };
const form = (parent, fields, label, fn) => { const f = el("form", parent);
  const inputs = fields.map(([type, hint]) => { const i = el("input", f); i.type = type; i.placeholder = hint; i.setAttribute("aria-label", hint); i.required = true; return i; });
  el("button", f, label, "btn btn-dark");
  f.onsubmit = async (e) => { e.preventDefault(); try { await fn(...inputs.map((i) => i.value)); f.reset(); } catch (x) { alert(x.message); } }; };
let timer, admin, current;
async function list() {
  const d = await api(""); admin = d.admin; clearTimeout(timer); current = null; root.textContent = "";
  el("h2", root, "Grupuri"); const tabs = el("div", root, "", "gr-tabs"), view = el("div", root);
  if (!d.items.length) el("p", view, "Nu faci parte încă din niciun grup.");
  d.items.forEach((g) => (el("button", tabs, g.name, "btn btn-ghost").onclick = () => open(g, view)));
  if (admin) { const add = el("button", root, "+ Grup nou", "btn btn-dark gr-new"), box = el("div", root, "", "gr-card"); box.hidden = true; tabs.before(add, box);
    form(box, [["text", "Numele grupului nou"]], "Creează grupul", async (name) => { await api("", { name }); await list(); });
    add.onclick = () => { box.hidden = !box.hidden; if (!box.hidden) box.querySelector("input").focus(); }; }
}
function open(g, view) {
  clearTimeout(timer); current = g.id; view.textContent = ""; el("h3", view, g.name);
  el("button", view, "Apelează grupul", "btn btn-dark").onclick = () => { sessionStorage.setItem("vp-call", JSON.stringify({ title: g.name, emails: g.members.join("\n") })); location.href = "apel.html"; };
  const card = el("div", view, "", "gr-card"); el("h4", card, `Membri (${g.members.length})`);
  for (const email of g.members) { const row = el("div", card, "", "gr-member"); el("i", row, email.slice(0, 1).toUpperCase()); el("span", row, email);
    if (admin) { const x = el("button", row, "−", "gr-round"); x.setAttribute("aria-label", "Scoate " + email); x.onclick = async () => { if (!confirm("Scoți " + email + "?")) return; try { await api(`/${g.id}/members`, { email, remove: true }); await list(); } catch (e) { alert(e.message); } }; } }
  if (admin) form(card, [["email", "Adaugă după e-mail"]], "+", async (email) => { await api(`/${g.id}/members`, { email }); await list(); const back = [...root.querySelectorAll(".gr-tabs button")].find((t) => t.textContent === g.name); back?.click(); });
  const log = el("div", view, "", "gr-log");
  let last;
  const load = async () => { try { const { items } = await api(`/${g.id}/messages`); if (current !== g.id) return;
      if (items.some((m) => m.text.startsWith("e2e1:"))) { const keys = await secret(); for (const m of items) m.text = await decrypt(keys, user.email.toLowerCase(), m.text); }
      if (items.at(-1)?.id !== last) { const low = !last || log.scrollHeight - log.scrollTop - log.clientHeight < 60; last = items.at(-1)?.id; log.textContent = "";
        items.forEach((m) => { const p = el("p", log); el("b", p, m.name + ": "); const body = el("span", p); m.text.split(/(https?:\/\/\S+)/).forEach((part, i) => { if (i % 2) el("a", body, part).href = part; else body.append(part); }); }); if (low) log.scrollTop = log.scrollHeight; }
    } catch {} if (current === g.id) { clearTimeout(timer); timer = setTimeout(load, 4000); } };
  form(view, [["text", "Scrie un mesaj"]], "Trimite", async (text) => { const keys = await secret(), people = (await api(`/${g.id}/keys`)).keys, missing = g.members.filter((m) => !people[m]);
    if (missing.length && !confirm("Nu au activat încă criptarea și nu vor putea citi mesajul: " + missing.join(", ") + ". Trimiți?")) throw new Error("Mesaj netrimis.");
    await api(`/${g.id}/messages`, { text: await encrypt(keys, people, text) }); await load(); });
  el("h3", view, "Calendar"); const cal = el("div", view);
  const events = async () => { try { const { items } = await api(`/${g.id}/events`); cal.textContent = "";
      if (!items.length) el("p", cal, "Niciun eveniment programat.");
      items.forEach((x) => { const row = el("p", cal, new Date(x.start).toLocaleString("ro-RO", { dateStyle: "medium", timeStyle: "short" }) + " · " + x.title + " ");
        if (admin) el("button", row, "Șterge", "btn btn-ghost").onclick = async () => { await api(`/${g.id}/events/${x.id}/delete`, {}); events(); }; });
    } catch (x) { cal.textContent = x.message; } };
  form(view, [["text", "Titlul evenimentului"], ["datetime-local", "Data și ora"]], "Programează (1 oră)", async (title, when) => { const s = new Date(when);
    await api(`/${g.id}/events`, { title, start: s.toISOString(), end: new Date(+s + 3600000).toISOString() }); await events(); });
  load(); events();
}
initFirebase().then(async (auth) => { await auth?.authStateReady(); user = auth?.currentUser; if (user) { await list(); secret().catch(() => {}); } }).catch((e) => (root.textContent = e.message));
