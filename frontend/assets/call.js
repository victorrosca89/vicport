import { hands } from "./hands.js?v=v67";
import { initFirebase, getIdToken } from "./firebase.js?v=v67";
const root = document.getElementById("callPage");
const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent.appendChild(e); return e; };
const btn = (parent, text, fn, cls = "btn btn-ghost") => { const b = el("button", cls, parent, text); b.type = "button"; b.onclick = async () => { if (b.dataset.busy) return; b.dataset.busy = "1"; try { await fn(b); } catch (e) { alert(e.message); } finally { delete b.dataset.busy; } }; return b; };
const api = async (path, body) => { const form = body instanceof FormData;
  const r = await fetch(window.VICPORT_API_BASE + path, { method: body ? "POST" : "GET", body: body && (form ? body : JSON.stringify(body)), headers: { Authorization: "Bearer " + (await getIdToken()), ...(body && !form ? { "Content-Type": "application/json" } : {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(typeof j.detail === "string" ? j.detail : "Eroare " + r.status), { status: r.status }); return j; };
const LEVELS = [[1080, 24, 2500000], [720, 24, 1500000], [540, 20, 800000], [360, 15, 350000]];
let call = null, stream, user, outbox = [], text = "", seen = 0;
const peers = new Map();
const myName = () => user.displayName || user.email.split("@")[0];
const I = { apps: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", hand: "M7 12V6a1.5 1.5 0 013 0v5V4a1.5 1.5 0 013 0v7V5a1.5 1.5 0 013 0v7V8a1.5 1.5 0 013 0v7a6 6 0 01-6 6h-2a6 6 0 01-4-2l-4-5c1-2 3-1 4 1", chat: "M4 5h16v11H9l-5 4z", pip: "M3 5h18v14H3zM12 12h7v5h-7z", bg: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4", center: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9a3 3 0 100 6 3 3 0 000-6z", mic: "M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3", cam: "M3 7h12v10H3zM15 10l6-3v10l-6-3", screen: "M3 4h18v12H3zM8 20h8M12 13V7M9 10l3-3 3 3", chat: "M4 5h16v11H9l-5 4z", mini: "M4 14h6v6M20 10h-6V4M14 10l6-6M4 20l6-6", end: "M3 15c5-6 13-6 18 0l-3 3-3-2v-3q-3-1-6 0v3l-3 2z" };
const icon = (b, k, title, off) => { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/>${off ? '<path d="M4 3l16 18"/>' : ""}</svg>`; b.title = title; b.setAttribute("aria-label", title); };
function tile(uid, m) {
  const t = el("figure", "cl-tile off", call.grid), bg = el("div", "cl-bg", t), c = el("div", "cl-circle", t);
  for (const box of [bg, c]) {
    if (m.photo) { const i = el("img", "", box); i.src = m.photo; i.alt = ""; i.referrerPolicy = "no-referrer"; } else el("span", "", box, m.name.slice(0, 2).toUpperCase());
    const v = el("video", "", box); v.autoplay = v.playsInline = true; v.muted = true;
  }
  if (uid !== "me") el("audio", "", t).autoplay = true;
  el("figcaption", "", t); return t;
}
const unlock = () => addEventListener("pointerdown", () => document.querySelectorAll(".cl audio").forEach((a) => a.play().catch(() => {})), { once: true });
const show = (t, stream) => t.querySelectorAll("video, audio").forEach((v) => { v.srcObject = stream; v.play().catch(() => v.tagName === "AUDIO" && unlock()); });
const full = (f) => { if (document.fullscreenElement) return document.exitFullscreen(); const v = f.querySelector("video"); if (f.requestFullscreen) f.requestFullscreen().catch(() => {}); else v.webkitEnterFullscreen?.(); };
const panel = (name) => { const f = el("figure", "cl-share", call.stage), v = el("video", "", f); v.autoplay = v.playsInline = v.muted = true; el("figcaption", "", f, name); btn(f, "Ecran complet", () => full(f), "cl-full"); v.ondblclick = () => full(f); f.hidden = true; return f; };
const camPanel = (t, m) => { t.cam ||= panel("Camera: " + m.name); const v = t.cam.querySelector("video"), src = t.querySelector("video").srcObject; if (v.srcObject !== src) v.srcObject = src; t.cam.hidden = !m.cam; };
const label = (t, m, extra = "") => { t.querySelector("figcaption").textContent = `${m.name}${m.mic ? "" : " · mut"}${extra}`; t.classList.toggle("off", !m.cam); };
const outgoing = () => [stream.getAudioTracks()[0] || null, ((!document.hidden || call.fx?.state.bg || call.fx?.state.center) && call.fx?.track) || stream.getVideoTracks()[0] || null, call.screen];
const only = (track) => new MediaStream(track ? [track] : []);
const share = (name) => panel("Ecranul: " + name);
const push = () => { const o = outgoing(); peers.forEach((p) => p.pc.getTransceivers().forEach((x, i) => x.sender.replaceTrack(o[i]).catch(() => {})));
  const v = call.self.querySelector("video"); if (v.srcObject?.getVideoTracks()[0] !== (o[1] || undefined)) show(call.self, only(o[1]));
  call.mine.hidden = !call.screen; call.mine.querySelector("video").srcObject = only(call.screen); };
function peer(m, offerer) {
  const pc = new RTCPeerConnection({ iceServers: call.ice }), t = tile(m.uid, m), media = new MediaStream();
  const p = { pc, t, screen: share(m.name), level: 1, bad: 0, good: 0, queue: [] }; peers.set(m.uid, p); call.hands.link(p, offerer);
  const send = (data) => outbox.push({ to: m.uid, data });
  pc.onicecandidate = (e) => e.candidate && send({ ice: e.candidate });
  pc.ontrack = (e) => { if (pc.getTransceivers().indexOf(e.transceiver) === 2) p.screen.querySelector("video").srcObject = only(e.track); else { media.addTrack(e.track); show(t, media); } };
  if (offerer) { const o = outgoing(); ["audio", "video", "video"].forEach((kind, i) => pc.addTransceiver(o[i] || kind, { direction: "sendrecv" }));
    p.offer = async (restart) => { await pc.setLocalDescription(await pc.createOffer({ iceRestart: restart })); send({ sdp: pc.localDescription }); }; p.offer(false);
    pc.oniceconnectionstatechange = () => pc.iceConnectionState === "failed" && p.offer(true); }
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
    (await p.pc.getStats()).forEach((s) => { if (s.type === "remote-inbound-rtp") { loss = Math.max(loss, s.fractionLost || 0); rtt = Math.max(rtt, s.roundTripTime || 0); } if (s.type === "inbound-rtp" && s.kind === "audio") speaking = s.audioLevel > 0.02; });
    p.t.classList.toggle("talk", speaking);
    if (loss > 0.06 || rtt > 0.4) { p.good = 0; if (++p.bad >= 2 && p.level < 3) { p.level++; p.bad = 0; } }
    else if (loss < 0.02 && rtt < 0.2) { p.bad = 0; if (++p.good >= 6 && p.level > 0) { p.level--; p.good = 0; } }
    const sender = p.pc.getSenders().find((s) => s.track?.kind === "video"); if (!sender) continue;
    const [height, fps, rate] = LEVELS[p.level], params = sender.getParameters(); if (!params.encodings?.length) continue;
    Object.assign(params.encodings[0], { maxBitrate: rate, maxFramerate: fps, scaleResolutionDownBy: Math.max(1, (sender.track.getSettings().height || height) / height) });
    await sender.setParameters(params).catch(() => {});
  }
}
async function float(box) {
  const w = await documentPictureInPicture.requestWindow({ width: 440, height: 360 }), doc = w.document;
  const css = doc.head.appendChild(doc.createElement("style"));
  css.textContent = "body{margin:0;height:100vh;display:flex;flex-direction:column;background:#111215;color:#fff;font:600 13px DM Sans,system-ui}main{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));grid-auto-rows:1fr;gap:6px;padding:6px}figure{margin:0;position:relative;min-height:0;border-radius:14px;overflow:hidden;background:#1A1C20;display:grid;place-items:center;font-size:30px}video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}figcaption{position:absolute;left:6px;bottom:6px;padding:2px 8px;border-radius:8px;background:#F5F4F0;color:#121316;font:600 11px JetBrains Mono,monospace}nav{display:flex;justify-content:center;gap:10px;padding:8px}button{border:0;border-radius:99px;width:44px;height:44px;flex:none;display:grid;place-items:center;padding:0;background:#ffffff24;color:#fff;font:inherit;cursor:pointer}nav svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}button.off{background:#E5B630;color:#121316}button.on{background:#F5F4F0;color:#121316}.end{background:#D33A2C}figure{border:2px solid #2A2D35}figure.talk{border-color:#E85B3F}figure{cursor:pointer;min-width:0}figure.big{grid-column:1/-1;grid-row:span 3;order:-1}figure.share video{object-fit:contain}figure:not(.share) video{transform:scaleX(-1)}figcaption{max-width:90%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}@media(max-width:260px),(max-height:200px){figcaption{display:none}nav{gap:4px;padding:4px}button{width:30px;height:30px}}";
  const grid = doc.body.appendChild(doc.createElement("main")), nav = doc.body.appendChild(doc.createElement("nav"));
  const press = (label) => box.querySelector(`.cl-bar [aria-label="${label}"]`);
  const buttons = ["Microfon", "Cameră", "Partajează ecranul", "Ridică mâna", "Chat", "Închide apelul"].map((part) => {
    const src = [...box.querySelectorAll(".cl-bar button")].find((x) => (x.getAttribute("aria-label") || x.title || "").toLowerCase().includes(part.split(" ")[0].toLowerCase()));
    if (!src) return null; const b = nav.appendChild(doc.createElement("button")); b.title = part; b.setAttribute("aria-label", part);
    if (part === "Închide apelul") b.className = "end";
    b.onclick = () => { if (part !== "Microfon" && part !== "Ridică mâna") window.focus(); src.click(); if (part === "Închide apelul") w.close(); last = ""; setTimeout(draw, 50); };
    return [b, src]; }).filter(Boolean);
  let last = "", picked = null;
  const draw = () => {
    if (!box.isConnected) return w.close();
    for (const [b, src] of buttons) { const icon = src.querySelector("svg"); if (icon && b.innerHTML !== icon.outerHTML) b.innerHTML = icon.outerHTML; b.classList.toggle("off", src.classList.contains("muted")); b.classList.toggle("on", src.classList.contains("on")); }
    const items = [...box.querySelectorAll(".cl-tile, .cl-share")].filter((t) => !t.hidden).map((t) => { const v = t.querySelector("video"), on = !t.classList.contains("off"); return { name: t.querySelector("figcaption").textContent, src: on ? v?.srcObject : null, share: t.classList.contains("cl-share"), mine: t.classList.contains("mine") }; });
    const big = items.find((i) => i.name === picked) || items.find((i) => i.share && i.src);
    const key = items.map((i) => i.name + (i.src?.getVideoTracks()[0]?.id || "")).join("|") + (big?.name || ""); if (key === last) return; last = key; grid.textContent = "";
    for (const i of items) { const f = grid.appendChild(doc.createElement("figure")); f.className = [i === big && "big", i.share && "share", i.mine && "mine"].filter(Boolean).join(" "); f.onclick = () => { picked = picked === i.name ? null : i.name; last = ""; draw(); }; if (i.src) { const v = f.appendChild(doc.createElement("video")); v.muted = v.autoplay = v.playsInline = true; v.srcObject = i.src; v.play().catch(() => {}); } else f.textContent = i.name.slice(0, 2).toUpperCase(); f.appendChild(doc.createElement("figcaption")).textContent = i.name; }
  };
  draw(); const timer = setInterval(draw, 500); w.addEventListener("pagehide", () => clearInterval(timer));
}
let shell;
// Ping-ul real dintre participanți (WebRTC) și, doar pentru admin, adresele IP.
async function measure(ips) {
  let ms = null;
  for (const p of peers.values()) { try { (await p.pc.getStats()).forEach((s) => { if (s.type === "candidate-pair" && s.nominated && s.currentRoundTripTime >= 0) ms = Math.round(s.currentRoundTripTime * 1000); }); } catch {} }
  const text = (ms == null ? "Ping –" : `Ping ${ms} ms`) + (ips ? " · IP: " + Object.entries(ips).map(([n, ip]) => `${n} ${ip}`).join(", ") : "");
  document.querySelectorAll(".cl-ping").forEach((x) => (x.textContent = text));
  if (shell) shell.querySelector("time").textContent = document.querySelector(".cl-head time")?.textContent || "";
}
function closeShell() { shell?.remove(); shell = null; document.body.classList.remove("browsing"); }
// Alte pagini VicPort se deschid peste apel, într-un cadru, ca apelul să nu se închidă.
function browse(url) {
  if (!shell) {
    shell = el("div", "cl-shell", document.body); const bar = el("header", "", shell);
    el("b", "", bar, document.querySelector(".cl-head b")?.textContent || "Apel"); el("time", "", bar, document.querySelector(".cl-head time")?.textContent || ""); el("span", "cl-ping", bar, "Ping –");
    btn(bar, "Chat", () => { closeShell(); document.querySelector('.cl-bar [aria-label="Chat"]')?.click(); }, "");
    btn(bar, "Înapoi la apel", closeShell, "back");
    const f = el("iframe", "", shell); f.title = "VicPort";
    f.onload = () => { try { if (/\/apel(\.html|\/)?$/.test(f.contentWindow.location.pathname)) closeShell(); } catch {} };
    document.body.classList.add("browsing");
  }
  shell.querySelector("iframe").src = url;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!call || !a || a.target || a.hasAttribute("download") || a.host !== location.host || e.ctrlKey || e.metaKey) return;
  const u = new URL(a.href); if (u.pathname === location.pathname && u.hash) return;
  e.preventDefault(); if (/\/apel(\.html|\/)?$/.test(u.pathname)) closeShell(); else browse(u.href);
}, true);
addEventListener("beforeunload", (e) => { if (call) e.preventDefault(); });
async function sync() {
  if (!call) return; const current = call, signals = outbox.splice(0), message = text; text = "";
  try {
    const d = await api(`/api/calls/${current.id}/sync`, { mic: current.mic, cam: current.cam, screen: !!current.screen, signals, text: message });
    if (call !== current) return;
    measure(d.ips);
    for (const [uid, p] of peers) { const m = d.members.find((x) => x.uid === uid); if (!m || m.seq !== (p.seq ??= m.seq)) { p.pc.close(); p.t.cam?.remove(); p.t.remove(); p.screen.remove(); peers.delete(uid); } }
    const me = d.members.find((x) => x.uid === d.me); current.owner = d.owner; current.self?.classList.add("mine");
    for (const m of d.members) if (m.uid !== d.me && !peers.has(m.uid) && me.seq > m.seq) peer(m, true).seq = m.seq;
    for (const s of d.signals) await signal(s.from, s.data, d.members);
    for (const m of d.members) { const p = peers.get(m.uid); if (p) p.screen.hidden = !m.screen; if (p) label(p.t, m, ["connected", "completed"].includes(p.pc.iceConnectionState) ? "" : " · se conectează…"); }
    label(current.self, me, " (tu)"); current.grid.dataset.n = d.members.length;
    if (d.chat.length !== seen || d.chat.at(-1)?.at !== current.last) { const log = current.log, low = log.scrollHeight - log.scrollTop - log.clientHeight < 60; log.textContent = "";
      d.chat.forEach((c) => { const row = el("p", "", log); el("b", "", row, c.name + " "); el("small", "", row, new Date(c.at * 1000).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })); el("span", "", row, c.text); });
      if (low) log.scrollTop = log.scrollHeight; if (d.chat.length > seen && current.chat.hidden) current.chatBtn.classList.add("new"); seen = d.chat.length; current.last = d.chat.at(-1)?.at; }
    current.status.textContent = "Conectat"; loading(false);
  } catch (e) { outbox.unshift(...signals); text = message; if (e.status === 404 || e.status === 410) return end(e.message); current.status.textContent = "Se reconectează…"; }
  if (call === current) setTimeout(sync, 1000);
}
function end(reason) {
  loading(false);
  if (!call) return; closeShell(); clearInterval(call.timer); call.hands?.stop(); if (root.querySelector(".cl-pre")) call.cancelPreview?.(); call.screen?.stop(); call.fx?.stop(); document.querySelector(".cl-sound")?.remove(); peers.forEach((p) => p.pc.close()); peers.clear(); stream.getTracks().forEach((t) => t.stop()); call = null; outbox = []; seen = 0;
  lobby(); if (reason) alert(reason);
}
const loading = (on) => { document.querySelector(".cl-load")?.remove(); if (!on) return; const l = el("div", "cl-load", document.body); l.setAttribute("role", "status"); el("i", "", l); el("p", "", l, "Se localizează apelul…"); setTimeout(() => l.remove(), 15000); };
if (/[?&]join=/.test(location.search)) loading(true);
async function start(id, ice, title) {
  loading(true);
  root.textContent = "";
  const box = el("section", "cl", root), head = el("header", "cl-head", box); const logo = el("img", "", head); logo.src = "assets/logo-144.png"; logo.alt = "VicPort";
  el("b", "", head, title); const clock = el("time", "", head, "00:00"), ping = el("span", "cl-ping", head, "Ping –"), status = el("span", "", head, "Se conectează…");
  const body = el("div", "cl-body", box), main = el("div", "cl-main", body), grid = el("div", "cl-grid", main), stage = el("div", "cl-stage", main), chat = el("aside", "cl-chat", body), log = el("div", "cl-log", chat), line = el("input", "", chat), bar = el("footer", "cl-bar", box);
  line.placeholder = "Scrie și apasă Enter"; line.maxLength = 1000; line.onkeydown = (e) => { if (e.key === "Enter" && line.value.trim()) { if (!call.hands.say(myName(), line.value)) return alert("Încă nu este nimeni conectat."); call.write(myName(), line.value); line.value = ""; } };
  call = { id, ice, stage, grid, chat, log, status, mic: true, cam: false, screen: null };
  call.self = tile("me", { name: myName(), photo: await myPhoto() }); call.mine = share(myName()); const write = (who, message) => { const low = log.scrollHeight - log.scrollTop - log.clientHeight < 60, row = el("p", "", log); el("b", "", row, who + " "); el("small", "", row, new Date().toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })); el("span", "", row, message); if (low) log.scrollTop = log.scrollHeight; };
  call.write = write; call.hands = hands(call.self, (who, message) => { write(who, message); if (!box.classList.contains("chat")) call.chatBtn?.classList.add("new"); });
  const control = (k, title, fn, cls = "cl-ic") => { const b = btn(bar, "", fn, cls); icon(b, k, title, k === "cam"); return b; };
  control("mic", "Microfon", (b) => { call.mic = !call.mic; stream.getAudioTracks().forEach((t) => (t.enabled = call.mic)); icon(b, "mic", "Microfon", !call.mic); b.classList.toggle("muted", !call.mic); b.setAttribute("aria-pressed", String(!call.mic)); });
  let camBtn;
  const camOff = (b) => { menu.hidden = true; count.classList.remove("on"); if (call.counting) { call.counting = false; call.hands.count(); } call.fx?.stop(); call.fx = null; stream.getVideoTracks().forEach((t) => { t.stop(); stream.removeTrack(t); }); call.cam = false; middle.classList.remove("on"); icon(b, "cam", "Cameră", true); push(); };
  control("cam", "Cameră", async (b) => {
    camBtn = b; if (call.cam) { menu.hidden = !menu.hidden; return; }
    if (box.querySelector(".cl-pre")) return;
    const raw = await camera(), mine = call; let fx = null;
    try { fx = await (await import("./effects.js?v=v67")).effects(raw); } catch {}
    if (call !== mine) { fx?.stop(); return raw.stop(); }
    const pre = el("div", "cl-pre", box), v = el("video", "", pre); v.muted = v.autoplay = v.playsInline = true; v.srcObject = new MediaStream([fx?.track || raw]);
    const row = el("div", "cl-row", pre), pick = el("input", "", pre); pick.type = "file"; pick.accept = "image/*"; pick.hidden = true;
    const set = async (c) => { if (!fx) throw new Error("Efectele nu sunt disponibile pe acest dispozitiv."); await fx.set(c); };
    let fingersOn = false;
    const tool = (path, name, fn) => { const x = btn(row, "", fn, "cl-opt"); x.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${name}</span>`; return x; };
    tool("M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9a3 3 0 100 6 3 3 0 000-6z", "Centrare", async (x) => { await set({ center: !fx?.state.center }); x.classList.toggle("on", fx.state.center); });
    tool("M5 5l14 14M12 3a9 9 0 100 18 9 9 0 000-18z", "Fără fundal", () => set({ bg: null }));
    tool("M12 4a4 4 0 110 8 4 4 0 010-8zM5 20a7 7 0 0114 0M3 5h2M19 5h2", "Blurat", () => set({ bg: "blur" }));
    tool("M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4", "Poză", () => pick.click());
    pick.onchange = () => { const img = new Image(); img.onload = () => set({ bg: img }).catch((e) => alert(e.message)); img.src = URL.createObjectURL(pick.files[0]); };
    const end2 = el("div", "cl-row", pre);
    btn(end2, "Anulează", () => { fx?.stop(); raw.stop(); pre.remove(); }, "btn btn-ghost");
    btn(end2, "Pornește camera", () => { pre.remove(); if (call !== mine) { fx?.stop(); return raw.stop(); } stream.addTrack(raw); call.fx = fx; call.cam = true; middle.classList.toggle("on", !!fx?.state.center); icon(b, "cam", "Cameră", false); push(); if (fingersOn && !call.counting) call.hands.count().then((on) => { mine.counting = on; count.classList.toggle("on", on); }).catch((e) => alert("Numărarea degetelor nu a pornit: " + e.message)); }, "btn btn-dark");
    mine.cancelPreview = () => { fx?.stop(); raw.stop(); };
  });
  const apply = async (change) => { if (!call.fx) throw new Error("Efectele nu sunt disponibile."); await call.fx.set(change); };
  const menu = el("div", "cl-menu", box); menu.hidden = true;
  const opt = (path, name, fn) => { const x = btn(menu, "", fn, "cl-opt"); x.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${name}</span>`; return x; };
  const file = el("input", "", menu); file.type = "file"; file.accept = "image/*"; file.hidden = true;
  file.onchange = () => { const img = new Image(); img.onload = () => apply({ bg: img }).catch((e) => alert(e.message)); img.src = URL.createObjectURL(file.files[0]); };
  opt(I.cam + "M4 3l16 18", "Oprește", () => camOff(camBtn));
  const middle = opt(I.center, "Centrare", async (x) => { await apply({ center: !call.fx?.state.center }); x.classList.toggle("on", call.fx.state.center); });
  opt("M5 5l14 14M12 3a9 9 0 100 18 9 9 0 000-18z", "Fără fundal", () => apply({ bg: null }));
  opt("M12 4a4 4 0 110 8 4 4 0 010-8zM5 20a7 7 0 0114 0M3 5h2M19 5h2M3 11h2M19 11h2", "Blur", () => apply({ bg: "blur" }));
  opt(I.bg, "Poză", () => file.click());
  if (navigator.mediaDevices.getDisplayMedia) control("screen", "Partajează ecranul", async (b) => {
    const stop = () => { call?.screen?.stop(); if (call) { call.screen = null; b.classList.remove("on"); push(); } };
    if (call.screen) return stop();
    const track = (await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { max: 24 } } })).getVideoTracks()[0];
    call.screen = track; track.onended = stop; b.classList.add("on"); push();
  });
  if (window.documentPictureInPicture) {
    // Chrome/Edge deschid singure fereastra mică atunci când părăsești tabul.
    try { navigator.mediaSession.setActionHandler("enterpictureinpicture", () => { if (!documentPictureInPicture.window && box.isConnected) float(box).catch(() => {}); }); } catch {}
  } else {
    control("mini", "Minimizează (Picture in Picture)", async () => { const pv = [...box.querySelectorAll("video")].find((x) => x.videoWidth && x.offsetParent); if (pv && document.pictureInPictureEnabled && !document.pictureInPictureElement) await pv.requestPictureInPicture().catch(() => {}); let f = document.querySelector(".cl-site"); if (!f) { f = el("iframe", "cl-site", document.body); f.src = "feed/"; f.title = "VicPort"; } box.classList.add("mini"); f.hidden = false; });
  }
  control("hand", "Ridică mâna", (b) => b.classList.toggle("on", call.hands.raise()));
  call.chatBtn = control("chat", "Chat", (b) => { b.classList.remove("new"); b.classList.toggle("on", box.classList.toggle("chat")); });
  control("apps", "Deschide VicPort", () => browse(new URL("../index.html", import.meta.url).href));
  const quit = async (action) => { await api(`/api/calls/${id}/${action}`, {}); end(); };
  const hang = control("end", "Închide apelul", async () => {
    if (!call.owner) return quit("leave").catch(() => end());
    if (box.querySelector(".cl-ask")) return;
    const ask = el("div", "cl-ask", box); ask.setAttribute("role", "dialog"); el("b", "", ask, "Închei apelul?");
    btn(ask, "Închide pentru toți", () => quit("end"), "cl-all"); btn(ask, "Ies doar eu", () => quit("leave"), ""); btn(ask, "Rămân în apel", () => ask.remove(), "");
  }, "cl-ic cl-end");
  const svg = hang.firstChild, r = svg.firstChild.getBBox(); svg.setAttribute("viewBox", `${r.x + r.width / 2 - 12} ${r.y + r.height / 2 - 12} 24 24`);
  head.onclick = () => { if (document.pictureInPictureElement) document.exitPictureInPicture(); box.classList.remove("mini"); const f = document.querySelector(".cl-site"); if (f) f.hidden = true; };
  const t0 = Date.now(); let tick = 0; call.timer = setInterval(() => { const s = (Date.now() - t0) / 1000 | 0; clock.textContent = [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].filter((x, i) => i || x).map((x) => String(x).padStart(2, "0")).join(":"); if (++tick % 4 === 0) adapt(); }, 1000);
  sync();
}
async function camera() {
  const why = { NotAllowedError: "Accesul la cameră este blocat. Apasă pe lacătul din bara de adrese și permite camera.", NotReadableError: "Camera este folosită de altă aplicație sau filă.", NotFoundError: "Nu am găsit nicio cameră pe acest dispozitiv." };
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Acest browser nu permite camera. Deschide VicPort în Chrome sau Safari, nu din altă aplicație.");
  const get = (video) => navigator.mediaDevices.getUserMedia({ video }).then((s) => s.getVideoTracks()[0]);
  try { return await get({ width: { ideal: 1280, max: 1920 }, height: { ideal: 720, max: 1080 }, frameRate: { max: 24 } }).catch((e) => { if (e.name === "OverconstrainedError") return get(true); throw e; }); }
  catch (e) { throw new Error(why[e.name] || "Camera nu a pornit: " + e.name); }
}
async function media() {
  const audio = { echoCancellation: true, noiseSuppression: true };
  try { stream = await navigator.mediaDevices.getUserMedia({ audio }); }
  catch (e) { throw new Error(e.name === "NotAllowedError" ? "Microfonul este blocat. Apasă pe lacătul din bara de adrese și permite microfonul." : e.name === "NotFoundError" ? "Nu am găsit niciun microfon pe acest dispozitiv." : "Microfonul nu a pornit: " + e.name); } }
const myPhoto = async () => { try { const { Api } = await import("./api.js?v=v67"), { avatarFor } = await import("./app-common.js?v=v67");
  const url = await avatarFor(myName(), (await Api.getUser(user.uid)).avatarKey); if (url.startsWith("https://")) return url; } catch {} return user.photoURL || ""; };
async function enter(c) { await media(); try { const d = await api(`/api/calls/${c.id}/join`, { name: myName(), photo: await myPhoto() }); await start(c.id, d.ice, c.name); } catch (e) { stream.getTracks().forEach((t) => t.stop()); throw e; } }
// Coloana cu etapele și testul de cameră, cu numărul real de cadre pe secundă.
function prepare(box, signed) {
  const side = el("aside", "cl-steps", box);
  el("pre", "", side, " .-------.\n |  o o  |\n |   -   |\n '--| |--'").setAttribute("aria-hidden", "true");
  const list = el("ol", "", side);
  ["Autentificare", "Pregătire și invitații", "În apel"].forEach((t, i) => { const li = el("li", "", list, t); if (i === (signed ? 1 : 0)) li.setAttribute("aria-current", "step"); });
  if (!signed || !navigator.mediaDevices?.getUserMedia) return;
  const view = el("video", "cl-test", box); view.muted = view.autoplay = view.playsInline = true; view.hidden = true;
  const info = el("small", "", box, "Verifică imaginea înainte de apel.");
  let cam = null;
  const stop = () => { cam?.getTracks().forEach((t) => t.stop()); cam = null; view.hidden = true; test.textContent = "Testează camera"; info.textContent = "Verifică imaginea înainte de apel."; };
  const test = btn(box, "Testează camera", async () => {
    if (cam) return stop();
    const got = await navigator.mediaDevices.getUserMedia({ video: true });
    if (!box.isConnected || cam) return got.getTracks().forEach((t) => t.stop());
    cam = got; view.srcObject = cam; view.hidden = false; test.textContent = "Oprește testul";
    let frames = 0, since = performance.now();
    const count = () => { if (!cam) return; frames++; const now = performance.now();
      if (now - since > 1000) { info.textContent = `Camera: ${Math.round(frames * 1000 / (now - since))} cadre pe secundă`; frames = 0; since = now; }
      view.requestVideoFrameCallback(count); };
    view.requestVideoFrameCallback?.(count);
  }, "btn btn-ghost");
  // Camera de test se închide când începe apelul sau părăsești pagina.
  const watch = setInterval(() => { if (!box.isConnected) { stop(); clearInterval(watch); } }, 500);
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && b !== test) stop(); }, true);
}
async function lobby() {
  document.querySelector(".cl-site")?.remove(); root.textContent = ""; const box = el("section", "cl-lobby", root); el("h1", "", box, "Apeluri VicPort");
  prepare(box, !!user);
  if (!user) return el("p", "", box, "Autentifică-te ca să poți suna.");
  const title = el("input", "", box); title.placeholder = "Numele apelului"; const mails = el("textarea", "", box); mails.placeholder = "E-mailurile invitaților (maximum 4)"; mails.rows = 3;
  const preset = JSON.parse(sessionStorage.getItem("vp-call") || "null"); sessionStorage.removeItem("vp-call");
  if (preset) { title.value = preset.title.slice(0, 60); mails.value = preset.emails.split("\n").filter((m) => m !== user.email?.toLowerCase()).slice(0, 4).join("\n"); }
  let recent = []; try { recent = JSON.parse(localStorage.getItem("vp-recent-" + user.uid)) || []; } catch {}
  if (recent.length) { el("small", "", box, "Adăugări recente"); const row = el("div", "cl-row", box); recent.forEach((m) => btn(row, "+ " + m, () => { if (!mails.value.includes(m)) mails.value = (mails.value.trim() + "\n" + m).trim(); }, "btn btn-ghost")); }
  btn(box, "Pornește apelul", async () => { localStorage.setItem("vp-recent-" + user.uid, JSON.stringify([...new Set([...mails.value.toLowerCase().split(/[\s,;]+/).filter((m) => m.includes("@")), ...recent])].slice(0, 6))); await media(); try { const f = new FormData(); f.append("title", title.value || "Apel"); f.append("name", myName()); f.append("photo", await myPhoto()); f.append("emails", mails.value); const d = await api("/api/calls", f); await start(d.id, d.ice, title.value || "Apel"); } catch (e) { stream.getTracks().forEach((t) => t.stop()); throw e; } }, "btn btn-dark");
  if ("Notification" in window && Notification.permission === "default") btn(box, "Permite notificările de apel", (b) => Notification.requestPermission().then(() => b.remove()));
  const { items } = await api("/api/calls");
  const want = new URLSearchParams(location.search).get("join"), hit = items.find((c) => c.id === want);
  if (want) history.replaceState(null, "", location.pathname);
  if (hit) return enter(hit);
  if (want) alert("Apelul s-a încheiat deja.");
  items.forEach((c) => { const row = el("div", "cl-row", box); el("span", "", row, `${c.name} · ${c.count}/5 participanți`); btn(row, "Intră", () => enter(c), "btn btn-dark"); if (c.ring) btn(row, "Refuză", async () => { await api(`/api/calls/${c.id}/decline`, {}); lobby(); }); });
}
let joining = false;
window.vpJoin = async (id) => { if (call || joining) return; joining = true;
  try { const c = (await api("/api/calls")).items.find((x) => x.id === id); if (!c) throw new Error("Apelul s-a încheiat deja."); await enter(c); }
  catch (e) { alert(e.message); } finally { joining = false; } };
addEventListener("visibilitychange", () => call?.fx && push());
addEventListener("beforeunload", (e) => call && e.preventDefault());
(async () => { const auth = await initFirebase(); await auth?.authStateReady(); user = auth?.currentUser; await lobby(); })().catch((e) => el("p", "", root, e.message));
