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
  if (!a.isConnected) return;
  const info = d?.title ? d : { title: new URL(a.href).hostname, description: a.href, site: "" };
  const box = a.closest(".chat-msg, .mc-msg, .cl-log"), list = box?.closest(".cl-log") || box?.parentElement;
  const low = list && list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  const card = document.createElement("a");
  card.className = "vp-preview vp-link"; card.href = a.href; card.target = "_blank"; card.rel = "noopener noreferrer";
  const add = (tag, text) => { const e = card.appendChild(document.createElement(tag)); e.textContent = text; return e; };
  if (info.image) { const img = add("img", ""); img.alt = ""; img.referrerPolicy = "no-referrer"; img.onerror = () => img.remove(); img.onload = () => { if (low) list.scrollTop = list.scrollHeight; }; img.src = info.image; }
  add("b", info.title);
  if (info.description) add("small", info.description);
  add("em", info.site);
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
const CHATS = ".chat-msg, .mc-msg, .cl-log, .article-body, .pf-bio, [class*=comment], .notif-row";
const scan = () => {
  document.querySelectorAll(".cl-log span, .chat-text, .mc-msg > span, .notif-row .n-body, .pf-bio, [class*=comment] p").forEach(linkify);
  document.querySelectorAll("a[href]").forEach((a) => {
    if (seen.has(a) || a.closest("nav,[contenteditable],.post-card,.vp-preview")) return; seen.add(a);
    const chat = a.closest(CHATS), u = new URL(a.href);
    if (chat && /^https?:$/.test(u.protocol) && u.origin !== base.origin) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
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

// Sondaje: în postări se votează; un mesaj „vp1:” rămas brut devine text lizibil.
async function pollBox(box) {
  const [q, ...options] = box.dataset.poll.split("|").map((x) => x.trim());
  let h = 0; for (const c of box.dataset.poll) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const path = `/api/polls/${new URLSearchParams(location.search).get("id") || "post"}-${h}`;
  const draw = (r, note) => {
    box.textContent = ""; box.appendChild(document.createElement("b")).textContent = q;
    options.forEach((o, i) => { const n = r.votes.filter((v) => v === i).length, b = box.appendChild(document.createElement("button"));
      b.type = "button"; b.setAttribute("aria-pressed", String(r.mine === i)); b.style.setProperty("--p", (r.votes.length ? (100 * n) / r.votes.length : 0) + "%"); b.textContent = `${o} · ${n}`;
      b.onclick = async () => { try { draw(await send({ method: "POST", body: JSON.stringify({ choice: i }) })); } catch { draw(r, "Votul nu s-a trimis. Intră în cont și încearcă din nou."); } }; });
    box.appendChild(document.createElement("small")).textContent = note || `${r.votes.length} voturi`;
  };
  const send = async (init = {}) => { await initFirebase(); const r = await fetch(window.VICPORT_API_BASE + path, { ...init, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await getIdToken()) } }); if (!r.ok) throw 0; return r.json(); };
  try { draw(await send()); } catch { draw({ votes: [], mine: null }, "Intră în cont ca să vezi voturile."); }
}
const polls = () => {
  document.querySelectorAll(".vp-poll:empty").forEach((b) => { b.textContent = "…"; pollBox(b); });
  document.querySelectorAll(".mc-msg > span, .cl-log span, .chat-text, .n-body").forEach((e) => { const t = e.textContent.trim(); if (!t.startsWith("vp1:")) return;
    try { const d = JSON.parse(t.slice(4)); e.textContent = d.t === "poll" ? `📊 ${d.q}: ${d.options.join(" / ")}` : d.title || "Mesaj VicPort"; } catch {} });
};
new MutationObserver(polls).observe(document.body, { childList: true, subtree: true }); polls();
