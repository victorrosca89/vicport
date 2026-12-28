import { hands } from "./hands.js?v=102";
import { initFirebase, getIdToken, onAuthChange } from "./firebase.js?v=102";
import { callUrl, inviteCode } from "./call-links.js?v=103";

const root = document.getElementById("callPage");
const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent?.appendChild(e); return e; };
const btn = (parent, text, fn, cls = "btn btn-ghost") => { const b = el("button", cls, parent, text); b.type = "button"; b.onclick = async (e) => { e?.preventDefault?.(); if (b.dataset.busy) return; b.dataset.busy = "1"; try { await fn(b, e); } catch (err) { alert(err.message); } finally { delete b.dataset.busy; } }; return b; };
const api = async (path, body) => { const form = body instanceof FormData;
  const r = await fetch(window.VICPORT_API_BASE + path, { method: body ? "POST" : "GET", body: body && (form ? body : JSON.stringify(body)), headers: { Authorization: "Bearer " + (await getIdToken()), ...(body && !form ? { "Content-Type": "application/json" } : {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(typeof j.detail === "string" ? j.detail : "Eroare " + r.status), { status: r.status }); return j; };
const LEVELS = [[1080, 24, 2500000], [720, 24, 1500000], [540, 20, 800000], [360, 15, 350000]];
let call = null, stream, user, outbox = [], pendingText = "", seen = 0;
const peers = new Map();
const myName = () => (user?.displayName || user?.email || "Utilizator").split("@")[0];
const I = { apps: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", hand: "M7 12V6a1.5 1.5 0 013 0v5V4a1.5 1.5 0 013 0v7V5a1.5 1.5 0 013 0v7V8a1.5 1.5 0 013 0v7a6 6 0 01-6 6h-2a6 6 0 01-4-2l-4-5c1-2 3-1 4 1", chat: "M4 5h16v11H9l-5 4z", pip: "M3 5h18v14H3zM12 12h7v5h-7z", bg: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4", center: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9a3 3 0 100 6 3 3 0 000-6z", mic: "M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3", cam: "M3 7h12v10H3zM15 10l6-3v10l-6-3", screen: "M3 4h18v12H3zM8 20h8M12 13V7M9 10l3-3 3 3", mini: "M4 14h6v6M20 10h-6V4M14 10l6-6M4 20l6-6", end: "M3 15c5-6 13-6 18 0l-3 3-3-2v-3q-3-1-6 0v3l-3 2z" };
const icon = (b, k, title, off) => {
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/>${off ? '<path d="M4 3l16 18"/>' : ""}</svg>`;
  b.title = title; b.setAttribute("aria-label", title);
  if (b.closest(".cl-bar")) el("span", "cl-control-label", b, { mic: "Microfon", cam: "Cameră", screen: "Ecran", hand: "Mână", chat: "Chat", apps: "VicPort", mini: "PiP", end: "Încheie" }[k]);
};
const pad = (n) => String(n).padStart(2, "0");
const fmtClock = (s) => { s = Math.max(0, s | 0); const h = s / 3600 | 0, m = (s / 60 | 0) % 60, x = s % 60; return (h ? pad(h) + ":" : "") + pad(m) + ":" + pad(x); };
const fmtDur = (s) => { s = Math.max(0, Math.round(s || 0)); const m = s / 60 | 0, x = s % 60; return m ? `${m} min ${pad(x)} s` : `${x} s`; };
const fmtWhen = (iso) => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? iso : d.toLocaleString("ro-RO", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
const notifySound = () => (localStorage.getItem("vp-notify-sound") || "bell") === "classic" ? "notify.mp3" : "bell.wav";
const bell = () => { try { const a = new Audio("assets/sounds/" + notifySound()); a.volume = Number(localStorage.getItem("vp-vol") ?? 80) / 100; a.play().catch(() => {}); } catch {} };
const toast = (msg, kind = "") => { const t = el("div", "cl-toast " + kind, document.querySelector(".cl") || document.body, msg); t.setAttribute("role", "status"); setTimeout(() => t.classList.add("out"), 3200); setTimeout(() => t.remove(), 3700); };
const copy = async (text, okMsg) => { try { await navigator.clipboard.writeText(text); toast(okMsg); } catch { toast("Nu s-a putut copia. Selectează manual.", "err"); } };
const callLink = (code) => callUrl({ code });
let leavePreview = () => {};
const loginLink = () => {
  const url = new URL("../index.html", import.meta.url);
  url.searchParams.set("login", "1");
  url.searchParams.set("return", callUrl(Object.fromEntries(new URLSearchParams(location.search))));
  return url.href;
};

function tile(uid, m) {
  const t = el("figure", "cl-tile off", call.grid), bg = el("div", "cl-bg", t), c = el("div", "cl-circle", t);
  for (const box of [bg, c]) {
    if (m.photo) { const i = el("img", "", box); i.src = m.photo; i.alt = ""; i.referrerPolicy = "no-referrer"; } else el("span", "", box, (m.name || "?").slice(0, 2).toUpperCase());
    const v = el("video", "", box); v.autoplay = v.playsInline = true; v.muted = true;
  }
  if (uid !== "me") el("audio", "", t).autoplay = true;
  el("figcaption", "", t);
  t.dataset.uid = uid;
  const mainV = bg.querySelector("video"), z = addZoom(t, mainV); zoomBar(t, z);
  mainV.addEventListener("dblclick", (e) => { if (z.scale > 1) { e.stopPropagation(); z.reset(); return; } full(t); });
  t.addEventListener("dblclick", (e) => { if (e.target === t || e.target.closest(".cl-bg, .cl-circle")) full(t); });
  return t;
}
const unlock = () => addEventListener("pointerdown", () => document.querySelectorAll(".cl audio").forEach((a) => a.play().catch(() => {})), { once: true });
const show = (t, s) => t.querySelectorAll("video, audio").forEach((v) => { v.srcObject = s; v.play().catch(() => v.tagName === "AUDIO" && unlock()); });

// Zoom în fullscreen / panou: roată mouse-ului, butoane ＋/－/1:1, tragere cu mouse-ul sau degetul.
function addZoom(fig, video) {
  let s = 1, x = 0, y = 0, drag = null;
  const apply = () => { video.style.transform = s === 1 ? "" : `translate(${x}px, ${y}px) scale(${s})`; };
  const set = (v) => { s = Math.min(4, Math.max(1, v)); if (s === 1) x = y = 0; apply(); fig.classList.toggle("zoomed", s > 1); };
  video.addEventListener("wheel", (e) => { if (!(fig.matches(":fullscreen") || fig.classList.contains("cl-share") || fig.classList.contains("cl-tile"))) return; e.preventDefault(); set(s * (e.deltaY < 0 ? 1.18 : 0.85)); }, { passive: false });
  video.addEventListener("dblclick", (e) => { if (s > 1) { e.stopPropagation(); set(1); } });
  video.addEventListener("pointerdown", (e) => { if (s <= 1) return; drag = { x: e.clientX - x, y: e.clientY - y }; video.setPointerCapture?.(e.pointerId); });
  video.addEventListener("pointermove", (e) => { if (!drag) return; x = e.clientX - drag.x; y = e.clientY - drag.y; apply(); });
  video.addEventListener("pointerup", () => (drag = null));
  video.addEventListener("pointercancel", () => (drag = null));
  return { set, zoomIn: () => set(s * 1.25), zoomOut: () => set(s / 1.25), reset: () => set(1), get scale() { return s; } };
}
function zoomBar(fig, z) {
  const bar = el("div", "cl-zoom", fig);
  const mk = (txt, title, fn, cls = "") => { const b = document.createElement("button"); b.type = "button"; b.className = "cl-zbtn " + cls; b.textContent = txt; b.title = title; b.setAttribute("aria-label", title);
    b.onclick = (e) => { e.stopPropagation(); fn(); }; bar.appendChild(b); return b; };
  mk("＋", "Mărește", () => z.zoomIn()); mk("－", "Micșorează", () => z.zoomOut()); mk("1:1", "Mărime normală", () => z.reset());
  return bar;
}
const full = (f) => {
  if (document.fullscreenElement === f) return document.exitFullscreen?.();
  if (f.requestFullscreen) f.requestFullscreen().catch(() => {});
  else f.querySelector("video")?.webkitEnterFullscreen?.();
};
function panel(name) {
  const f = el("figure", "cl-share", call.stage), v = el("video", "", f); v.autoplay = v.playsInline = v.muted = true;
  el("figcaption", "", f, name);
  const z = addZoom(f, v), bar = zoomBar(f, z);
  const fb = document.createElement("button"); fb.type = "button"; fb.className = "cl-zbtn cl-full"; fb.textContent = "⛶"; fb.title = "Ecran complet"; fb.setAttribute("aria-label", "Ecran complet"); fb.onclick = (e) => { e.stopPropagation(); full(f); }; bar.appendChild(fb);
  v.ondblclick = () => { if (z.scale <= 1) full(f); };
  f.hidden = true; f._z = z; return f;
}
const camPanel = (t, m) => { t.cam ||= panel("Camera: " + m.name); const v = t.cam.querySelector("video"), src = t.querySelector("video").srcObject; if (v.srcObject !== src) v.srcObject = src; t.cam.hidden = !m.cam; };
const label = (t, m, extra = "") => { t.querySelector("figcaption").textContent = `${m.name}${m.mic ? "" : " · mut"}${extra}`; t.classList.toggle("off", !m.cam); t.classList.toggle("hand-up", !!m.hand); };
const outgoing = () => [stream.getAudioTracks()[0] || null, ((!document.hidden || call.fx?.state?.bg || call.fx?.state?.center) && call.fx?.track) || stream.getVideoTracks()[0] || null, call.screen];
const only = (track) => new MediaStream(track ? [track] : []);
const share = (name) => panel("Ecranul: " + name);
const push = () => {
  if (!call) return;
  const o = outgoing();
  peers.forEach((p) => p.pc.getTransceivers().forEach((x, i) => x.sender.replaceTrack(o[i]).catch(() => {})));
  const v = call.self.querySelector("video");
  if (v.srcObject?.getVideoTracks()[0] !== (o[1] || undefined)) show(call.self, only(o[1]));
  call.mine.hidden = !call.screen; call.mine.querySelector("video").srcObject = only(call.screen);
};
function peer(m, offerer) {
  const pc = new RTCPeerConnection({ iceServers: call.ice }), t = tile(m.uid, m), media = new MediaStream();
  const p = { pc, t, screen: share(m.name), level: 1, bad: 0, good: 0, queue: [] }; peers.set(m.uid, p); call.hands.link(p, offerer);
  const send = (data) => outbox.push({ to: m.uid, data });
  pc.onicecandidate = (e) => e.candidate && send({ ice: e.candidate });
  pc.ontrack = (e) => { if (pc.getTransceivers().indexOf(e.transceiver) === 2) p.screen.querySelector("video").srcObject = only(e.track); else { media.addTrack(e.track); show(t, media); } };
  if (offerer) {
    const o = outgoing(); ["audio", "video", "video"].forEach((kind, i) => pc.addTransceiver(o[i] || kind, { direction: "sendrecv" }));
    p.offer = async (restart) => { await pc.setLocalDescription(await pc.createOffer({ iceRestart: restart })); send({ sdp: pc.localDescription }); }; p.offer(false);
    pc.oniceconnectionstatechange = () => pc.iceConnectionState === "failed" && p.offer(true);
  }
  return p;
}
async function signal(from, data, members) {
  const m = members.find((x) => x.uid === from); if (!m) return;
  const p = peers.get(from) || peer(m, false);
  if (data.ice) return p.pc.remoteDescription ? p.pc.addIceCandidate(data.ice).catch(() => {}) : p.queue.push(data.ice);
  await p.pc.setRemoteDescription(data.sdp);
  for (const c of p.queue.splice(0)) await p.pc.addIceCandidate(c).catch(() => {});
  if (data.sdp.type === "offer") {
    const o = outgoing(); for (const [i, x] of p.pc.getTransceivers().entries()) { x.direction = "sendrecv"; await x.sender.replaceTrack(o[i]); }
    await p.pc.setLocalDescription(await p.pc.createAnswer()); outbox.push({ to: from, data: { sdp: p.pc.localDescription } });
  }
}
async function adapt() {
  for (const p of peers.values()) {
    let loss = 0, rtt = 0, speaking = false;
    try {
      (await p.pc.getStats()).forEach((s) => { if (s.type === "remote-inbound-rtp") { loss = Math.max(loss, s.fractionLost || 0); rtt = Math.max(rtt, s.roundTripTime || 0); } if (s.type === "inbound-rtp" && s.kind === "audio") speaking = s.audioLevel > 0.02; });
    } catch {}
    p.t.classList.toggle("talk", speaking);
    if (loss > 0.06 || rtt > 0.4) { p.good = 0; if (++p.bad >= 2 && p.level < 3) { p.level++; p.bad = 0; } }
    else if (loss < 0.02 && rtt < 0.2) { p.bad = 0; if (++p.good >= 6 && p.level > 0) { p.level--; p.good = 0; } }
    const sender = p.pc.getSenders().find((s) => s.track?.kind === "video"); if (!sender) continue;
    const [height, fps, rate] = LEVELS[p.level], params = sender.getParameters(); if (!params.encodings?.length) continue;
    Object.assign(params.encodings[0], { maxBitrate: rate, maxFramerate: fps, scaleResolutionDownBy: Math.max(1, (sender.track.getSettings().height || height) / height) });
    await sender.setParameters(params).catch(() => {});
  }
}

// Fereastra Picture-in-Picture (Document PiP): rămâne peste orice aplicație, inclusiv peste interfața VicPort.
async function float(box) {
  if (!window.documentPictureInPicture) throw new Error("Picture-in-Picture nu este disponibil în acest browser.");
  if (documentPictureInPicture.window) return documentPictureInPicture.window;
  const w = await documentPictureInPicture.requestWindow({ width: 440, height: 360 });
  if (call) call.pip = w;
  const doc = w.document;
  const css = doc.head.appendChild(doc.createElement("style"));
  css.textContent = "body{margin:0;height:100vh;display:flex;flex-direction:column;background:#0f1117;color:#fff;font:600 13px system-ui,sans-serif}main{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));grid-auto-rows:1fr;gap:6px;padding:6px}figure{margin:0;position:relative;min-height:0;min-width:0;border-radius:14px;overflow:hidden;background:#1b1e27;display:grid;place-items:center;font-size:28px;border:2px solid #2a2e3a;cursor:pointer}video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}figcaption{position:absolute;left:8px;bottom:8px;z-index:2;max-width:90%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:3px 9px;border-radius:8px;background:#000b;color:#fff;font:600 11px ui-monospace,monospace}figure.hand figcaption::after{content:' ✋'}nav{display:flex;justify-content:center;gap:10px;padding:8px}button{border:0;border-radius:99px;width:44px;height:44px;flex:none;display:grid;place-items:center;padding:0;background:#ffffff24;color:#fff;cursor:pointer}nav svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}button.off{background:#E5B630;color:#121316}button.on{background:#E85B3F;color:#fff}.end{background:#D33A2C}figure.talk{border-color:#34d399}figure.big{grid-column:1/-1;grid-row:span 3;order:-1}figure.share video{object-fit:contain}figure:not(.share) video{transform:scaleX(-1)}@media(max-width:260px),(max-height:200px){figcaption{display:none}nav{gap:4px;padding:4px}button{width:30px;height:30px}}";
  const grid = doc.body.appendChild(doc.createElement("main")), nav = doc.body.appendChild(doc.createElement("nav"));
  const buttons = ["Microfon", "Cameră", "Partajează ecranul", "Ridică mâna", "Chat", "Închide apelul"].map((part) => {
    const src = [...box.querySelectorAll(".cl-bar button")].find((x) => (x.getAttribute("aria-label") || x.title || "").toLowerCase().includes(part.split(" ")[0].toLowerCase()));
    if (!src) return null; const b = nav.appendChild(doc.createElement("button")); b.title = part; b.setAttribute("aria-label", part);
    if (part === "Închide apelul") b.className = "end";
    b.onclick = () => { if (part !== "Microfon" && part !== "Ridică mâna" && part !== "Cameră") window.focus(); src.click(); if (part === "Închide apelul") w.close(); last = ""; setTimeout(draw, 60); };
    return [b, src];
  }).filter(Boolean);
  let last = "", picked = null;
  const draw = () => {
    if (!box.isConnected || !box.closest(".cl")) return w.close();
    for (const [b, src] of buttons) { const ic = src.querySelector("svg"); if (ic && b.innerHTML !== ic.outerHTML) b.innerHTML = ic.outerHTML; b.classList.toggle("off", src.classList.contains("muted")); b.classList.toggle("on", src.classList.contains("on")); }
    const items = [...box.querySelectorAll(".cl-tile, .cl-share")].filter((t) => !t.hidden).map((t) => { const v = t.querySelector("video"), on = !t.classList.contains("off"); return { name: t.querySelector("figcaption")?.textContent || "", src: on ? v?.srcObject : null, share: t.classList.contains("cl-share"), mine: t.classList.contains("mine"), hand: t.classList.contains("hand-up") }; });
    const big = items.find((i) => i.name === picked) || items.find((i) => i.share && i.src);
    const key = items.map((i) => i.name + (i.src?.getVideoTracks()[0]?.id || "") + i.hand).join("|") + (big?.name || ""); if (key === last) return; last = key; grid.textContent = "";
    for (const i of items) { const f = grid.appendChild(doc.createElement("figure")); f.className = [i === big && "big", i.share && "share", i.mine && "mine", i.hand && "hand"].filter(Boolean).join(" ");
      f.onclick = () => { picked = picked === i.name ? null : i.name; last = ""; draw(); };
      if (i.src) { const v = f.appendChild(doc.createElement("video")); v.muted = v.autoplay = v.playsInline = true; v.srcObject = i.src; v.play().catch(() => {}); } else f.textContent = i.name.slice(0, 2).toUpperCase();
      f.appendChild(doc.createElement("figcaption")).textContent = i.name; }
  };
  draw(); const timer = setInterval(draw, 500); w.addEventListener("pagehide", () => { clearInterval(timer); if (call?.pip === w) call.pip = null; });
  return w;
}

let shell = null;
async function measure(ips) {
  let ms = null;
  for (const p of peers.values()) { try { (await p.pc.getStats()).forEach((s) => { if (s.type === "candidate-pair" && s.nominated && s.currentRoundTripTime >= 0) ms = Math.round(s.currentRoundTripTime * 1000); }); } catch {} }
  const text = (ms == null ? "Ping –" : `Ping ${ms} ms`) + (ips ? " · IP: " + Object.entries(ips).map(([n, ip]) => `${n} ${ip}`).join(", ") : "");
  document.querySelectorAll(".cl-ping").forEach((x) => (x.textContent = text));
}
function closeShell() { shell?.remove(); shell = null; document.body.classList.remove("browsing"); }
// Paginile VicPort se deschid în cadru, sub bara apelului: navbar-ul rămâne, iar deasupra lui stă starea apelului.
function browse(url, opts = {}) {
  if (!shell) {
    shell = el("div", "cl-shell", document.body);
    const bar = el("header", "cl-strip", shell);
    const logo = el("img", "", bar); logo.src = "assets/logo-144.png"; logo.alt = ""; logo.width = 26; logo.height = 26;
    const info = el("div", "cl-strip-info", bar);
    el("b", "", info, document.querySelector(".cl-head b")?.textContent || "Apel");
    el("time", "", info, document.querySelector(".cl-clock")?.textContent || "00:00");
    el("span", "cl-ping", bar, "Ping –");
    el("span", "cl-strip-status", bar, "În apel");
    const chatB = document.createElement("button"); chatB.type = "button"; chatB.textContent = "Chat"; chatB.onclick = () => { closeShell(); document.querySelector('.cl-bar [aria-label="Chat"]')?.click(); }; bar.appendChild(chatB);
    const pipB = document.createElement("button"); pipB.type = "button"; pipB.textContent = "PiP"; pipB.title = "Fereastră mică peste aplicații"; pipB.setAttribute("aria-label", "Deschide fereastra Picture-in-Picture"); pipB.onclick = () => float(document.querySelector(".cl")).catch((e) => toast(e.message, "err")); bar.appendChild(pipB);
    const back = document.createElement("button"); back.type = "button"; back.className = "back"; back.textContent = "Înapoi la apel"; back.onclick = closeShell; bar.appendChild(back);
    const f = el("iframe", "", shell); f.title = "VicPort";
    f.onload = () => { try { if (/\/apel(\.html|\/)?$/.test(f.contentWindow.location.pathname)) closeShell(); } catch {} };
    document.body.classList.add("browsing");
  }
  shell.querySelector("iframe").src = url;
  // PiP se deschide automat și cât timp navighezi prin interfața VicPort.
  if (opts.pip !== false && window.documentPictureInPicture && !documentPictureInPicture.window) float(document.querySelector(".cl")).catch(() => {});
}
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!call || !a || a.target || a.hasAttribute("download") || a.host !== location.host || e.ctrlKey || e.metaKey) return;
  const u = new URL(a.href); if (u.pathname === location.pathname && u.hash) return;
  e.preventDefault(); if (/\/apel(\.html|\/)?$/.test(u.pathname)) closeShell(); else browse(u.href);
}, true);
addEventListener("beforeunload", (e) => { if (call) e.preventDefault(); });
addEventListener("visibilitychange", () => call?.fx && push());

// ---------- Sincronizare cu serverul ----------
async function sync() {
  if (!call) return; const current = call, signals = outbox.splice(0), message = pendingText; pendingText = "";
  try {
    const d = await api(`/api/calls/${current.id}/sync`, { mic: current.mic, cam: current.cam, screen: !!current.screen, hand: !!current.hand, signals, text: message });
    if (call !== current) return;
    current.offset = (d.elapsed || 0) * 1000; current.syncAt = performance.now();
    if (!current.firstSync) { current.firstSync = true; current.initialHands = new Set(); }
    measure(d.ips);
    // Cererile de intrare (doar inițiatorul le primește)
    if (d.requests) {
      for (const r of d.requests) if (!current.reqSeen.has(r.uid)) { bell(); toast(`🔔 ${r.name} cere să intre în apel`); }
      current.reqSeen = new Set(d.requests.map((r) => r.uid));
      renderRequests(current, d.requests);
    }
    // Peer-i: adăugăm cei noi, scoatem cei plecați
    for (const [uid, p] of peers) { const m = d.members.find((x) => x.uid === uid); if (!m || m.seq !== (p.seq ??= m.seq)) { p.pc.close(); p.t.cam?.remove(); p.t.remove(); p.screen.remove(); peers.delete(uid); } }
    const me = d.members.find((x) => x.uid === d.me); current.owner = d.owner; current.self?.classList.add("mine");
    for (const m of d.members) if (m.uid !== d.me && !peers.has(m.uid) && me.seq > m.seq) peer(m, true).seq = m.seq;
    for (const s of d.signals) await signal(s.from, s.data, d.members);
    for (const m of d.members) {
      if (m.uid === d.me) continue;
      const key = m.uid + ":" + m.handAt;
      if (m.hand && m.handAt && !current.handSeen.has(key)) {
        current.handSeen.add(key);
        if (Date.now() / 1000 - m.handAt < 12) { bell(); toast(`✋ ${m.name} ridică mâna`); }
      }
      const p = peers.get(m.uid);
      if (p) { p.screen.hidden = !m.screen; label(p.t, m, (m.hand ? " · ✋" : "") + (["connected", "completed"].includes(p.pc.iceConnectionState) ? "" : " · se conectează…")); }
    }
    if (me) { label(current.self, me, " (tu)" + (me.hand ? " · ✋" : "")); current.self.classList.toggle("hand-up", !!me.hand); }
    current.grid.dataset.n = d.members.length;
    current.participantCount.textContent = `${d.members.length} ${d.members.length === 1 ? "participant" : "participanți"}`;
    current.roomHint.textContent = d.members.length === 1 ? "Ești primul în cameră. Invită pe cineva din antet." : "Dublu-clic pe o cameră pentru ecran complet.";
    // Chat (din server, ca să fie identic pentru toți)
    if (d.chat.length !== seen || d.chat.at(-1)?.at !== current.last) {
      const log = current.log, low = log.scrollHeight - log.scrollTop - log.clientHeight < 60; log.textContent = "";
      d.chat.forEach((c) => { const row = el("p", "", log); el("b", "", row, c.name + " "); el("small", "", row, new Date(c.at * 1000).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })); el("span", "", row, c.text); });
      if (low) log.scrollTop = log.scrollHeight;
      if (d.chat.length > seen && current.chat.hidden) current.chatBtn?.classList.add("new");
      seen = d.chat.length; current.last = d.chat.at(-1)?.at;
    }
    current.status.textContent = "Conectat"; loading(false);
  } catch (e) {
    outbox.unshift(...signals); if (message && !pendingText) pendingText = message;
    if (e.status === 404 || e.status === 410) return callEnded(current, e.message);
    if (call === current) current.status.textContent = "Se reconectează…";
  }
  if (call === current) setTimeout(sync, 1000);
}
function renderRequests(current, reqs) {
  const panel = current.req; if (!panel) return;
  panel.hidden = !reqs.length;
  if (!reqs.length) { panel.textContent = ""; panel.dataset.sig = ""; return; }
  const sig = reqs.map((r) => r.uid + r.name).join("|"); if (panel.dataset.sig === sig) return; panel.dataset.sig = sig; panel.textContent = "";
  el("b", "", panel, "Cereri de intrare");
  for (const r of reqs) {
    const row = el("div", "cl-req-row", panel), av = el("i", "", row, (r.name || "?").slice(0, 2).toUpperCase());
    if (r.photo) { av.style.backgroundImage = `url("${r.photo}")`; av.textContent = ""; }
    el("span", "", row, r.name);
    const act = async (ok, b) => { b.disabled = true; try { await api(`/api/calls/${current.id}/approve`, { uid: r.uid, ok }); toast(ok ? `${r.name} a fost aprobat` : `${r.name} a fost respins`); } catch (err) { toast(err.message, "err"); } finally { b.disabled = false; } };
    const yes = el("button", "cl-req-ok", row, "Aprobă"); yes.type = "button"; yes.onclick = () => act(true, yes);
    const no = el("button", "cl-req-no", row, "Respinge"); no.type = "button"; no.onclick = () => act(false, no);
  }
}

function loading(on, text = "Se localizează apelul…") {
  document.querySelector(".cl-load")?.remove();
  if (!on) return;
  const l = el("div", "cl-load", document.body); l.setAttribute("role", "status"); el("i", "", l); el("p", "", l, text);
  setTimeout(() => l.remove(), 20000);
}
async function teardown() {
  loading(false);
  if (!call) return;
  const c = call; call = null;
  try { c.pip?.close?.(); } catch {}
  closeShell(); clearInterval(c.timer); c.hands?.stop(); c.cancelPreview?.(); c.screen?.stop(); c.fx?.stop(); c.rawCam?.stop?.();
  peers.forEach((p) => { try { p.pc.close(); } catch {} }); peers.clear();
  try { stream?.getTracks().forEach((t) => t.stop()); } catch {}
  document.querySelectorAll(".cl-site, .cl").forEach((x) => x.remove());
  outbox = []; pendingText = ""; seen = 0;
  document.documentElement.classList.remove("cl-active");
}
function end(reason) {
  teardown();
  lobby();
  if (reason) toast(reason, "err");
}
async function callEnded(current, reason) {
  const code = current.code;
  teardown();
  try {
    const { items } = await api("/api/calls/reviews");
    const hit = (items || []).find((x) => x.code === code && Date.now() / 1000 - (x.ended || 0) < 180);
    if (hit) return location.replace(callUrl({ review: hit.id }));
  } catch {}
  lobby(); if (reason) toast(reason || "Apelul s-a încheiat.", "err");
}

function media(audioOn = true) {
  if (!audioOn || !navigator.mediaDevices?.getUserMedia) { stream = new MediaStream(); return Promise.resolve(); }
  return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((s) => {
    stream = s;
    s.getAudioTracks().forEach((t) => (t.enabled = audioOn));
  }).catch((e) => {
    if (["NotFoundError", "DevicesNotFoundError", "NotAllowedError", "NotReadableError"].includes(e.name)) {
      stream = new MediaStream();
      toast("Intri fără microfon. Îl poți activa din bara apelului după ce permiți accesul.");
      return;
    }
    throw new Error(e.name === "NotAllowedError" ? "Microfonul este blocat. Apasă pe lacătul din bara de adrese și permite microfonul." : "Microfonul nu a pornit: " + e.name);
  });
}
async function camera() {
  const why = { NotAllowedError: "Accesul la cameră este blocat. Apasă pe lacătul din bara de adrese și permite camera.", NotReadableError: "Camera este folosită de altă aplicație sau filă.", NotFoundError: "Nu am găsit nicio cameră pe acest dispozitiv." };
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Acest browser nu permite camera. Deschide VicPort în Chrome sau Safari, nu din altă aplicație.");
  const get = (video) => navigator.mediaDevices.getUserMedia({ video }).then((s) => s.getVideoTracks()[0]);
  try { return await get({ width: { ideal: 1280, max: 1920 }, height: { ideal: 720, max: 1080 }, frameRate: { max: 24 } }).catch((e) => { if (e.name === "OverconstrainedError") return get(true); throw e; }); }
  catch (e) { throw new Error(why[e.name] || "Camera nu a pornit: " + e.name); }
}
async function makeFx(raw, state) {
  let fx = null;
  try { fx = await (await import("./effects.js?v=102")).effects(raw); } catch {}
  if (fx && state) { try { if (state.center) fx.state.center = true; if (state.bg) await fx.set({ bg: state.bg }); } catch {} }
  return fx;
}
const myPhoto = async () => { try { const { Api } = await import("./api.js?v=102"), { avatarFor } = await import("./app-common.js?v=102");
  const url = await avatarFor(myName(), (await Api.getUser(user.uid)).avatarKey); if (url.startsWith("https://")) return url; } catch {} return user.photoURL || ""; };

// Pregătește media locală pornind de la alegerile din previzualizare și intră în apel.
async function enter(c, pre = {}) {
  const wantMic = pre.mic !== false, wantCam = !!pre.cam;
  await media(wantMic);
  let raw = null, fx = null;
  if (wantCam && navigator.mediaDevices?.getUserMedia) {
    try { raw = await camera(); fx = await makeFx(raw, { center: !!pre.center, bg: pre.bg || null }); stream.addTrack(raw); }
    catch (e) { toast(e.message, "err"); raw = null; fx = null; }
  }
  try {
    const d = await api(`/api/calls/${c.id}/join`, { name: myName(), photo: await myPhoto() });
    await start(c.id, d.ice, c.name, { code: c.code || d.code, started: d.started, elapsed: d.elapsed || 0, cam: !!raw, mic: wantMic, fx });
  } catch (e) {
    fx?.stop(); raw?.stop(); stream?.getTracks().forEach((t) => t.stop());
    end(e.message);
  }
}

// ---------- Ecranul apelului ----------
async function start(id, ice, title, init = {}) {
  loading(true);
  root.textContent = "";
  document.documentElement.classList.add("cl-active");
  const box = el("section", "cl", root), head = el("header", "cl-head", box);
  const logo = el("img", "", head); logo.src = "assets/logo-144.png"; logo.alt = "VicPort";
  const heading = el("div", "cl-heading", head);
  el("small", "", heading, "VICPORT / ÎN DIRECT");
  el("b", "", heading, title);
  const codeChip = document.createElement("button"); codeChip.type = "button"; codeChip.className = "cl-code"; codeChip.title = "Invită participanți"; codeChip.textContent = init.code || ""; head.appendChild(codeChip);
  const clock = el("time", "", head, "00:00"); clock.className = "cl-clock";
  const ping = el("span", "cl-ping", head, "Ping –"), status = el("span", "cl-status", head, "Se conectează…");
  const body = el("div", "cl-body", box), main = el("div", "cl-main", body);
  const rail = el("div", "cl-room-rail", main);
  const participantCount = el("span", "cl-participants", rail, "1 participant");
  const roomHint = el("span", "cl-room-hint", rail, "Invită pe cineva folosind codul din antet.");
  const grid = el("div", "cl-grid", main), stage = el("div", "cl-stage", main);
  const chat = el("aside", "cl-chat", body);
  const chatHead = el("div", "cl-chat-head", chat); el("b", "", chatHead, "Mesaje din apel");
  const log = el("div", "cl-log", chat);
  const composer = el("div", "cl-compose", chat);
  const emo = document.createElement("button"); emo.type = "button"; emo.className = "cl-emo"; emo.title = "Emoji"; emo.setAttribute("aria-label", "Emoji");
  emo.innerHTML = '<img src="assets/emoji/1f913.png" width="24" height="24" alt="">';
  emo.onpointerdown = (e) => e.preventDefault();
  emo.onclick = (e) => { e.stopPropagation(); line.focus(); window.vpEmoji?.(undefined, emo); };
  const line = el("input", "", composer); composer.appendChild(emo); composer.appendChild(line);
  const sendB = document.createElement("button"); sendB.type = "button"; sendB.className = "cl-send"; sendB.setAttribute("aria-label", "Trimite mesajul"); sendB.title = "Trimite";
  sendB.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-3-6z"/></svg>'; composer.appendChild(sendB);
  line.placeholder = "Scrie un mesaj…"; line.maxLength = 1000;
  const sendChat = () => { const v = line.value.trim(); if (!v) return; pendingText = v; line.value = ""; };
  line.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); sendChat(); } };
  sendB.onclick = sendChat;

  const bar = el("footer", "cl-bar", box);
  call = { id, ice, stage, grid, chat, log, status, mic: init.mic !== false, cam: !!init.cam, screen: null, hand: false, fx: init.fx || null, rawCam: null,
           code: init.code || "", offset: (init.elapsed || 0) * 1000, syncAt: performance.now(), reqSeen: new Set(), handSeen: new Set(), last: null };
  if (init.fx) call.rawCam = stream?.getVideoTracks()[0] || null;
  call.participantCount = participantCount; call.roomHint = roomHint;
  call.mic = call.mic && structTrack();
  if (structTrack()) stream.getAudioTracks().forEach((t) => (t.enabled = call.mic));
  call.self = tile("me", { name: myName(), photo: await myPhoto() });
  call.mine = share(myName());
  const write = (who, message) => { const low = log.scrollHeight - log.scrollTop - log.clientHeight < 60, row = el("p", "", log); el("b", "", row, who + " "); el("small", "", row, new Date().toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })); el("span", "", row, message); if (low) log.scrollTop = log.scrollHeight; };
  call.hands = hands(call.self, null);

  const control = (k, title, fn, cls = "cl-ic") => { const b = btn(bar, "", fn, cls); icon(b, k, title, k === "cam" && !call.cam); b.setAttribute("aria-pressed", String(k === "mic" ? call.mic : k === "cam" ? call.cam : false)); if ((k === "mic" && !call.mic)) b.classList.add("muted"); if (k === "cam" && call.cam) b.classList.add("on"); return b; };
  const micBtn = control("mic", "Microfon", async (b) => {
    if (!structTrack()) {
      const current = call;
      const audio = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (call !== current) { audio.getTracks().forEach((t) => t.stop()); return; }
      audio.getAudioTracks().forEach((t) => stream.addTrack(t));
    }
    call.mic = !call.mic; stream.getAudioTracks().forEach((t) => (t.enabled = call.mic));
    icon(b, "mic", "Microfon", !call.mic); b.classList.toggle("muted", !call.mic); b.setAttribute("aria-pressed", String(call.mic)); push();
  });
  let camBtn;
  const stopCount = () => { if (call?.counting) { call.counting = false; call.hands.count().catch(() => {}); } fingerBtn?.classList.remove("on"); };
  const camOff = (b) => { menu.hidden = true; stopCount(); call.fx?.stop(); call.fx = null; try { call.rawCam?.stop(); stream?.removeTrack(call.rawCam); } catch {} call.rawCam = null; stream?.getVideoTracks().forEach((t) => { t.stop(); stream.removeTrack(t); }); call.cam = false; middle?.classList.remove("on"); icon(b, "cam", "Cameră", true); b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); push(); };
  camBtn = control("cam", "Cameră", async (b) => {
    if (call.cam) { menu.hidden = !menu.hidden; return; }
    if (box.querySelector(".cl-pre")) return;
    const raw = await camera(), mine = call; let fx = null;
    try { fx = await makeFx(raw); } catch {}
    if (call !== mine) { fx?.stop(); return raw.stop(); }
    const pre = el("div", "cl-pre", box), v = el("video", "", pre); v.muted = v.autoplay = v.playsInline = true; v.srcObject = new MediaStream([fx?.track || raw]);
    const row = el("div", "cl-row", pre), pick = el("input", "", pre); pick.type = "file"; pick.accept = "image/*"; pick.hidden = true;
    const set = async (c) => { if (!fx) throw new Error("Efectele nu sunt disponibile pe acest dispozitiv."); await fx.set(c); };
    const tool = (path, name, fn) => { const x = document.createElement("button"); x.type = "button"; x.className = "cl-opt"; x.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${name}</span>`; x.onclick = () => Promise.resolve(fn(x)).catch((e) => toast(e.message, "err")); row.appendChild(x); return x; };
    tool("M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9a3 3 0 100 6 3 3 0 000-6z", "Centrare", async (x) => { await set({ center: !fx?.state.center }); x.classList.toggle("on", !!fx?.state.center); });
    tool("M5 5l14 14M12 3a9 9 0 100 18 9 9 0 000-18z", "Fără fundal", () => set({ bg: null }));
    tool("M12 4a4 4 0 110 8 4 4 0 010-8zM5 20a7 7 0 0114 0M3 5h2M19 5h2", "Blurat", () => set({ bg: "blur" }));
    tool("M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4", "Poză", () => pick.click());
    pick.onchange = () => { const img = new Image(); img.onload = () => set({ bg: img }).catch((e) => toast(e.message, "err")); img.src = URL.createObjectURL(pick.files[0]); };
    const end2 = el("div", "cl-row", pre);
    btn(end2, "Anulează", () => { fx?.stop(); raw.stop(); pre.remove(); }, "btn btn-ghost");
    btn(end2, "Pornește camera", () => {
      pre.remove(); if (call !== mine) { fx?.stop(); return raw.stop(); }
      stream.addTrack(raw); call.rawCam = raw; call.fx = fx; call.cam = true;
      middle?.classList.toggle("on", !!fx?.state.center); icon(b, "cam", "Cameră", false); b.classList.add("on"); b.setAttribute("aria-pressed", "true"); push();
      if (mine.counting) call.hands.count().then((on) => fingerBtn?.classList.toggle("on", on)).catch((e) => { mine.counting = false; toast("123P nu a pornit: " + e.message, "err"); });
    }, "btn btn-dark");
  });
  const apply = async (change) => { if (!call.fx) throw new Error("Efectele nu sunt disponibile."); await call.fx.set(change); };
  const menu = el("div", "cl-menu", box); menu.hidden = true;
  const opt = (path, name, fn) => { const x = document.createElement("button"); x.type = "button"; x.className = "cl-opt"; x.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${name}</span>`; x.onclick = () => Promise.resolve(fn(x)).catch((e) => toast(e.message, "err")); menu.appendChild(x); return x; };
  const file = el("input", "", menu); file.type = "file"; file.accept = "image/*"; file.hidden = true;
  file.onchange = () => { const img = new Image(); img.onload = () => apply({ bg: img }).catch((e) => toast(e.message, "err")); img.src = URL.createObjectURL(file.files[0]); };
  opt(I.cam + "M4 3l16 18", "Oprește camera", () => camOff(camBtn));
  const middle = opt(I.center, "Centrare", async (x) => { await apply({ center: !call.fx?.state.center }); x.classList.toggle("on", !!call.fx?.state.center); });
  opt("M5 5l14 14M12 3a9 9 0 100 18 9 9 0 000-18z", "Fără fundal", () => apply({ bg: null }));
  opt("M12 4a4 4 0 110 8 4 4 0 010-8zM5 20a7 7 0 0114 0M3 5h2M19 5h2M3 11h2M19 11h2", "Blur", () => apply({ bg: "blur" }));
  opt(I.bg, "Poză", () => file.click());
  if (navigator.mediaDevices?.getDisplayMedia) control("screen", "Partajează ecranul", async (b) => {
    const stop = () => { call?.screen?.stop(); if (call) { call.screen = null; b.classList.remove("on"); push(); } };
    if (call.screen) return stop();
    const track = (await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { max: 24 } } })).getVideoTracks()[0];
    call.screen = track; track.onended = stop; b.classList.add("on"); push();
  });
  // Ridică mâna: stare trimisă pe server, vizibilă tuturor și notificată cu clopoțelul cristalin.
  const handBtn = control("hand", "Ridică mâna", (b) => {
    call.hand = !call.hand; b.classList.toggle("on", call.hand); b.setAttribute("aria-pressed", String(call.hand));
    call.self.classList.toggle("hand-up", call.hand);
    toast(call.hand ? "✋ Ai ridicat mâna — toți participanții sunt anunțați" : "Ai coborât mâna");
    if (shell) { /* starea se vede și în fereastra mică */ }
  });
  handBtn.classList.add("cl-hand-btn");
  // 123P: numără degetele arătate spre cameră.
  let fingerBtn;
  const toggleCount = async (b) => {
    if (!call.cam) { toast("Pornește camera ca să numere degetele (123P)."); return; }
    b.disabled = true; b.classList.add("busy");
    try {
      const on = await call.hands.count();
      call.counting = on; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
      toast(on ? "123P activ — arată degetele spre cameră" : "123P oprit");
    } catch (e) { call.counting = false; b.classList.remove("on"); toast("123P nu a pornit: " + e.message, "err"); }
    finally { b.disabled = false; b.classList.remove("busy"); }
  };
  fingerBtn = btn(bar, "", (b) => toggleCount(b), "cl-ic cl-fingers");
  fingerBtn.innerHTML = '<span aria-hidden="true">123<sup>✋</sup></span>'; fingerBtn.title = "123P · Numără degetele"; fingerBtn.setAttribute("aria-label", "123P · Numără degetele"); fingerBtn.setAttribute("aria-pressed", "false");
  call.chatBtn = control("chat", "Chat", (b) => { b.classList.remove("new"); b.classList.toggle("on", box.classList.toggle("chat")); });
  control("apps", "Deschide VicPort", () => browse(new URL("../index.html", import.meta.url).href));
  control("mini", "Minimizează (Picture in Picture)", () => {
    browse(new URL("../index.html", import.meta.url).href, { pip: true });
    if (!window.documentPictureInPicture) { const pv = [...box.querySelectorAll("video")].find((x) => x.videoWidth); if (pv && document.pictureInPictureEnabled && !document.pictureInPictureElement) pv.requestPictureInPicture().catch(() => {}); }
  });
  // Fereastra mică pornește și automat când părăsești tabul (Chrome/Edge).
  if (window.documentPictureInPicture) { try { navigator.mediaSession.setActionHandler("enterpictureinpicture", () => { if (!documentPictureInPicture.window && box.isConnected) float(box).catch(() => {}); }); } catch {} }

  const quit = async (action) => {
    try {
      const d = await api(`/api/calls/${id}/${action}`, {});
      await teardown();
      if (d.review) return location.assign(callUrl({ review: d.review }));
      lobby();
    } catch (e) { await teardown(); if (e.status === 404) return; lobby(); throw e; }
  };
  const hang = control("end", "Închide apelul", async () => {
    if (box.querySelector(".cl-ask")) return;
    const ask = el("div", "cl-ask", box); ask.setAttribute("role", "dialog"); el("b", "", ask, call.owner ? "Închei apelul?" : "Ieși din apel?");
    if (call.owner) { btn(ask, "Închide pentru toți", () => quit("end"), "cl-all"); btn(ask, "Ies doar eu", () => quit("leave"), ""); btn(ask, "Rămân în apel", () => ask.remove(), ""); }
    else { btn(ask, "Ies din apel", () => quit("leave"), "cl-all"); btn(ask, "Rămân în apel", () => ask.remove(), ""); }
  }, "cl-ic cl-end");
  hang.firstChild?.setAttribute("viewBox", "1 2 22 20");
  const reqPanel = el("div", "cl-req", box); reqPanel.hidden = true; call.req = reqPanel;
  codeChip.textContent = init.code ? `Invită · ${init.code}` : "Invită";
  codeChip.setAttribute("aria-label", "Invită participanți: cod și link");
  codeChip.onclick = () => {
    if (box.querySelector(".cl-invite")) return;
    const dialog = el("dialog", "cl-invite", box);
    el("small", "cl-eyebrow", dialog, "ADU CONVERSAȚIA ÎMPREUNĂ");
    el("h2", "", dialog, "Invită în apel");
    el("p", "", dialog, "Trimite linkul sau codul. Participanții își pregătesc camera și cer aprobarea înainte să intre.");
    el("b", "cl-invite-code", dialog, call.code);
    const input = el("input", "cl-invite-link", dialog); input.readOnly = true; input.value = callLink(call.code); input.setAttribute("aria-label", "Linkul invitației");
    const actions = el("div", "cl-invite-actions", dialog);
    btn(actions, "Copiază linkul", () => copy(input.value, "Linkul apelului a fost copiat"), "btn btn-dark");
    btn(actions, "Copiază codul", () => copy(call.code, "Codul apelului a fost copiat"));
    if (navigator.share) btn(actions, "Trimite invitația", () => navigator.share({ title: "Apel VicPort", url: input.value }));
    btn(actions, "Închide", () => dialog.close());
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.showModal();
  };
  if (call.code) codeChip.textContent = `Invită · ${call.code}`;

  // Ceasul apelului: numără de la momentul de start al serverului, deci coincide la toți participanții.
  const tickClock = () => {
    const c = call; if (!c) return;
    const s = Math.max(0, Math.floor((c.offset + (performance.now() - c.syncAt)) / 1000));
    const txt = fmtClock(s);
    if (clock.textContent !== txt) clock.textContent = txt;
    if (shell) { const t = shell.querySelector(".cl-strip-info time"); if (t) t.textContent = txt; }
  };
  tickClock();
  let tick = 0;
  call.timer = setInterval(() => {
    tickClock();
    if (++tick % 4 === 0) adapt();
    if (shell && call) measure();
  }, 1000);
  if (call.fx) camBtn.classList.add("on");
  if (!call.mic) micBtn.classList.add("muted");
  push();
  sync();
}
const structTrack = () => !!stream && stream.getAudioTracks().length > 0;

// ---------- Lobby, cod, previzualizare și aprobare ----------
function formatCodeInput(v) { const a = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 9); return a.replace(/(.{3})(?=.)/g, "$1-"); }

async function renderJoin(brief) {
  leavePreview();
  history.replaceState(null, "", callLink(brief.code));
  root.textContent = "";
  const pre = { mic: true, cam: false, center: false, bg: null, raw: null, fx: null };
  const box = el("section", "cl-prejoin", root);
  const head = el("header", "cl-pj-head", box);
  const logo = el("img", "", head); logo.src = "assets/logo-144.png"; logo.alt = ""; logo.width = 34; logo.height = 34;
  const ht = el("div", "", head); el("small", "", ht, brief.isOwner ? "Apelul tău" : "Ai fost invitat în apelul"); el("h1", "", ht, brief.name);
  el("span", "cl-pj-code", head, brief.code);
  const grid = el("div", "cl-pj-grid", box);
  const vidBox = el("div", "cl-pj-video", grid), pv = el("video", "", vidBox); pv.muted = pv.autoplay = pv.playsInline = true; pv.hidden = true;
  const ph = el("div", "cl-pj-ph", vidBox); el("b", "", ph, "Previzualizarea camerei"); el("span", "", ph, "Pornește camera ca să te vezi înainte de apel.");
  const side = el("div", "cl-pj-side", grid);
  const meta = el("div", "cl-pj-meta", side);
  el("span", "", meta, `Inițiator: ${brief.caller}`);
  el("span", "", meta, `${brief.count}/${brief.max} participanți`);
  if (brief.scheduled) el("span", "cl-pj-when", meta, `Programat: ${fmtWhen(brief.scheduled)} · evenimentul a fost adăugat în calendarul tău`);
  const stateTag = el("span", "cl-pj-state", side); const labelState = () => {
    const s = brief.state;
    stateTag.textContent = s === "owner" ? "Ești inițiatorul acestui apel." : s === "member" ? "Ești deja în apel." : s === "approved" ? "Ai fost aprobat — poți intra." : s === "requested" ? "Se așteaptă aprobarea inițiatorului…" : s === "denied" ? "Cererea anterioară nu a fost aprobată. Poți cere din nou." : s === "full" ? "Apelul este plin (5/5)." : brief.approval ? "Intrarea necesită aprobarea inițiatorului." : "Poți intra direct în apel.";
  }; labelState();
  const controls = el("div", "cl-pj-controls", side);
  const camT = document.createElement("button"); camT.type = "button"; camT.className = "cl-pj-toggle"; camT.innerHTML = `<svg viewBox="0 0 24 24"><path d="${I.cam}"/></svg><span>Cameră</span>`;
  const micT = document.createElement("button"); micT.type = "button"; micT.className = "cl-pj-toggle"; micT.innerHTML = `<svg viewBox="0 0 24 24"><path d="${I.mic}"/></svg><span>Microfon</span>`;
  controls.append(camT, micT);
  const drawT = () => { camT.classList.toggle("on", pre.cam); camT.setAttribute("aria-pressed", String(pre.cam)); micT.classList.toggle("on", pre.mic); micT.setAttribute("aria-pressed", String(pre.mic)); micT.querySelector("span").textContent = pre.mic ? "Microfon" : "Microfon oprit"; };
  const modes = el("div", "cl-pj-modes", side); el("small", "", modes, "Mod cameră");
  const modeRow = el("div", "cl-pj-mode-row", modes);
  const modeBtns = {};
  const mode = (key, name, path) => { const b = document.createElement("button"); b.type = "button"; b.className = "cl-pj-mode"; b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${path}"/></svg><span>${name}</span>`; b.onclick = async () => {
    if (!pre.cam) { toast("Pornește întâi camera pentru a alege un mod."); return; }
    try {
      if (key === "off") await pre.fx?.set({ bg: null });
      if (key === "blur") await pre.fx?.set({ bg: "blur" });
      if (key === "img") { pick.click(); return; }
      if (key === "center") { pre.center = !pre.center; await pre.fx?.set({ center: pre.center }); }
      if (key !== "center") { pre.bgType = key; pre.bg = null; }
      Object.entries(modeBtns).forEach(([k, x]) => x.classList.toggle("on", k === key || (k === "center" && pre.center)));
      if (key === "off") { modeBtns.center?.classList.remove("on"); }
    } catch (e) { toast(e.message, "err"); }
  }; modeBtns[key] = b; modeRow.appendChild(b); return b; };
  mode("center", "Centrare", I.center); mode("off", "Fără fundal", "M5 5l14 14M12 3a9 9 0 100 18 9 9 0 000-18z"); mode("blur", "Blurat", "M12 4a4 4 0 110 8 4 4 0 010-8zM5 20a7 7 0 0114 0M3 5h2M19 5h2"); mode("img", "Poză", I.bg);
  const pick = el("input", "", modes); pick.type = "file"; pick.accept = "image/*"; pick.hidden = true;
  pick.onchange = async () => { const img = new Image(); img.onload = async () => { try { await pre.fx?.set({ bg: img }); pre.bgType = "img"; pre.bg = img; Object.values(modeBtns).forEach((x) => x.classList.remove("on")); modeBtns.img.classList.add("on"); toast("Fundalul ales a fost aplicat."); } catch (e) { toast(e.message, "err"); } }; img.src = URL.createObjectURL(pick.files[0]); };

  const stopPreview = () => { pre.fx?.stop(); pre.fx = null; pre.raw?.stop(); pre.raw = null; pv.srcObject = null; pv.hidden = true; ph.hidden = false; pre.cam = false; drawT(); };
  const startPreview = async () => {
    if (pre.cam) return;
    try {
      if (pre.loading) return; pre.loading = true; ph.querySelector("span").textContent = "Se pornește camera…";
      const raw = await camera();
      if (!box.isConnected) { raw.stop(); return; }
      pre.raw = raw;
      let fx = null; try { fx = await makeFx(raw); } catch {}
      pre.fx = fx; pre.cam = true;
      pv.srcObject = new MediaStream([fx?.track || raw]); pv.hidden = false; ph.hidden = true; pv.play().catch(() => {});
      if (pre.center) { try { await fx?.set({ center: true }); } catch {} }
      if (pre.bg) { try { await fx?.set({ bg: pre.bg }); } catch {} }
      if (pre.bgType === "blur") { try { await fx?.set({ bg: "blur" }); } catch {} }
      drawT();
    } catch (e) { toast(e.message, "err"); ph.querySelector("span").textContent = "Pornește camera ca să te vezi înainte de apel."; }
    finally { pre.loading = false; }
  };
  camT.onclick = () => { if (pre.cam) stopPreview(); else startPreview(); };
  micT.onclick = () => { pre.mic = !pre.mic; drawT(); };
  drawT();

  const waitBox = el("div", "cl-pj-wait", side); waitBox.hidden = true;
  const actions = el("div", "cl-pj-actions", side);
  const cta = el("button", "btn btn-dark cl-pj-go", actions); cta.type = "button";
  btn(actions, "Înapoi la apeluri", () => { leavePreview(); history.replaceState(null, "", callUrl()); lobby(); }, "btn btn-ghost");
  let poll = 0, closed = false, entering = false;
  const cleanup = () => { closed = true; clearTimeout(poll); poll = 0; stopPreview(); removeEventListener("pagehide", cleanup); };
  leavePreview = cleanup;
  addEventListener("pagehide", cleanup, { once: true });
  const doJoin = async () => {
    if (entering || closed) return;
    entering = true; cta.disabled = true;
    const choices = { mic: pre.mic, cam: pre.cam, center: pre.center, bg: pre.bgType === "blur" ? "blur" : pre.bg };
    cleanup();
    await enter(brief, choices);
  };
  const drawCta = () => {
    const s = brief.state;
    waitBox.hidden = s !== "requested";
    cta.disabled = s === "full" || s === "requested";
    cta.textContent = s === "owner" ? "Deschide apelul" : s === "member" ? "Revino în apel" : s === "approved" ? "Intră în apel" : s === "requested" ? "Se așteaptă aprobarea…" : s === "full" ? "Apelul este plin" : s === "denied" ? "Cere din nou aprobarea" : "Cere aprobare și intră";
    if (s === "requested") {
      waitBox.hidden = false; waitBox.replaceChildren();
      el("i", "cl-spin", waitBox).setAttribute("aria-hidden", "true");
      const detail = el("div", "", waitBox);
      el("b", "", detail, "Se așteaptă aprobarea inițiatorului");
      el("small", "", detail, `Cererea a ajuns la ${brief.caller}. Vei intra automat după aprobare.`);
    }
  };
  drawCta();
  cta.onclick = async () => {
    const s = brief.state;
    if (s === "owner" || s === "member" || s === "approved") return doJoin();
    if (s === "full") return;
    cta.disabled = true;
    try {
      const r = await api(`/api/calls/${brief.id}/request`, { name: myName(), photo: await myPhoto() });
      if (closed) return;
      brief.state = r.state || "requested"; labelState(); drawCta();
      if (brief.state === "approved") { toast("Cererea a fost aprobată!"); return doJoin(); }
      toast("Cererea de aprobare a fost trimisă inițiatorului.");
      startPoll();
    } catch (e) { cta.disabled = false; toast(e.message, "err"); }
  };
  const startPoll = () => {
    if (poll || closed) return;
    poll = setTimeout(async () => {
      poll = 0;
      try {
        const st = await api(`/api/calls/${brief.id}/status`);
        if (closed) return;
        brief.count = st.count;
        if (["approved", "owner", "member"].includes(st.state)) { brief.state = st.state; toast("Aprobat! Intri în apel…"); return doJoin(); }
        if (st.state === "denied") { brief.state = "denied"; labelState(); drawCta(); toast("Inițiatorul nu a aprobat cererea.", "err"); return; }
        stateTag.textContent = "Cererea este în așteptare. Verificăm aprobarea…";
      } catch (e) {
        if (closed) return;
        if ([404, 410].includes(e.status)) {
          waitBox.hidden = true; cta.disabled = true; cta.textContent = "Apelul s-a încheiat"; stateTag.textContent = e.message; return;
        }
        stateTag.textContent = e.status === 401 ? "Sesiunea a expirat. Autentifică-te din nou." : "Conexiunea este întreruptă. Reîncercăm verificarea aprobării…";
        if (e.status === 401) { cta.disabled = false; cta.textContent = "Autentificare"; cta.onclick = () => location.assign(loginLink()); return; }
      }
      startPoll();
    }, 1500);
  };
  if (brief.state === "requested") { cta.disabled = true; startPoll(); }
}

async function openByCode(rawCode) {
  const code = inviteCode(rawCode);
  loading(true, "Se localizează apelul…");
  try { const brief = await api("/api/calls/lookup", { code }); loading(false); await renderJoin(brief); }
  catch (e) { loading(false); throw e; }
}

function lobby() {
  if (call) return;
  leavePreview(); loading(false);
  root.textContent = ""; document.documentElement.classList.remove("cl-active");
  const box = el("section", "cl-lobby", root);
  const head = el("header", "cl-lobby-head", box);
  el("h1", "", head, "Apeluri VicPort");
  el("p", "", head, "Creează un apel cu cod, trimite linkul și așteaptă aprobarea. Totul din browser, fără instalare.");
  if (!user) { const p = el("p", "cl-note", box, "Autentifică-te ca să poți crea sau primi apeluri."); const a = el("a", "btn btn-dark", box, "Autentificare"); a.href = loginLink(); return; }
  const grid = el("div", "cl-lobby-grid", box);

  // 1) Creează un apel nou
  const create = el("section", "cl-panel", grid); el("h2", "", create, "Apel nou");
  const title = el("input", "", create); title.placeholder = "Numele apelului (ex. Ședință echipă)"; title.maxLength = 60;
  const whenRow = el("label", "cl-field", create); el("span", "", whenRow, "Programează apelul (opțional)"); const when = el("input", "", whenRow); when.type = "datetime-local";
  const apsRow = el("label", "cl-check", create); const aps = el("input", "", apsRow); aps.type = "checkbox"; aps.checked = true; apsRow.append(" Cere aprobarea mea pentru fiecare participant");
  el("small", "cl-hint", create, "Dacă stabilești data și ora, evenimentul intră automat în calendarul tău și al persoanelor aprobate.");
  const createBtn = btn(create, "Creează apelul", async (b) => {
    const dt = when.value ? new Date(when.value) : null;
    const iso = dt && !isNaN(dt) ? dt.toISOString().replace(/\.\d+Z$/, "Z") : "";
    const f = new FormData(); f.append("title", title.value.trim() || "Apel"); f.append("name", myName()); f.append("photo", await myPhoto()); f.append("scheduled", iso); f.append("approval", aps.checked ? "1" : "0");
    if (!iso) await media(true);
    let d;
    try { d = await api("/api/calls", f); } catch (e) { stream?.getTracks().forEach((t) => t.stop()); throw e; }
    if (iso) showCodeCard(create, d, true);
    else {
      const p = new URL(location.href); p.searchParams.delete("code"); history.replaceState(null, "", p);
      await start(d.id, d.ice, title.value.trim() || "Apel", { code: d.code, elapsed: 0, started: Math.floor(Date.now() / 1000), cam: false, mic: true, fx: null });
    }
  }, "btn btn-dark");
  el("div", "cl-panel-icons", create).innerHTML = `<span>🔑 Cod XXX-XXX-XXX</span><span>🔗 Link de trimis</span><span>✅ Aprobare inițiator</span><span>📅 Calendar automat</span>`;

  // 2) Intră cu codul
  const join = el("section", "cl-panel", grid); el("h2", "", join, "Intră cu codul");
  el("small", "cl-hint", join, "Ai primit un cod sau un link? Scrie codul aici sau deschide direct linkul primit.");
  const codeRow = el("div", "cl-coderow", join);
  const codeIn = el("input", "cl-codein", codeRow); codeIn.placeholder = "XXX-XXX-XXX"; codeIn.maxLength = 11; codeIn.autocomplete = "off"; codeIn.spellcheck = false; codeIn.style.textTransform = "uppercase";
  codeIn.setAttribute("aria-label", "Codul sau linkul apelului");
  codeIn.addEventListener("input", () => { codeIn.value = formatCodeInput(codeIn.value); });
  codeIn.addEventListener("paste", (e) => {
    const value = e.clipboardData?.getData("text") || "";
    if (!/^https?:\/\//i.test(value.trim())) return;
    e.preventDefault();
    try { codeIn.value = inviteCode(value); } catch (err) { toast(err.message, "err"); }
  });
  codeIn.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); joinBtn.click(); } });
  const joinBtn = btn(codeRow, "Continuă", () => openByCode(codeIn.value), "btn btn-dark");
  const codeState = el("small", "cl-hint", join);
  codeState.textContent = "Codul are 9 caractere, grupate câte 3: KFS-IFR-32R.";

  // 3) Apeluri active / programate
  const act = el("section", "cl-panel cl-actives", grid); el("h2", "", act, "Apelurile tale");
  const actList = el("div", "cl-active-list", act); actList.textContent = "Se încarcă…";
  const renderActives = async () => {
    try {
      const { items } = await api("/api/calls");
      actList.textContent = "";
      if (!items.length) { el("p", "cl-hint", actList, "Nu ai apeluri active sau programate acum."); return; }
      for (const c of items) {
        const row = el("div", "cl-active", actList);
        const info = el("div", "cl-active-info", row);
        el("b", "", info, c.name); el("small", "", info, `${c.code} · ${c.scheduled ? "programat " + fmtWhen(c.scheduled) : c.count + "/5 participanți"}${c.state === "requested" ? " · se așteaptă aprobarea" : c.state === "approved" ? " · aprobat" : ""}`);
        if (c.mine) {
          if (c.scheduled) { const lk = el("button", "cl-mini", row, "Copiază linkul"); lk.type = "button"; lk.onclick = () => copy(callLink(c.code), "Linkul apelului a fost copiat"); }
          btn(row, c.count ? "Deschide" : "Pornește", async () => {
            if (c.count) { stream = null; await media(true); try { const d = await api(`/api/calls/${c.id}/join`, { name: myName(), photo: await myPhoto() }); await start(c.id, d.ice, c.name, { code: c.code, elapsed: d.elapsed || 0, started: d.started, cam: false, mic: true, fx: null }); } catch (e) { stream?.getTracks().forEach((t) => t.stop()); throw e; } }
            else { renderJoin(await api("/api/calls/lookup", { code: c.code })); }
          }, "btn btn-dark cl-mini");
        } else {
          btn(row, c.state === "member" ? "Revino" : c.state === "approved" ? "Intră" : "Deschide", async () => renderJoin(await api("/api/calls/lookup", { code: c.code })), "btn btn-dark cl-mini");
          if (c.ring) btn(row, "Refuză", async () => { await api(`/api/calls/${c.id}/decline`, {}); renderActives(); }, "cl-mini");
        }
      }
    } catch { actList.textContent = "Lista nu s-a putut încărca."; }
  };
  renderActives();

  // Notificări push pentru apeluri/mesaje cu site-ul închis
  const notifRow = el("div", "cl-notifrow", box);
  const notifBtn = el("button", "btn btn-ghost btn-sm", notifRow, "Activează notificările"); notifBtn.type = "button";
  const notifState = el("small", "cl-hint", notifRow);
  (async () => {
    try {
      const { enablePush, pushSupported } = await import("./push.js?v=102");
      if (!pushSupported()) { notifBtn.hidden = true; notifState.textContent = "Notificările push nu sunt disponibile în acest browser."; return; }
      if (Notification.permission === "granted" && (await import("./push.js?v=102")).isSubscribed()) { notifState.textContent = "Notificările push sunt active — te anunțăm și cu site-ul închis."; notifBtn.hidden = true; return; }
      notifBtn.onclick = async () => { try { const ok = await enablePush(); notifState.textContent = ok ? "Notificările push sunt active — te anunțăm și cu site-ul închis." : "Permisiunea nu a fost acordată."; if (ok) notifBtn.hidden = true; } catch (e) { notifState.textContent = e.message; } };
    } catch {}
  })();

  // preset din Grupuri: doar titlul
  const preset = JSON.parse(sessionStorage.getItem("vp-call") || "null"); sessionStorage.removeItem("vp-call");
  if (preset && preset.title) title.value = String(preset.title).slice(0, 60);
}

