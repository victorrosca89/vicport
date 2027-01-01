// ======================================================================
// VicPort — Client API (wrapper peste fetch, cu token Firebase atașat)
// ======================================================================
import { getIdToken } from "./firebase.js?v=102";
import { icon } from "./icons.js?v=20261223d";

const BASE = window.VICPORT_API_BASE;

// Comunicarea cu serverul (Hugging Face Space) de pe GitHub Pages:
// - timeout, ca să nu rămână pagina în așteptare;
// - o reîncercare la erori de rețea / server adormit (HF Space-urile gratuite se trezesc în ~20-30s);
// - mesaje clare, inclusiv pentru erorile de validare (422) care vin ca listă.
const REQUEST_TIMEOUT_MS = 25000;

const DOWN = new URL("../indisponibil.html", import.meta.url).href;
const locked = () => { try { return JSON.parse(localStorage.getItem("vp-down"))?.until > Date.now() && !sessionStorage.getItem("vp-bypass"); } catch { return false; } };
if (window === top && locked()) location.replace(DOWN);
function quotaReset() { // miezul nopții în California
  const [h, m, s] = new Date().toLocaleTimeString("en-GB", { timeZone: "America/Los_Angeles" }).split(":").map(Number);
  return Date.now() + (86400 - (h * 3600 + m * 60 + s)) * 1000;
}
let lastFail = 0;
function reportDown(text, status) {
  if (!(status >= 500 || status === 429 || status === 408 || !status) || !navigator.onLine || /reparații/.test(text) || sessionStorage.getItem("vp-bypass") || document.getElementById("callPage")?.querySelector(".cl-grid")) return;
  const quota = /COTA/.test(text), now = Date.now(), repeated = now - lastFail < 60000 && now - lastFail > 1000; lastFail = now;
  if (!quota && !repeated) return; // o singură eroare izolată nu închide platforma
  localStorage.setItem("vp-down", JSON.stringify({ until: quota ? quotaReset() : now + 172800000, code: quota ? "VP-503-COTA" : status ? "VP-" + status : "VP-NET", id: text.match(/VP-500-([0-9A-F]+)/)?.[1] || "" }));
  location.replace(DOWN);
}
function errorMessage(data, status) {
  const text = errorText(data, status);
  reportDown(text, status);
  return /VP-/.test(text) ? text : `${text} (cod VP-${status || "NET"})`;
}
function errorText(data, status) {
  const d = data && data.detail;
  if (typeof d === "string" && d) return d;
  if (Array.isArray(d) && d.length) {
    return d.map((x) => (x && x.msg ? `${(x.loc || []).slice(1).join(".")}: ${x.msg}` : String(x))).join("; ");
  }
  if (status === 0) return "Nu mă pot conecta la server. Verifică internetul și încearcă din nou.";
  if (status >= 500) return "Serverul a avut o problemă. Încearcă din nou în câteva momente.";
  return `Eroare server (${status})`;
}

async function request(path, { method = "GET", body, auth = false, isForm = false, retry = true } = {}) {
  const headers = {};
  if (!isForm && body) headers["Content-Type"] = "application/json";
  if (auth) {
    // auth === "optional": trimite tokenul dacă există (ex. ca să primești likedByMe), fără eroare dacă nu ești conectat.
    let token = null;
    try { token = await getIdToken(); } catch {}
    if (!token && auth !== "optional") throw new Error("Trebuie să fii autentificat.");
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const canRetry = retry && method === "GET";
  let resp;
  for (let attempt = 0; ; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), isForm ? 10 * 60 * 1000 : REQUEST_TIMEOUT_MS);
    try {
      resp = await fetch(`${BASE}${path}`, {
        method, headers, signal: ctrl.signal,
        body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
      });
      clearTimeout(timer);
      if (resp.status >= 502 && resp.status <= 504 && canRetry && attempt < 1) { await new Promise((r) => setTimeout(r, 2500)); continue; }
      break;
    } catch (e) {
      clearTimeout(timer);
      if (canRetry && attempt < 1) { await new Promise((r) => setTimeout(r, 2500)); continue; }
      const err = new TypeError(errorMessage(null, 0));
      err.network = true;
      throw err;
    }
  }
  let data;
  try { data = await resp.json(); } catch { data = null; }
  if (!resp.ok) throw new Error(errorMessage(data, resp.status));
  if (hooks.onData) { try { hooks.onData(data); } catch {} }
  return data;
}

