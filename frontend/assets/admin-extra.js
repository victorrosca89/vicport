import { initFirebase, getIdToken } from "./firebase.js?v=v65";
const el = (tag, parent, text, cls) => { const e = parent.appendChild(document.createElement(tag)); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const api = async (path, data) => { let body; if (data) { body = new FormData(); for (const k in data) body.append(k, data[k]); }
  const r = await fetch(window.VICPORT_API_BASE + "/api/" + path, { method: data ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } });
  const j = await r.json(); if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Eroare"); return j; };
const act = (parent, label, fn) => { const b = el("button", parent, label, "btn btn-dark"); b.type = "button"; b.onclick = async () => { b.disabled = true; try { await fn(); } catch (e) { alert(e.message); } b.disabled = false; }; return b; };
const card = (root, title) => { const c = el("section", root, "", "gr-card"); el("h3", c, title); return c; };
const live = (area) => { const v = document.createElement("div"); v.className = "live"; area.after(v);
  const draw = () => { v.textContent = area.value.trim() || "Previzualizarea apare aici."; }; area.addEventListener("input", draw); draw(); };
async function show() {
  const m = await api("maintenance/settings"), terms = await api("terms"), users = (await api("admin/users")).items;
  const root = el("div", document.querySelector("main"), "", "adm");
  const svc = card(root, "Conturi de serviciu"), out = el("p", svc, "Conturile pot intra și în timpul mentenanței.");
  const lists = el("div", svc, "", "acc");
  const accounts = async () => { try { const d = await api("admin/accounts"); lists.textContent = "";
      for (const [title, items] of [["Conturi de serviciu", d.service], ["E-mailurile utilizatorilor", d.emails]]) { el("h4", lists, `${title} (${items.length})`); const ul = el("ul", lists); items.forEach((m) => el("li", ul, m)); if (!items.length) el("li", ul, "Niciun cont."); }
      const copy = el("button", lists, "Copiază toate e-mailurile", "btn btn-ghost btn-sm"); copy.type = "button"; copy.onclick = () => navigator.clipboard.writeText(d.emails.join("\n")).then(() => (copy.textContent = "Copiat"));
    } catch (e) { lists.textContent = "Lista nu s-a încărcat: " + e.message; } };
  accounts();
  act(svc, "+ Generează cont", async () => { const a = await api("admin/service-accounts", {}); accounts(); out.textContent = `Utilizator: ${a.login}   Parolă: ${a.password}   (se afișează o singură dată) `; const copy = el("button", out, "Copiază", "btn btn-ghost btn-sm"); copy.type = "button"; copy.onclick = () => navigator.clipboard.writeText(`${a.login}\n${a.password}`).then(() => (copy.textContent = "Copiat")); });
  const mc = card(root, "Mod reparații"), lab = el("label", mc), on = el("input", lab); on.type = "checkbox"; on.checked = !!m.on; lab.append(" Activ");
  const msg = el("textarea", mc); msg.value = m.message || ""; msg.placeholder = "Mesaj pentru vizitatori"; live(msg);
  const mails = el("textarea", mc); mails.value = (m.emails || []).join("\n"); mails.placeholder = "E-mailuri care au acces";
  act(mc, "Salvează", async () => { await api("maintenance", { on: on.checked, message: msg.value, emails: mails.value }); alert("Salvat."); });
  const tc = card(root, "Termeni"), t = el("textarea", tc); t.rows = 8; t.value = terms.text || ""; live(t);
  act(tc, "Publică termenii", async () => { await api("terms", { text: t.value }); alert("Salvat."); });
  const bc = card(root, "Ban utilizatori");
  for (const u of users) { const row = el("div", bc, "", "gr-member"); el("span", row, u.email || u.displayName || u.id);
    const b = act(row, u.banned ? "Scoate banul" : "Ban", async () => { if (!confirm(u.banned ? "Scoți banul?" : "Blochezi contul?")) return; await api(`admin/users/${u.id}/${u.banned ? "unban" : "ban"}`, {}); u.banned = !u.banned; b.textContent = u.banned ? "Scoate banul" : "Ban"; }); }
}
initFirebase().then(async (auth) => { await auth?.authStateReady(); if (auth?.currentUser) await show(); }).catch(() => {});