function showCodeCard(parent, d, scheduled) {
  const old = parent.querySelector(".cl-codecard"); old?.remove();
  const card = el("div", "cl-codecard", parent);
  el("small", "", card, scheduled ? "Apelul a fost programat. Trimite codul sau linkul:" : "Codul apelului:");
  el("b", "cl-bigcode", card, d.code);
  const link = callLink(d.code);
  const row = el("div", "cl-codecard-row", card);
  btn(row, "Copiază codul", () => copy(d.code, "Codul a fost copiat"), "btn btn-ghost btn-sm");
  btn(row, "Copiază linkul", () => copy(link, "Linkul a fost copiat"), "btn btn-dark btn-sm");
  if (navigator.share) btn(row, "Trimite…", () => navigator.share({ title: "Apel VicPort", text: `Intră în apelul „${d.name || "Apel"}” cu codul ${d.code}`, url: link }), "btn btn-ghost btn-sm");
  if (scheduled) btn(row, "Pornește acum", async () => { await media(true); try { const j = await api(`/api/calls/${d.id}/join`, { name: myName(), photo: await myPhoto() }); await start(d.id, d.ice || j.ice, parent.querySelector("input")?.value || "Apel", { code: d.code, elapsed: j.elapsed || 0, started: j.started, cam: false, mic: true, fx: null }); } catch (e) { stream?.getTracks().forEach((t) => t.stop()); throw e; } }, "btn btn-dark btn-sm");
}

