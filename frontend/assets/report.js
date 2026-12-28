import { onAuthChange, getIdToken } from "./firebase.js?v=102";
const $ = (id) => document.getElementById(id), form = $("rf"), msg = $("msg"), list = $("list");
const api = async (path, body) => fetch(window.VICPORT_API_BASE + "/api/user-reports" + path, { method: body ? "POST" : "GET", body, headers: { Authorization: "Bearer " + (await getIdToken()) } });
const add = (parent, tag, text = "") => { const e = parent.appendChild(document.createElement(tag)); e.textContent = text; return e; };
const NAMES = { nou: "Nou", in_lucru: "În lucru", rezolvat: "Rezolvat" };
const fail = () => (msg.textContent = "Serverul nu a răspuns. Încearcă din nou.");

// Lista apare doar dacă serverul confirmă că ești administrator.
async function load() {
  const r = await api("");
  list.textContent = "";
  if (!r.ok) return;
  add(list, "h2", "Raportări primite");
  const { items } = await r.json();
  if (!items.length) add(list, "p", "Nu există raportări.");
  for (const x of items) {
    const a = add(list, "article");
    add(a, "h3", `${x.target}: ${x.reason}`);
    add(a, "p", `De la ${x.from}, ${new Date(x.createdAt).toLocaleString("ro-RO")}`);
    if (x.details) add(a, "p", x.details);
    for (const h of x.history) add(a, "p", `${new Date(h.at).toLocaleString("ro-RO")}: ${NAMES[h.status]} (${h.by})`);
    const label = add(a, "label", "Stare "), pick = add(label, "select");
    for (const [value, name] of Object.entries(NAMES)) add(pick, "option", name).value = value;
    pick.value = x.status;
    pick.onchange = async () => { const d = new FormData(); d.append("status", pick.value);
      try { if (!(await api(`/${x.id}/status`, d)).ok) throw 0; await load(); } catch { fail(); } };
    const see = add(a, "button", "Descarcă dovada"); see.className = "btn btn-ghost";
    see.onclick = async () => { try { const f = await api(`/${x.id}/evidence`); if (!f.ok) throw 0; const blob = await f.blob();
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "dovada-" + x.id + "." + blob.type.split("/")[1]; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); } catch { fail(); } };
  }
}
form.onsubmit = async (e) => {
  e.preventDefault();
  const button = form.querySelector("button"); button.disabled = true; msg.textContent = "Se trimite…";
  try {
    const r = await api("", new FormData(form));
    if (r.ok) { form.reset(); msg.textContent = "Raportul a fost trimis."; await load(); }
    else { const j = await r.json(); msg.textContent = typeof j.detail === "string" ? j.detail : "Verifică datele completate."; }
  } catch { fail(); }
  button.disabled = false;
};
onAuthChange((user) => { form.hidden = !user; list.textContent = ""; msg.textContent = user ? "" : "Autentifică-te ca să trimiți un raport."; if (user) load().catch(fail); });
