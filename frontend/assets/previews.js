// Previzualizare pentru linkurile VicPort (postări și calendare partajate).
import { initFirebase, getIdToken } from "./firebase.js?v=v58";
const base = new URL("../", import.meta.url), seen = new WeakSet();
const cache = new Map();
async function data(path) {
  const auth = await initFirebase(); await auth?.authStateReady();
  const headers = auth?.currentUser ? { Authorization: "Bearer " + (await getIdToken()) } : {};
  const r = await fetch(window.VICPORT_API_BASE + path, { headers }); if (!r.ok) throw new Error(r.status);
  return r.json();
}
async function preview(a) {
  const u = new URL(a.href);
  if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const kind = u.pathname.match(/\/(post|calendar)(\.html|\/)?$/)?.[1], id = kind && u.searchParams.get(kind === "post" ? "id" : "from");
  if (!id) return;
  const path = (kind === "post" ? "/api/posts/" : "/api/calshare/") + encodeURIComponent(id);
  if (!cache.has(path)) cache.set(path, data(path).catch((e) => { cache.delete(path); throw e; }));
  const d = await cache.get(path), card = document.createElement("span"), title = card.appendChild(document.createElement("b")), text = card.appendChild(document.createElement("small"));
  card.className = "vp-preview"; title.textContent = kind === "post" ? d.title || "Postare VicPort" : `Calendarul lui ${d.name}`;
  text.textContent = kind === "post" ? String(d.excerpt || d.text || d.content || "Deschide postarea").replace(/<[^>]*>/g, " ").slice(0, 140) : "Deschide ca să adaugi evenimentele în calendarul tău";
  card.onclick = (e) => { e.stopPropagation(); if (a.closest(".cl")) window.open(u.href, "_blank", "noopener"); else location.href = u.href; }; a.after(card);
}
// Transformă adresele scrise ca text în linkuri, în chatul din apel și în Inbox.
function linkify(box) {
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), found = [];
  while (walk.nextNode()) if (/https?:\/\/\S/.test(walk.currentNode.data) && !walk.currentNode.parentElement.closest("a, .vp-preview")) found.push(walk.currentNode);
  for (const node of found) node.replaceWith(...node.data.split(/(https?:\/\/[^\s<>"]+)/).map((part, i) => { if (!(i % 2)) return part; const a = document.createElement("a"); a.href = a.textContent = part; a.target = "_blank"; a.rel = "noopener"; return a; }));
}
const scan = () => {
  document.querySelectorAll(".cl-log span, .notif-row .n-body").forEach(linkify);
  document.querySelectorAll("a[href*='post'], a[href*='calendar']").forEach((a) => {
    if (seen.has(a) || a.closest("nav,[contenteditable],.post-card")) return; seen.add(a);
    if (a.textContent.includes("http") || a.dataset.testid === "inbox-post-link") preview(a).catch(() => {});
  });
};
let wait; new MutationObserver(() => { clearTimeout(wait); wait = setTimeout(scan, 300); }).observe(document.body, { childList: true, subtree: true }); scan();
// Previzualizare locală pentru orice fișier ales, înainte sau în timpul încărcării.
let tray, urls = [];
const shut = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; tray?.remove(); tray = null; };
document.addEventListener("change", (e) => {
  const files = e.target.type === "file" ? [...e.target.files] : [];
  if (!files.length) return;
  shut(); tray = document.body.appendChild(document.createElement("aside")); tray.className = "up-tray";
  const x = tray.appendChild(document.createElement("button")); x.type = "button"; x.textContent = "Închide"; x.onclick = shut;
  for (const f of files.slice(0, 8)) {
    const fig = tray.appendChild(document.createElement("figure")), kind = f.type.split("/")[0];
    const tag = { image: "img", video: "video", audio: "audio" }[kind] || (f.type === "application/pdf" ? "iframe" : "");
    if (tag) { const m = fig.appendChild(document.createElement(tag)); urls.push((m.src = URL.createObjectURL(f))); if (tag === "video" || tag === "audio") m.controls = true; else if (tag === "img") m.alt = f.name; else m.title = f.name; }
    fig.appendChild(document.createElement("figcaption")).textContent = `${f.name} · ${f.size < 1048576 ? Math.ceil(f.size / 1024) + " KB" : (f.size / 1048576).toFixed(1) + " MB"}`;
  }
}, true);