// ---------- Pagina de raport după apel ----------
async function renderReview(rid) {
  root.textContent = "";
  loading(true, "Se încarcă raportul apelului…");
  let d;
  try { d = await api("/api/calls/reviews/" + encodeURIComponent(rid)); } catch (e) { loading(false); const b = el("section", "cl-review err", root); el("h1", "", b, "Raportul nu poate fi afișat"); el("p", "", b, e.message); const a = el("a", "btn btn-dark", b, "Înapoi la apeluri"); a.href = "apel.html"; return; }
  loading(false);
  const box = el("section", "cl-review", root);
  const head = el("header", "rv-head", box);
  const logo = el("img", "", head); logo.src = "assets/logo-144.png"; logo.alt = ""; logo.width = 36; logo.height = 36;
  const ht = el("div", "", head); el("small", "", ht, "Raport de apel · trimis administratorului"); el("h1", "", ht, d.title || "Apel"); el("p", "", ht, `${d.code || ""} · ${fmtWhen(new Date((d.started || 0) * 1000).toISOString())}`);
  el("span", "rv-badge", head, "Încheiat");
  const stats = el("div", "rv-stats", box);
  const stat = (v, l, tone = "") => { const c = el("div", "rv-stat " + tone, stats); el("b", "", c, v); el("span", "", c, l); };
  stat(fmtDur(d.duration), "Durată totală"); stat(String((d.participants || []).length), "Persoane conectate"); stat(String(d.chatCount || 0), "Mesaje în apel"); stat(String(d.handRaises || 0), "Ridicări de mână");
  stat(String(d.rating || 0) + " / 5", "Nota apelului", "rv-star-stat");
  const cols = el("div", "rv-grid", box);
  // Participanți
  const pc = el("section", "rv-card", cols); el("h2", "", pc, "Persoane conectate");
  (d.participants || []).forEach((p) => {
    const row = el("div", "rv-person", pc), av = el("i", "", row, (p.name || "?").slice(0, 2).toUpperCase());
    if (p.photo) { av.style.backgroundImage = `url("${p.photo}")`; av.textContent = ""; }
    const info = el("div", "", row); el("b", "", info, p.name + (p.uid === d.owner ? " · inițiator" : "") + (user && p.uid === user.uid ? " (tu)" : ""));
    el("small", "", info, `conectat ${fmtDur(p.seconds)} · a intrat la ${new Date(p.joined * 1000).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })}`);
  });
  if (!(d.participants || []).length) el("p", "cl-hint", pc, "Nimeni nu a rămas conectat.");
  // Desfășurarea apelului
  const tc = el("section", "rv-card", cols); el("h2", "", tc, "Desfășurarea apelului");
  const TL = { start: ["▶", "Apelul a început"], join: ["→", "a intrat în apel"], leave: ["←", "a ieșit din apel"], hand: ["✋", "a ridicat mâna"], hand_down: ["👇", "a coborât mâna"], approved: ["✅", "a fost aprobat"], denied: ["⛔", "a fost respins"], host: ["👑", "a preluat rolul de inițiator"] };
  const tl = el("ol", "rv-timeline", tc);
  (d.timeline || []).forEach((e) => { const [ic, txt] = TL[e.type] || ["•", e.type]; const li = el("li", "rv-ev rv-" + e.type, tl); const off = Math.max(0, Math.round((e.at || 0) - (d.started || 0))); el("time", "", li, fmtClock(off)); el("i", "", li, ic); el("span", "", li, e.type === "start" ? "Apelul a început" : `${e.name} ${txt}`); });
  if (!(d.timeline || []).length) el("p", "cl-hint", tc, "Nu există evenimente înregistrate.");
  // Mesaje din apel (dacă au fost)
  if (d.chat && d.chat.length) {
    const cc = el("section", "rv-card rv-chat", box); el("h2", "", cc, "Mesaje din apel");
    d.chat.slice(-12).forEach((m) => { const r = el("p", "", cc); el("b", "", r, m.name + " "); el("small", "", r, new Date((m.at || 0) * 1000).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })); el("span", "", r, m.text); });
  }
  // Feedback opțional (notă + comentariu)
  const fb = el("section", "rv-card rv-feedback", box); el("h2", "", fb, "Cum a fost apelul?");
  el("p", "cl-hint", fb, "Nota și comentariul sunt opționale. Comentariul apare în raportul văzut de inițiator și administrator.");
  let rating = Number(d.rating || 0);
  const stars = el("div", "rv-stars", fb); stars.setAttribute("role", "radiogroup"); stars.setAttribute("aria-label", "Nota apelului");
  const starBtns = [];
  const paintStars = (n) => starBtns.forEach((b, i) => { b.classList.toggle("on", i < n); b.setAttribute("aria-checked", String(i === n - 1)); });
  for (let i = 1; i <= 5; i++) { const b = document.createElement("button"); b.type = "button"; b.className = "rv-star"; b.textContent = "★"; b.setAttribute("role", "radio"); b.setAttribute("aria-label", i + " din 5"); b.onclick = () => { rating = rating === i ? 0 : i; paintStars(rating); }; stars.appendChild(b); starBtns.push(b); }
  paintStars(rating);
  const note = el("textarea", "", fb); note.rows = 3; note.maxLength = 600; note.placeholder = "Lasă un comentariu despre apel (opțional)…";
  const fbRow = el("div", "rv-fb-row", fb);
  btn(fbRow, "Trimite feedback-ul", async () => {
    const text = note.value.trim();
    if (!rating && !text) throw new Error("Alege o notă sau scrie un comentariu.");
    await api(`/api/calls/reviews/${encodeURIComponent(rid)}/feedback`, { rating, comment: text });
    toast("Mulțumim! Feedback-ul a fost trimis."); note.value = ""; loadComments(); if (rating) { d.rating = rating; }
  }, "btn btn-dark");
  el("span", "cl-hint", fbRow, "Opțional · maximum 600 de caractere");
  const cBox = el("div", "rv-comments", fb); el("h3", "", cBox, "Comentarii");
  const cList = el("div", "", cBox);
  const drawComments = (comments) => { cList.textContent = ""; if (!comments || !comments.length) { el("p", "cl-hint", cList, "Nu există comentarii încă."); return; }
    comments.slice().reverse().forEach((c) => { const r = el("div", "rv-comment", cList); const h = el("div", "rv-comment-head", r); el("b", "", h, c.name || "Utilizator"); if (c.rating) el("span", "rv-cstars", h, "★".repeat(c.rating)); el("time", "", h, new Date(c.at * 1000).toLocaleString("ro-RO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })); if (c.text) el("p", "", r, c.text); }); };
  const loadComments = async () => { try { const fresh = await api(`/api/calls/reviews/${encodeURIComponent(rid)}`); drawComments(fresh.comments || []); } catch { drawComments(d.comments || []); } };
  drawComments(d.comments || []);
  const foot = el("div", "rv-foot", box);
  const back = el("a", "btn btn-dark", foot, "Înapoi la apeluri"); back.href = "apel.html";
  const shareBtn = btn(foot, "Copiază codul apelului", () => copy(d.code || "", "Codul a fost copiat"), "btn btn-ghost"); if (!d.code) shareBtn.hidden = true;
}

async function route() {
  const q = new URLSearchParams(location.search);
  const rev = q.get("review");
  if (rev) return renderReview(rev);
  const code = q.get("code") || q.get("c");
  if (code) {
    if (!user) { lobby(); const p = el("p", "cl-note", root, "Autentifică-te ca să intri în apelul primit prin link."); const a = el("a", "btn btn-dark", root, "Autentificare"); a.href = loginLink(); a.addEventListener("click", () => sessionStorage.setItem("vp-return", location.href)); return; }
    try { return await openByCode(code); } catch (e) { lobby(); toast(e.message, "err"); }
  }
  const want = q.get("join");
  if (want) {
    try {
      const c = (await api("/api/calls")).items.find((x) => x.id === want);
      history.replaceState(null, "", location.pathname);
      if (!c) { lobby(); toast("Apelul s-a încheiat deja.", "err"); return; }
      if (c.state === "owner" || c.state === "member" || c.state === "approved") { stream = null; await media(true); try { const d = await api(`/api/calls/${c.id}/join`, { name: myName(), photo: await myPhoto() }); await start(c.id, d.ice, c.name, { code: c.code, elapsed: d.elapsed || 0, started: d.started, cam: false, mic: true, fx: null }); } catch (e) { stream?.getTracks().forEach((t) => t.stop()); throw e; } return; }
      return renderJoin(await api("/api/calls/lookup", { code: c.code }));
    } catch (e) { lobby(); toast(e.message, "err"); return; }
  }
  lobby();
}

let joining = false;
window.vpJoin = async (id) => {
  if (call || joining) return; joining = true;
  try {
    const c = (await api("/api/calls")).items.find((x) => x.id === id); if (!c) throw new Error("Apelul nu mai există.");
    if (c.state === "owner" || c.state === "member" || c.state === "approved") { stream = null; await media(true); const d = await api(`/api/calls/${c.id}/join`, { name: myName(), photo: await myPhoto() }); await start(c.id, d.ice, c.name, { code: c.code, elapsed: d.elapsed || 0, started: d.started, cam: false, mic: true, fx: null }); }
    else await renderJoin(await api("/api/calls/lookup", { code: c.code }));
  } catch (e) { toast(e.message, "err"); } finally { joining = false; }
};
if (/[?&](code|c|join|review)=/.test(location.search)) loading(true, "Se localizează apelul…");
let authUid;
onAuthChange(async (next) => {
  if (authUid === (next?.uid || null)) return;
  authUid = next?.uid || null; user = next;
  if (call) await teardown();
  leavePreview();
  try { await route(); }
  catch (e) { loading(false); root.textContent = ""; el("p", "", root, e.message); }
});
