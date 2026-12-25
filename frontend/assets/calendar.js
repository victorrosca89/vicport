import { initFirebase, getIdToken } from "./firebase.js?v=v54";
const root = document.getElementById("calendar");
const el = (tag, parent, text, cls) => { const e = parent.appendChild(document.createElement(tag)); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const api = async (path, data) => { const body = data && new FormData(); for (const k in data) body.append(k, data[k]);
  const r = await fetch(window.VICPORT_API_BASE + "/api/" + path, { method: data ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } });
  const j = await r.json(); if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Eroare"); return j; };
const run = (fn) => () => fn().catch((e) => alert(e.message));
async function show() {
  const { items } = await api("calendar"); root.textContent = ""; el("h2", root, "Calendarul meu");
  const token = new URLSearchParams(location.search).get("from");
  if (token) { const { name } = await api("calshare/" + token);
    el("button", root, `Actualizează calendarul tău cu evenimentele lui ${name}`, "btn btn-dark").onclick = run(async () => { await api("calshare/" + token, {}); history.replaceState(null, "", location.pathname); await show(); });
    el("p", root, "Evenimentele tale rămân; se adaugă doar ale lui " + name + "."); }
  const form = el("form", root), title = el("input", form), when = el("input", form); title.placeholder = "Eveniment"; when.type = "datetime-local"; title.required = when.required = true; el("button", form, "Adaugă", "btn btn-dark");
  form.onsubmit = (e) => { e.preventDefault(); run(async () => { await api("calendar", { title: title.value, start: new Date(when.value).toISOString() }); await show(); })(); };
  el("button", root, "Trimite calendarul meu", "btn btn-ghost").onclick = run(async () => { const { token } = await api("calshare", {}); prompt("Copiază și trimite linkul:", location.origin + location.pathname + "?from=" + token); });
  let day;
  for (const x of items) { const d = new Date(x.start), key = d.toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    if (key !== day) el("h3", root, (day = key));
    const row = el("p", root, `${d.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })} · ${x.title}${x.owner.startsWith("g:") ? " (grup)" : ""} `, "gr-event");
    if (x.owner.startsWith("u:")) el("button", row, "Șterge", "btn btn-ghost").onclick = run(async () => { await api(`calendar/${x.id}/delete`, {}); await show(); }); }
}
initFirebase().then(async (auth) => { await auth?.authStateReady(); if (auth?.currentUser) await show(); }).catch((e) => (root.textContent = e.message));
