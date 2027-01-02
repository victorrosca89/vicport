// Previzualizare pentru linkuri: paginile VicPort și site-urile externe, în toate chaturile.
import { initFirebase, getIdToken } from "./firebase.js?v=102";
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
// Card cu datele unui site extern, cerute serverului VicPort.
async function external(a) {
  const path = "/api/link-preview?url=" + encodeURIComponent(a.href);
  if (!cache.has(path)) cache.set(path, data(path).catch(() => null));
  const d = await cache.get(path);
  if (!d?.title || !a.isConnected) return;
  const box = a.closest(".chat-msg, .mc-msg, .cl-log"), list = box?.closest(".cl-log") || box?.parentElement;
  const low = list && list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  const card = document.createElement("a");
  card.className = "vp-preview vp-link"; card.href = a.href; card.target = "_blank"; card.rel = "noopener noreferrer";
  const add = (tag, text) => { const e = card.appendChild(document.createElement(tag)); e.textContent = text; return e; };
  if (d.image) { const img = add("img", ""); img.alt = ""; img.referrerPolicy = "no-referrer"; img.onerror = () => img.remove(); img.onload = () => { if (low) list.scrollTop = list.scrollHeight; }; img.src = d.image; }
  add("b", d.title);
  if (d.description) add("small", d.description);
  add("em", d.site);
  card.onclick = (e) => e.stopPropagation();
  a.after(card);
  if (low) list.scrollTop = list.scrollHeight;
}
// Transformă adresele scrise ca text în linkuri, în chaturi și în Inbox.
function linkify(box) {
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), found = [];
  while (walk.nextNode()) if (/https?:\/\/\S/.test(walk.currentNode.data) && !walk.currentNode.parentElement.closest("a, .vp-preview")) found.push(walk.currentNode);
  for (const node of found) node.replaceWith(...node.data.split(/(https?:\/\/[^\s<>"]+)/).map((part, i) => { if (!(i % 2)) return part; const a = document.createElement("a"); a.href = a.textContent = part; a.target = "_blank"; a.rel = "noopener"; return a; }));
}
const CHATS = ".chat-msg, .mc-msg, .cl-log";
const scan = () => {
  document.querySelectorAll(".cl-log span, .chat-text, .mc-msg > span, .notif-row .n-body").forEach(linkify);
  document.querySelectorAll("a[href]").forEach((a) => {
    if (seen.has(a) || a.closest("nav,[contenteditable],.post-card,.vp-preview")) return; seen.add(a);
    const chat = a.closest(CHATS), u = new URL(a.href);
    const ours = u.origin === base.origin && u.pathname.startsWith(base.pathname);
    if (ours && /\/(post|calendar)(\.html|\/)?$/.test(u.pathname)) {
      if (chat || a.textContent.includes("http") || a.dataset.testid === "inbox-post-link") preview(a).catch(() => {});
    } else if (chat && /^https?:$/.test(u.protocol) && (chat.matches(".cl-log") ? a.parentElement : chat).querySelectorAll(":scope .vp-link").length < 2) external(a);
  });
};
let wait; new MutationObserver(() => { wait ||= setTimeout(() => { wait = 0; scan(); }, 300); }).observe(document.body, { childList: true, subtree: true }); scan();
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