// Cârlig: modulul comun îl folosește ca să păstreze în cache linkurile semnate primite odată cu postările.
export const hooks = { onData: null };

// ---------- Utilitare partajate ----------
export function escapeHtml(s) {
  return (s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function coverUrl(key) {
  // public-url: funcționează și fără token (conținutul postărilor publicate)
  return `${BASE}/api/storage/public-url?key=${encodeURIComponent(key)}`;
}

// Link către profilul public al unui utilizator (administratorul sau oricine altcineva).
export function profileHref(uid) {
  return `profile.html?uid=${encodeURIComponent(uid || "")}`;
}

// Semnătura unei liste de date, FĂRĂ linkurile semnate (ele se schimbă la fiecare cerere și ar
// reîmprospăta degeaba interfața la fiecare verificare silențioasă).
export function stableSig(data) {
  return JSON.stringify(data, (k, v) => (k === "url" || k === "coverUrl" || k === "authorAvatarUrl" ? undefined : v));
}

export function fileExt(name = "") {
  const m = String(name).toLowerCase().match(/\.([a-z0-9]{1,8})$/);
  return m ? m[1] : "";
}

export function avatarUrl(name) {
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || "Anonim")}`;
}

export function timeAgo(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "chiar acum";
  const m = Math.floor(s / 60);
  if (m < 60) return m === 1 ? "acum un minut" : `acum ${m} minute`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? "acum o oră" : `acum ${h} ore`;
  const days = Math.floor(h / 24);
  if (days === 1) return "ieri";
  if (days < 30) return `acum ${days} zile`;
  return d.toLocaleDateString("ro-RO", { day: "numeric", month: "short", year: "numeric" });
}

export function fmtDate(iso) {
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric" });
}

export function readingTime(text) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function fmtSize(n) {
  if (n == null) return "—";
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB";
  return (n / 1073741824).toFixed(2) + " GB";
}

export function toast(msg, type = "ok") {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }
  const el = document.createElement("div");
  el.className = "toast" + (type === "err" ? " err" : "");
  el.setAttribute("data-testid", "toast");
  el.innerHTML = icon(type === "err" ? "alert-circle" : "check-circle", 18) + `<span>${escapeHtml(msg)}</span>`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

export const TOPIC_STYLES = {
  educatie: { bg: "#F3C84B", fg: "#24272B" },
  design: { bg: "#E85B3F", fg: "#ffffff" },
  tehnologie: { bg: "#3978B9", fg: "#ffffff" },
  biologie: { bg: "#5C946A", fg: "#ffffff" },
  inginerie: { bg: "#24272B", fg: "#ffffff" },
};
export const TOPIC_COLORS = Object.fromEntries(Object.entries(TOPIC_STYLES).map(([k, v]) => [k, v.bg]));
export const TOPIC_LABELS = {
  educatie: "Educație", design: "Design",
  tehnologie: "Tehnologie", biologie: "Biologie", inginerie: "Diverse",
};
// Hashtagurile se stochează fără „#"; vechile postări pot avea „#Tag" — le afișăm uniform.
export const tagLabel = (h) => String(h || "").replace(/^#+/, "");

export const FIXED_HASHTAGS = ["Programming", "Biology", "Design", "Education", "Music", "Robotics", "History"];

// ---------- Mod demonstrativ (când backend-ul nu e conectat) ----------
const isNetworkError = (e) => e instanceof TypeError || /fetch|network|failed/i.test(e && e.message);
const isPlaceholder = !BASE || String(BASE).includes("PUNE_AICI");

const ago = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const DEMO_POSTS = [
  {
    id: "demo-1", title: "Ce am învățat construind propriul backend de la zero",
    description: "Autentificare, stocare de fișiere, notificări — un backend mic pare simplu pe hârtie, dar fiecare decizie se răsfrânge asupra celeilalte. Am notat tot ce aș fi vrut să știu înainte să scriu prima linie de cod: de la modele de date până la linkuri semnate, care expiră automat.",
    topic: "tehnologie", hashtags: ["Programming", "Backend"], authorName: "Roșca Victor",
    likeCount: 14, commentCount: 3, views: 120, createdAt: ago(3), status: "published", coverKey: null, attachments: [],
  },
  {
    id: "demo-2", title: "Minimalismul funcțional: mai puțin, dar mai bine",
    description: "Un design reușit nu te impressionează — te ghidează. Când elimini tot ce nu e esențial, rămâne exact ce contează: ierarhie, ritm și aer. Pe scurt, despre cum aleg ce rămâne și ce dispare din interfețele pe care le construiesc.",
    topic: "design", hashtags: ["Design"], authorName: "Roșca Victor",
    likeCount: 21, commentCount: 5, views: 240, createdAt: ago(26), status: "published", coverKey: null, attachments: [],
  },
  {
    id: "demo-3", title: "Celula — cel mai vechi sistem de operare",
    description: "Un nucleu care rulează instrucțiuni, canale de comunicare, mecanisme de reparare și un ciclu de viață strict. Biologia a rezolvat probleme de inginerie cu miliarde de ani înainte să punem noi prima întrebare.",
    topic: "biologie", hashtags: ["Biology", "Education"], authorName: "Roșca Victor",
    likeCount: 9, commentCount: 1, views: 87, createdAt: ago(50), status: "published", coverKey: null, attachments: [],
  },
  {
    id: "demo-4", title: "Cum gândește un inginer: de la problemă la schemă",
    description: "Înainte de prima soluție vine prima întrebare bună: care e constrângerea reală? materialul, timpul sau bugetul? O schiță pe hârtie face mai mult decât trei ore de discuții — așa arată procesul, pas cu pas.",
    topic: "inginerie", hashtags: ["Robotics", "Education"], authorName: "Roșca Victor",
    likeCount: 17, commentCount: 2, views: 154, createdAt: ago(74), status: "published", coverKey: null, attachments: [],
  },
  {
    id: "demo-5", title: "Învățarea activă: de ce notițele pe margine funcționează",
    description: "Recitești și ai impresia că știi. Abia când reformulezi cu cuvintele tale descoperi ce nu ai înțeles de fapt. Două tehnici simple, pe care le folosesc la fiecare carte tehnică și care îmi scurtează reconsiderarea la jumătate.",
    topic: "educatie", hashtags: ["Education"], authorName: "Roșca Victor",
    likeCount: 11, commentCount: 0, views: 96, createdAt: ago(100), status: "published", coverKey: null, attachments: [],
  },
  {
    id: "demo-6", title: "Începuturi: de ce am construit VicPort",
    description: "Îmi doream un singur loc pentru tot ce fac: proiecte, articole, idei — fără algoritmi care decid ce vezi. VicPort e exact atât: un feed curat, al meu, publicat și administrat personal. Aici începe totul.",
    topic: "tehnologie", hashtags: ["Programming"], authorName: "Roșca Victor",
    likeCount: 32, commentCount: 7, views: 310, createdAt: ago(140), status: "published", coverKey: null, attachments: [],
  },
];

const demoList = (params = {}) => {
  let items = DEMO_POSTS;
  if (params.topic) items = items.filter((p) => p.topic === params.topic);
  if (params.search) {
    const q = String(params.search).toLowerCase();
    items = items.filter((p) => (p.title + " " + p.description).toLowerCase().includes(q));
  }
  if (params.hashtag) items = items.filter((p) => (p.hashtags || []).some((h) => tagLabel(h).toLowerCase() === String(params.hashtag).toLowerCase()));
  if (params.sort === "popularity") items = [...items].sort((a, b) => b.likeCount - a.likeCount);
  else items = [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return { items, total: items.length };
};

const demoHashtags = () => {
  const counts = {};
  DEMO_POSTS.forEach((p) => (p.hashtags || []).forEach((h) => { counts[h] = (counts[h] || 0) + 1; }));
  FIXED_HASHTAGS.forEach((h) => { counts[h] = counts[h] || 0; });
  return { items: Object.entries(counts).map(([tag, count]) => ({ tag, count, official: FIXED_HASHTAGS.includes(tag) })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)) };
};

// ---------- API ----------
export const Api = {
  health: () => request("/api/health"),
  meta: () => request("/api/meta"),
  hashtags: async () => {
    if (isPlaceholder) return demoHashtags();
    try { return await request("/api/hashtags"); }
    catch (e) { if (isNetworkError(e)) return demoHashtags(); throw e; }
  },

  authSync: () => request("/api/auth/sync", { method: "POST", auth: true }),
  getUser: (uid) => request(`/api/users/${uid}`),
  updateMyProfile: (payload) => request("/api/users/me", { method: "PATCH", body: payload, auth: true }),

  listPosts: async (params = {}) => {
    if (isPlaceholder) { window.VICPORT_DEMO = true; return demoList(params); }
    try {
      return await request(`/api/posts?${new URLSearchParams(params).toString()}`, { auth: "optional" });
    } catch (e) {
      if (isNetworkError(e)) throw new Error("Nu s-a putut contacta serverul. Încearcă din nou.");
      throw e;
    }
  },
  getPost: async (id) => {
    if (String(id).startsWith("demo-")) {
      const p = DEMO_POSTS.find((x) => x.id === id);
      if (p) return p;
    }
    if (isPlaceholder) { window.VICPORT_DEMO = true; throw new Error("Backend-ul nu este conectat — această postare există doar pe serverul real."); }
    try {
      return await request(`/api/posts/${id}`, { auth: "optional" });
    } catch (e) {
      if (isNetworkError(e)) { window.VICPORT_DEMO = true; throw new Error("Backend-ul nu este conectat — această postare există doar pe serverul real."); }
      throw e;
    }
  },
  createPost: (payload) => request("/api/posts", { method: "POST", body: payload, auth: true }),
  updatePost: (id, payload) => request(`/api/posts/${id}`, { method: "PATCH", body: payload, auth: true }),
  deletePost: (id) => request(`/api/posts/${id}`, { method: "DELETE", auth: true }),

  like: async (id) => {
    if (String(id).startsWith("demo-")) throw new Error("Mod demonstrativ — like-urile se salvează când backend-ul e conectat.");
    return request(`/api/posts/${id}/like`, { method: "POST", auth: true });
  },
  unlike: (id) => request(`/api/posts/${id}/like`, { method: "DELETE", auth: true }),
  likeStatus: (id) => request(`/api/posts/${id}/like-status`, { auth: true }),

  listComments: async (postId) => {
    if (String(postId).startsWith("demo-") || isPlaceholder) return { items: [] };
    try {
      return await request(`/api/posts/${postId}/comments`, { auth: "optional" });
    } catch (e) {
      if (isNetworkError(e)) return { items: [] };
      throw e;
    }
  },
  addComment: (postId, payload) => request(`/api/posts/${postId}/comments`, { method: "POST", body: payload, auth: true }),
  deleteComment: (id) => request(`/api/comments/${id}`, { method: "DELETE", auth: true }),

  share: (postId, payload) => request(`/api/posts/${postId}/share`, { method: "POST", body: payload, auth: true }),

  save: async (id) => {
    if (String(id).startsWith("demo-")) throw new Error("Mod demonstrativ — salvarea se face când backend-ul e conectat.");
    return request(`/api/posts/${id}/save`, { method: "POST", auth: true });
  },
  unsave: (id) => request(`/api/posts/${id}/save`, { method: "DELETE", auth: true }),
  mySaved: () => request("/api/me/saved", { auth: true }),

  myNotifications: () => request("/api/me/notifications", { auth: true }),
  markNotificationsRead: (ids) => request("/api/me/notifications/mark-read", { method: "POST", body: { ids }, auth: true }),
  chat: (uid) => request("/api/chat" + (uid ? `?uid=${encodeURIComponent(uid)}` : ""), { auth: true }),
  chatSend: (text, uid, fileKey) => request("/api/chat", { method: "POST", body: { text, uid, fileKey }, auth: true }),
  updateProfile: (body) => request("/api/users/me", { method: "PATCH", body, auth: true }),
  revokeSessions: () => request("/api/auth/revoke", { method: "POST", auth: true }),
  chatUnread: () => request("/api/chat/unread", { auth: true }),
  chatEdit: (id, text, uid) => request("/api/chat/edit", { method: "POST", body: { id, text, uid }, auth: true }),
  prefs: () => request("/api/prefs", { auth: true }),
  setPrefs: (p) => request("/api/prefs", { method: "POST", body: p, auth: true }),
  myInbox: () => request("/api/me/inbox", { auth: true }),

  uploadFile: (file, folder) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder || "misc");
    return request("/api/storage/upload", { method: "POST", body: fd, auth: true, isForm: true });
  },
  listStorage: (prefix = "") => request(`/api/storage/list?prefix=${encodeURIComponent(prefix)}`, { auth: true }),
  signedUrl: (key, download = false) => request(`/api/storage/signed-url?key=${encodeURIComponent(key)}${download ? "&download=true" : ""}`, { auth: true }),
  // Octeții unei imagini/PDF prin API (cu CORS) — pentru editorul de imagini și miniaturile PDF.
  blob: async (key) => {
    let token = null;
    try { token = await getIdToken(); } catch {}
    const resp = await fetch(`${BASE}/api/storage/blob?key=${encodeURIComponent(key)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!resp.ok) {
      let d = null; try { d = await resp.json(); } catch {}
      throw new Error(errorMessage(d, resp.status));
    }
    return resp.blob();
  },
  deleteObject: (key) => request(`/api/storage/object?key=${encodeURIComponent(key)}`, { method: "DELETE", auth: true }),
  storageUsage: () => request("/api/storage/usage", { auth: true }),

  // Admin
  adminStats: () => request("/api/admin/stats", { auth: true }),
  adminListUsers: () => request("/api/admin/users", { auth: true }),
  adminSetRole: (uid, role) => request(`/api/admin/users/${uid}/role`, { method: "PATCH", body: { role }, auth: true }),
  adminSetPosting: (uid, disabled) => request(`/api/admin/users/${uid}/posting`, { method: "POST", body: { disabled }, auth: true }),
  adminSuspend: (uid, days) => request(`/api/admin/users/${uid}/suspend`, { method: "POST", body: { days }, auth: true }),
  adminBan: (uid) => request(`/api/admin/users/${uid}/ban`, { method: "POST", auth: true }),
  adminUnban: (uid) => request(`/api/admin/users/${uid}/unban`, { method: "POST", auth: true }),
  adminHideComment: (id) => request(`/api/admin/comments/${id}/hide`, { method: "POST", auth: true }),
  adminUnhideComment: (id) => request(`/api/admin/comments/${id}/unhide`, { method: "POST", auth: true }),
  adminListPosts: (status) => request(`/api/admin/posts${status ? `?status=${status}` : ""}`, { auth: true }),
  adminDeletePost: (id) => request(`/api/admin/posts/${id}`, { method: "DELETE", auth: true }),
  adminAuditLogs: () => request("/api/admin/audit-logs", { auth: true }),
  adminStorageStats: () => request("/api/admin/storage/stats", { auth: true }),
  adminStorageList: (prefix = "") => request(`/api/admin/storage/list?prefix=${encodeURIComponent(prefix)}`, { auth: true }),
  adminDeleteObject: (key) => request(`/api/admin/storage/object?key=${encodeURIComponent(key)}`, { method: "DELETE", auth: true }),
};
