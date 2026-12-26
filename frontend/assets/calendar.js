import { initFirebase, getIdToken } from "./firebase.js?v=v58";
const root = document.getElementById("calendar");
const el = (tag, parent, text, cls) => { const e = parent.appendChild(document.createElement(tag)); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const api = async (path, data) => { const body = data && new FormData(); for (const k in data) body.append(k, data[k]);
  const r = await fetch(window.VICPORT_API_BASE + "/api/" + path, { method: data ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } });
  const j = await r.json(); if (!r.ok) throw new Error(typeof j.detail === "string" ? j.detail : "Eroare"); return j; };
const run = (fn) => () => fn().catch((e) => alert(e.message));
let month = new Date(), picked = new Date().toDateString();
const hm = (x) => new Date(x.start).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" });
async function show() {
  const { items } = await api("calendar"); items.sort((a, b) => new Date(a.start) - new Date(b.start));
  const token = new URLSearchParams(location.search).get("from"), shared = token && await api("calshare/" + token);
  const on = (d) => items.filter((x) => new Date(x.start).toDateString() === d);
  root.textContent = ""; root.className = "cal";
  if (shared) { const c = el("div", root, "", "cal-card"); el("p", c, `Evenimentele tale rămân. Se adaugă doar cele ale lui ${shared.name}.`);
    el("button", c, `Actualizează calendarul tău cu datele lui ${shared.name}`, "btn btn-dark").onclick = run(async () => { await api("calshare/" + token, {}); history.replaceState(null, "", location.pathname); await show(); }); }
  const head = el("header", root, "", "cal-head");
  const move = (n, text, label) => { const x = el("button", head, text, "cal-nav"); x.setAttribute("aria-label", label); x.onclick = run(async () => { month = new Date(month.getFullYear(), month.getMonth() + n, 1); await show(); }); };
  move(-1, "‹", "Luna anterioară"); el("h2", head, month.toLocaleDateString("ro-RO", { month: "long", year: "numeric" })); move(1, "›", "Luna următoare");
  const grid = el("div", root, "", "cal-grid"); ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"].forEach((d) => el("b", grid, d));
  const y = month.getFullYear(), m = month.getMonth(), offset = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  for (let i = 0; i < offset; i++) el("span", grid);
  for (let n = 1; n <= days; n++) { const d = new Date(y, m, n).toDateString(), list = on(d);
    const cell = el("button", grid, "", "cal-day" + (d === picked ? " sel" : "") + (d === new Date().toDateString() ? " today" : ""));
    el("i", cell, String(n)); list.slice(0, 2).forEach((x) => el("small", cell, x.title)); if (list.length > 2) el("em", cell, `+${list.length - 2}`);
    cell.onclick = run(async () => { picked = d; await show(); }); }
  const panel = el("div", root, "", "cal-card"), chosen = new Date(picked);
  el("h3", panel, chosen.toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" }));
  if (!on(picked).length) el("p", panel, "Nimic planificat. Adaugă primul eveniment al zilei.");
  for (const x of on(picked)) { const row = el("p", panel, "", "cal-ev"); el("time", row, hm(x)); el("span", row, x.title + (x.owner.startsWith("g:") ? " (grup)" : ""));
    if (x.owner.startsWith("u:")) el("button", row, "Șterge", "btn btn-ghost").onclick = run(async () => { await api(`calendar/${x.id}/delete`, {}); await show(); }); }
  const form = el("form", panel, "", "cal-form"), title = el("input", form), time = el("input", form);
  title.placeholder = "Eveniment nou"; title.maxLength = 120; time.type = "time"; time.value = "09:00"; title.required = time.required = true; el("button", form, "Adaugă", "btn btn-dark");
  form.onsubmit = (e) => { e.preventDefault(); run(async () => { const [h, min] = time.value.split(":"), when = new Date(chosen); when.setHours(+h, +min); await api("calendar", { title: title.value, start: when.toISOString() }); await show(); })(); };
  const tools = el("div", root, "", "cal-form");
  el("button", tools, "Trimite calendarul meu", "btn btn-ghost").onclick = run(async () => { const { token } = await api("calshare", {}); prompt("Copiază și trimite linkul:", location.origin + location.pathname + "?from=" + token); });
  if (window.Notification?.permission === "default") el("button", tools, "Activează notificările", "btn btn-ghost").onclick = async (e) => { const t = e.target; await Notification.requestPermission(); t.remove(); };
}
initFirebase().then(async (auth) => { await auth?.authStateReady(); if (auth?.currentUser) await show(); }).catch((e) => (root.textContent = e.message));
