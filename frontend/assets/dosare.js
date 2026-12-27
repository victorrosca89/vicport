(async () => {
const main = document.getElementById("arMain"), side = document.getElementById("arList"); if (!main) return;
const F = [["design", "Design", "#E85B3F"], ["tehnologie", "Tehnologie", "#3978B9"], ["biologie", "Biologie", "#3E8E5B"], ["educatie", "Educație", "#E5B630"], ["inginerie", "Diverse", "#2B2D33"]];
const el = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent?.append(e); return e; };
let posts = [], error = false;
try { const r = await fetch((window.VICPORT_API_BASE || "https://victorrosca89-room89.hf.space") + "/api/posts?limit=100"); if (!r.ok) throw 0; const d = await r.json(); posts = Array.isArray(d) ? d : d.items || d.posts || []; } catch { error = true; }
posts.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
const of = (key) => posts.filter((p) => (F.some((f) => f[0] === p.topic) ? p.topic : "inginerie") === key);
const link = (p, parent, cls) => { const a = el("a", cls, p.title || "Document", parent); a.href = "post.html?id=" + encodeURIComponent(p.id); return a; };
const empty = () => error ? "Arhiva nu poate fi încărcată acum." : "Încă nu sunt fișiere în dosar.";
function home() {
  main.textContent = ""; side.querySelectorAll("button").forEach((b) => b.setAttribute("aria-expanded", "false"));
  const box = el("div", "ar-home", "", main); el("h3", "", "Alege un dosar", box); el("p", "", "Treci cu mouse-ul peste un dosar pentru cele mai noi documente.", box);
}
function open(i, button) {
  const [key, name, color] = F[i], list = of(key);
  main.textContent = ""; side.querySelectorAll("button").forEach((b) => b.setAttribute("aria-expanded", String(b === button)));
  const box = el("div", "ar-open", "", main); box.style.setProperty("--c", color); el("i", "ar-cover", "", box);
  const top = el("div", "ar-top", "", box); el("h3", "", `0${i + 1}. ${name}`, top);
  const x = el("button", "ar-x", "Închide dosarul", top); x.type = "button"; x.onclick = () => { home(); button.focus(); };
  const sheet = el("div", "ar-sheet", "", box);
  el("b", "ar-stamp", "VicPort", sheet);
  el("span", "ar-tag", `Arhivă VP-0${i + 1}`, sheet);
  el("p", "ar-state", error ? "Stare: indisponibil" : `Stare: ${list.length ? "activ" : "în așteptare"}. Index: ${list.length} fragmente.`, sheet);
  if (!list.length) el("p", "", empty(), sheet);
  list.forEach((p, k) => { const row = el("div", "ar-doc", "", sheet); row.style.setProperty("--i", Math.min(k, 8)); el("span", "", String(k + 1).padStart(2, "0"), row); link(p, row); el("b", "ar-stamp", "VicPort", row); });
  const more = el("a", "ar-feed", "Vezi feedul complet", sheet); more.href = "index.html";
  if (matchMedia("(max-width: 760px)").matches) main.scrollIntoView({ behavior: "smooth", block: "start" });
  x.focus({ preventScroll: true });
}
F.forEach(([key, name, color], i) => {
  const b = el("button", "ar-folder", "", side); b.type = "button"; b.style.setProperty("--c", color);
  el("span", "", "0" + (i + 1), b); el("strong", "", name, b);
  const peek = el("span", "ar-peek", "", b), top = of(key).slice(0, 3);
  if (!top.length) el("em", "", empty(), peek);
  top.forEach((p) => el("em", "", p.title || "Document", peek));
  b.onclick = () => open(i, b);
});
addEventListener("keydown", (e) => { if (e.key === "Escape") home(); });
home();
})();
