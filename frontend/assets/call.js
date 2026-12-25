import { initFirebase, getIdToken } from "./firebase.js?v=v45";
const root = document.getElementById("callPage");
const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent.appendChild(e); return e; };
const btn = (parent, text, fn, cls = "btn btn-ghost") => { const b = el("button", cls, parent, text); b.type = "button"; b.onclick = () => Promise.resolve(fn(b)).catch((e) => alert(e.message)); return b; };
const api = async (path, body) => { const form = body instanceof FormData;
  const r = await fetch(window.VICPORT_API_BASE + path, { method: body ? "POST" : "GET", body: body && (form ? body : JSON.stringify(body)), headers: { Authorization: "Bearer " + (await getIdToken()), ...(body && !form ? { "Content-Type": "application/json" } : {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(typeof j.detail === "string" ? j.detail : "Eroare " + r.status), { status: r.status }); return j; };
const LEVELS = [[1080, 24, 2500000], [720, 24, 1500000], [540, 20, 800000], [360, 15, 350000]];
let call = null, stream, user, outbox = [], text = "", seen = 0;
const peers = new Map();
const myName = () => user.displayName || user.email.split("@")[0];
function tile(uid, name) {
  const t = el("figure", "cl-tile", call.grid); const c = el("div", "cl-circle", t); const v = el("video", "", c); v.autoplay = v.playsInline = true;
  el("span", "", c, name.slice(0, 2).toUpperCase()); el("figcaption", "", t); return t;
}
const label = (t, m, extra = "") => { t.querySelector("figcaption").textContent = `${m.name} ${m.mic ? "🎙" : "🔇"}${m.cam ? "" : " · cameră oprită"}${extra}`; t.classList.toggle("off", !m.cam); };
function peer(m, offerer) {
  const pc = new RTCPeerConnection({ iceServers: call.ice }), t = tile(m.uid, m.name), media = new MediaStream();
  const p = { pc, t, level: 1, bad: 0, good: 0, queue: [] }; peers.set(m.uid, p);
  const send = (data) => outbox.push({ to: m.uid, data });
  pc.onicecandidate = (e) => e.candidate && send({ ice: e.candidate });
  pc.ontrack = (e) => { media.addTrack(e.track); t.querySelector("video").srcObject = media; };
  if (offerer) { stream.getTracks().forEach((x) => pc.addTrack(x, stream)); if (!stream.getVideoTracks().length) pc.addTransceiver("video");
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
    if (!p.pc.getSenders().some((s) => s.track)) stream.getTracks().forEach((x) => p.pc.addTrack(x, stream));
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
async function sync() {
  if (!call) return; const current = call, signals = outbox.splice(0), message = text; text = "";
  try {
    const d = await api(`/api/calls/${current.id}/sync`, { mic: current.mic, cam: current.cam, signals, text: message });
    if (call !== current) return;
    for (const [uid, p] of peers) { const m = d.members.find((x) => x.uid === uid); if (!m || m.seq !== (p.seq ??= m.seq)) { p.pc.close(); p.t.remove(); peers.delete(uid); } }
    const me = d.members.find((x) => x.uid === d.me);
    for (const m of d.members) if (m.uid !== d.me && !peers.has(m.uid) && me.seq > m.seq) peer(m, true).seq = m.seq;
    for (const s of d.signals) await signal(s.from, s.data, d.members);
    for (const m of d.members) { const p = peers.get(m.uid); if (p) label(p.t, m, ["connected", "completed"].includes(p.pc.iceConnectionState) ? "" : " · se conectează…"); }
    label(current.self, me, " (tu)"); current.grid.dataset.n = d.members.length;
    if (d.chat.length !== seen || d.chat.at(-1)?.at !== current.last) { const log = current.log, low = log.scrollHeight - log.scrollTop - log.clientHeight < 60; log.textContent = "";
      d.chat.forEach((c) => { const row = el("p", "", log); el("b", "", row, c.name + " "); el("small", "", row, new Date(c.at * 1000).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })); el("span", "", row, c.text); });
      if (low) log.scrollTop = log.scrollHeight; if (d.chat.length > seen && current.chat.hidden) current.chatBtn.textContent = "Chat •"; seen = d.chat.length; current.last = d.chat.at(-1)?.at; }
    current.status.textContent = "Conectat";
  } catch (e) { outbox.unshift(...signals); text = message; if (e.status === 404 || e.status === 410) return end(e.message); current.status.textContent = "Se reconectează…"; }
  if (call === current) setTimeout(sync, 1000);
}
function end(reason) {
  if (!call) return; clearInterval(call.timer); peers.forEach((p) => p.pc.close()); peers.clear(); stream.getTracks().forEach((t) => t.stop()); call = null; outbox = []; seen = 0;
  lobby(); if (reason) alert(reason);
}
async function start(id, ice, title) {
  root.textContent = "";
  const box = el("section", "cl", root), head = el("header", "cl-head", box); const logo = el("img", "", head); logo.src = "assets/logo-144.png"; logo.alt = "VicPort";
  el("b", "", head, title); const clock = el("time", "", head, "00:00"), status = el("span", "", head, "Se conectează…");
  const body = el("div", "cl-body", box), grid = el("div", "cl-grid", body), chat = el("aside", "cl-chat", body), log = el("div", "cl-log", chat), line = el("input", "", chat), bar = el("footer", "cl-bar", box);
  line.placeholder = "Scrie și apasă Enter"; line.maxLength = 1000; line.onkeydown = (e) => { if (e.key === "Enter" && line.value.trim()) { text = line.value; line.value = ""; } };
  call = { id, ice, grid, chat, log, status, mic: true, cam: stream.getVideoTracks().length > 0 };
  call.self = tile("me", myName()); const v = call.self.querySelector("video"); v.muted = true; v.srcObject = stream;
  const toggle = (key, kind, on, off) => btn(bar, call[key] ? on : off, (b) => { const tracks = stream.getTracks().filter((t) => t.kind === kind); if (!tracks.length) return; call[key] = !call[key]; tracks.forEach((t) => (t.enabled = call[key])); b.textContent = call[key] ? on : off; });
  toggle("mic", "audio", "Microfon pornit", "Microfon oprit"); toggle("cam", "video", "Cameră pornită", "Cameră oprită");
  call.chatBtn = btn(bar, "Chat", (b) => { chat.hidden = !chat.hidden; b.textContent = "Chat"; });
  btn(bar, "Minimizează", () => { let f = document.querySelector(".cl-site"); if (!f) { f = el("iframe", "cl-site", document.body); f.src = "feed/"; f.title = "VicPort"; } box.classList.add("mini"); f.hidden = false; });
  btn(bar, "Închide apelul", async () => { await api(`/api/calls/${id}/leave`, {}).catch(() => {}); end(); }, "btn cl-end");
  head.onclick = () => { box.classList.remove("mini"); const f = document.querySelector(".cl-site"); if (f) f.hidden = true; };
  const t0 = Date.now(); let tick = 0; call.timer = setInterval(() => { const s = (Date.now() - t0) / 1000 | 0; clock.textContent = [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].filter((x, i) => i || x).map((x) => String(x).padStart(2, "0")).join(":"); if (++tick % 4 === 0) adapt(); }, 1000);
  sync();
}
async function media() {
  const audio = { echoCancellation: true, noiseSuppression: true };
  stream = await navigator.mediaDevices.getUserMedia({ audio, video: { width: { ideal: 1920, max: 1920 }, height: { ideal: 1080, max: 1080 }, frameRate: { max: 24 } } }).catch(() => navigator.mediaDevices.getUserMedia({ audio }));
}
async function enter(c) { await media(); try { const d = await api(`/api/calls/${c.id}/join`, { name: myName() }); await start(c.id, d.ice, c.name); } catch (e) { stream.getTracks().forEach((t) => t.stop()); throw e; } }
async function lobby() {
  document.querySelector(".cl-site")?.remove(); root.textContent = ""; const box = el("section", "cl-lobby", root); el("h1", "", box, "Apeluri VicPort");
  if (!user) return el("p", "", box, "Autentifică-te ca să poți suna.");
  const title = el("input", "", box); title.placeholder = "Numele apelului"; const mails = el("textarea", "", box); mails.placeholder = "E-mailurile invitaților (maximum 4)"; mails.rows = 3;
  btn(box, "Pornește apelul", async () => { await media(); try { const f = new FormData(); f.append("title", title.value || "Apel"); f.append("name", myName()); f.append("emails", mails.value); const d = await api("/api/calls", f); await start(d.id, d.ice, title.value || "Apel"); } catch (e) { stream.getTracks().forEach((t) => t.stop()); throw e; } }, "btn btn-dark");
  if ("Notification" in window && Notification.permission === "default") btn(box, "Permite notificările de apel", (b) => Notification.requestPermission().then(() => b.remove()));
  const { items } = await api("/api/calls");
  items.forEach((c) => { const row = el("div", "cl-row", box); el("span", "", row, `${c.name} · ${c.count}/5 participanți`); btn(row, "Intră", () => enter(c), "btn btn-dark"); if (c.ring) btn(row, "Refuză", async () => { await api(`/api/calls/${c.id}/decline`, {}); lobby(); }); });
}
addEventListener("beforeunload", (e) => call && e.preventDefault());
(async () => { const auth = await initFirebase(); await auth?.authStateReady(); user = auth?.currentUser; await lobby(); })().catch((e) => el("p", "", root, e.message));
