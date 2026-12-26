// Previzualizare pentru linkurile VicPort (postări și calendare partajate).
import { initFirebase, getIdToken } from "./firebase.js?v=v54";
const base = new URL("../", import.meta.url), seen = new WeakSet();
async function preview(a) {
  const u = new URL(a.href);
  if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const post = u.pathname.endsWith("/post.html") && u.searchParams.get("id"), cal = u.pathname.endsWith("/calendar.html") && u.searchParams.get("from");
  if (!post && !cal) return;
  const auth = await initFirebase(); await auth?.authStateReady();
  const headers = auth?.currentUser ? { Authorization: "Bearer " + (await getIdToken()) } : {};
  const r = await fetch(window.VICPORT_API_BASE + (post ? "/api/posts/" : "/api/calshare/") + encodeURIComponent(post || cal), { headers }); if (!r.ok) return;
  const d = await r.json(), card = document.createElement("span"), title = card.appendChild(document.createElement("b")), text = card.appendChild(document.createElement("small"));
  card.className = "vp-preview"; title.textContent = post ? d.title || "Postare VicPort" : `Calendarul lui ${d.name}`;
  text.textContent = post ? String(d.excerpt || d.text || d.content || "Deschide postarea").replace(/<[^>]*>/g, " ").slice(0, 140) : "Deschide ca să adaugi evenimentele în calendarul tău";
  card.onclick = (e) => { e.stopPropagation(); location.href = u.href; }; a.after(card);
}
const scan = () => document.querySelectorAll("a[href*='post.html?'], a[href*='calendar.html?']").forEach((a) => { if (seen.has(a) || a.closest("nav,[contenteditable],.post-card")) return; seen.add(a); if (a.textContent.includes("http")) preview(a).catch(() => {}); });
let wait; new MutationObserver(() => { clearTimeout(wait); wait = setTimeout(scan, 300); }).observe(document.body, { childList: true, subtree: true }); scan();
