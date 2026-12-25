import { openDocument, TYPES } from "./office.js?v=v34";
import { initFirebase, getIdToken } from "./firebase.js?v=20261224a";
const root = document.getElementById("studioPage");
const make = (tag, parent, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; parent.appendChild(e); return e; };
const button = (parent, label, fn, cls = "btn btn-ghost") => { const b = make("button", parent, label, cls); b.type = "button"; b.onclick = () => Promise.resolve(fn()).catch((e) => alert(e.message)); return b; };
const head = make("header", root, "", "st-head"); make("h1", head, "VicPort Studio"); make("p", head, "Creează, editează și păstrează documentele în contul tău.");
const create = make("div", root, "", "st-create");
const barEl = make("div", root, "", "st-bar"), name = make("input", barEl), badge = make("b", barEl, "", "st-badge"), status = make("span", barEl, "", "st-status");
name.setAttribute("aria-label", "Numele fișierului"); status.setAttribute("role", "status");
const box = make("div", root), recent = make("section", root, "", "st-recent");
let doc = null, id = null, dirty = false, timer, saving = null, user = null;
const say = (t) => (status.textContent = t);
const api = async (path, options = {}) => { const r = await fetch(window.VICPORT_API_BASE + path, { ...options, headers: { Authorization: "Bearer " + (await getIdToken()) } });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || "Eroare server (" + r.status + ")"); return r; };
const fileName = () => `${(name.value.trim() || "document").replace(/\.[^.]+$/, "")}.${doc.ext}`;
const output = async () => new File([await doc.save()], fileName());
const download = (blob, n) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = n; a.click(); };
async function save() {
  clearTimeout(timer);
  if (saving) await saving.catch(() => {});
  if (!doc || !dirty) return;
  if (!user) return say("Nesalvat: autentifică-te sau apasă Descarcă");
  dirty = false; say("Se salvează…");
  saving = (async () => { const fd = new FormData(); fd.append("doc", id); fd.append("name", fileName()); fd.append("file", await output()); await api("/api/studio/save", { method: "POST", body: fd }); })();
  try { await saving; say(dirty ? "Modificări nesalvate" : "Salvat în contul tău, " + new Date().toLocaleTimeString("ro-RO")); }
  catch (e) { dirty = true; say("Nu s-a salvat: " + e.message); timer = setTimeout(save, 10000); }
  finally { saving = null; }
}
const touch = () => { if (!doc) return; dirty = true; say("Modificări nesalvate"); clearTimeout(timer); timer = setTimeout(save, 2000); };
["input", "change", "focusout"].forEach((t) => box.addEventListener(t, (e) => (t !== "focusout" || e.target.closest("td")) && touch()));
box.addEventListener("click", (e) => e.target.closest(".of-panel button, .of-bar > button, .of-tabs button") && touch());
const mode = (on) => { document.body.classList.toggle("st-editing", on); barEl.hidden = box.hidden = !on; create.hidden = head.hidden = recent.hidden = on; };
async function open(file, data, docId) {
  box.textContent = ""; doc = null; dirty = false; mode(true); say("Se deschide…");
  try { doc = await openDocument(box, file, data, true); } catch (e) { mode(false); throw e; }
  id = docId || [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, "0")).join("");
  name.value = file.replace(/\.[^.]+$/, ""); name.readOnly = !!docId; badge.textContent = "." + doc.ext;
  history.replaceState(null, "", location.pathname + "?" + new URLSearchParams({ doc: id, name: file }));
  say(docId ? "Salvat în contul tău" : "Document nou"); if (!docId) { touch(); await save(); name.readOnly = true; }
}
const fetchDoc = async (f) => (await api("/api/studio/file?" + new URLSearchParams({ doc: f.doc, name: f.name }))).arrayBuffer();
async function close() {
  document.activeElement?.blur(); await save();
  if (dirty && !confirm("Ultimele modificări nu sunt salvate. Închizi oricum?")) return;
  doc = null; dirty = false; clearTimeout(timer); box.textContent = ""; history.replaceState(null, "", location.pathname); mode(false); await list();
}
[["docx", "Word", "W"], ["xlsx", "Excel", "X"], ["pptx", "PowerPoint", "P"], ["txt", "Text", "T"]].forEach(([ext, label, icon]) => { const b = button(create, label + " nou", () => open("document." + ext), "st-new " + ext); b.dataset.icon = icon; });
const pickFile = make("input", root); pickFile.type = "file"; pickFile.accept = TYPES.map((t) => "." + t).join(","); pickFile.hidden = true;
pickFile.onchange = async () => { const f = pickFile.files[0]; if (f) await open(f.name, await f.arrayBuffer()).catch((e) => alert(e.message)); pickFile.value = ""; };
button(create, "Deschide de pe dispozitiv", () => pickFile.click(), "btn btn-ghost st-wide");
button(barEl, "Descarcă", async () => { const f = await output(); download(f, f.name); });
button(barEl, "Salvează (Ctrl+S)", () => { dirty = true; return save(); }, "btn btn-dark");
button(barEl, "Închide", close);
async function list() {
  recent.textContent = ""; make("h2", recent, "Fișiere recente");
  if (!user) return make("p", recent, "Autentifică-te ca să ai spațiul tău de documente, cu salvare automată.");
  try {
    const { items } = await (await api("/api/studio/files")).json();
    if (!items.length) make("p", recent, "Încă nu ai documente. Creează unul mai sus.");
    items.forEach((f) => { const row = make("div", recent, "", "st-row"), info = make("div", row); make("b", info, f.name); make("small", info, `Salvat ${new Date(f.updated).toLocaleString("ro-RO")} · ${Math.ceil(f.size / 1024)} KB`);
      button(row, "Redeschide", async () => open(f.name, await fetchDoc(f), f.doc));
      button(row, "Exportă", async () => download(new Blob([await fetchDoc(f)]), f.name)); });
  } catch (e) { make("p", recent, "Lista nu s-a încărcat: " + e.message); }
}
addEventListener("keydown", (e) => { if (doc && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); dirty = true; save(); } });
addEventListener("beforeunload", (e) => dirty && e.preventDefault());
document.addEventListener("visibilitychange", () => document.hidden && save());
mode(false);
(async () => { const auth = await initFirebase(); await auth?.authStateReady(); user = auth?.currentUser; await list();
  const q = new URLSearchParams(location.search); if (user && q.get("doc")) { const f = { doc: q.get("doc"), name: q.get("name") }; await open(f.name, await fetchDoc(f), f.doc); } })().catch((e) => alert(e.message));
