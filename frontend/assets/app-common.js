// ======================================================================
// VicPort — Module comun
// (media cu URL-uri semnate + cache, rol admin, auto-refresh silențios,
//  viewer pentru TOATE tipurile de fișiere, miniaturi (imagine/GIF/video/PDF/audio),
//  editor de poză de profil și copertă, player video/audio, distribuire cu QR)
// ======================================================================
import { onAuthChange, logout } from "./firebase.js?v=102";
import { Api, toast, avatarUrl, escapeHtml, profileHref, fileExt, hooks } from "./api.js?v=102";
import "./navsearch.js?v=v32";
import "./theme-adapt.js?v=102";
import { icon } from "./icons.js?v=20261223d";
import { qrToCanvas } from "./qr.js?v=20261223d";
import { initFx, initNavIndicator, initParticles, likeBurst, fxReset } from "./fx.js?v=v33";
export { fxReset, initParticles };

const BASE = window.VICPORT_API_BASE;

// ---------- Media: rezolvare URL semnat, cu cache (10 min) ----------
// Serverul trimite acum linkurile semnate direct în răspunsul postărilor (coverUrl, attachmentsMeta[].url,
// authorAvatarUrl). primeMedia() le pune în cache, așa că imaginile apar fără cereri suplimentare.
const _mediaCache = new Map();
const MEDIA_TTL = 10 * 60 * 1000;

export function primeMedia(...lists) {
  const seed = (key, url) => { if (key && url) _mediaCache.set(key, { url, t: Date.now() }); };
  for (const list of lists) {
    for (const p of (Array.isArray(list) ? list : [list])) {
      if (!p) continue;
      seed(p.coverKey, p.coverUrl);
      seed(p.authorAvatarKey, p.authorAvatarUrl);
      (p.attachmentsMeta || []).forEach((a) => seed(a.key, a.url));
    }
  }
}

export function forgetMedia(key) { _mediaCache.delete(key); }

// opts.download: link cu „attachment" (numele original al fișierului);
// opts.priv: fișier privat (Manager Fișiere) — sare peste endpointul public.
export async function resolveMedia(key, opts = {}) {
  if (!key) return "";
  const { download = false, priv = false } = opts;
  if (!download) {
    const hit = _mediaCache.get(key);
    if (hit && Date.now() - hit.t < MEDIA_TTL) return hit.url;
  }
  const dl = download ? "&download=true" : "";
  let url = "";
  if (!priv) {
    try {
      const r = await fetch(`${BASE}/api/storage/public-url?key=${encodeURIComponent(key)}${dl}`);
      if (r.ok) url = (await r.json()).url || "";
    } catch {}
  }
  if (!url) {
    try { url = (await Api.signedUrl(key, download)).url || ""; } catch {}
  }
  if (url && !download) _mediaCache.set(key, { url, t: Date.now() });
  return url;
}

export function applyMedia(root = document) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll("img[data-media-key]:not([data-media-done])").forEach((img) => {
    img.dataset.mediaDone = "1";
    const key = img.dataset.mediaKey;
    const priv = img.dataset.mediaPriv === "1";
    img.addEventListener("error", () => {
      // linkul semnat a expirat sau a eșuat: o singură reîncercare cu link nou
      if (img.dataset.retried) return;
      img.dataset.retried = "1";
      forgetMedia(key);
      resolveMedia(key, { priv }).then((u) => { if (u) img.src = u; });
    });
    resolveMedia(key, { priv }).then((u) => {
      if (u) { img.src = u; img.classList.add("media-loaded"); }
    });
  });
}

export async function avatarFor(name, avatarKey) {
  if (avatarKey) {
    const u = await resolveMedia(avatarKey);
    if (u) return u;
  }
  return avatarUrl(name);
}

// ---------- Auth + rol admin (Studio/Publică doar pentru admin) ----------
// Elementele cu clasa .admin-only sunt vizibile doar când <body> are clasa .is-admin
// (vezi style.css). Clasa se pune și se scoate la fiecare schimbare de autentificare,
// deci după logout butoanele de admin dispar din nou.
// Indicatoarele „se trimite cererea / se așteaptă răspunsul serverului”, afișate cât se verifică sesiunea.
export function serverWait(text = "Se trimite cererea către server…") {
  let box = document.getElementById("vp-server-wait"), bar = document.getElementById("vp-server-bar");
  if (!box) {
    box = document.createElement("div");
    box.id = "vp-server-wait"; box.className = "vp-wait"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite");
    box.innerHTML = '<span class="vp-wait-ring" aria-hidden="true"></span><span class="vp-wait-txt"></span><span class="vp-wait-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    bar = document.createElement("div"); bar.id = "vp-server-bar"; bar.className = "vp-srvbar"; bar.setAttribute("aria-hidden", "true"); bar.innerHTML = "<i></i>";
    const host = document.body || document.documentElement; host.append(bar, box);
  }
  const txt = box.querySelector(".vp-wait-txt");
  if (text === false) { box.classList.add("done"); bar?.classList.add("done"); setTimeout(() => { box.remove(); bar?.remove(); }, 320); return box; }
  txt.textContent = text; setTimeout(() => { box.classList.add("on"); bar?.classList.add("on"); }, 20);
  return box;
}
export function watchAuth(callback) {
  const wait = serverWait("Se trimite cererea către server…");
  const slow = setTimeout(() => { if (wait.isConnected) wait.querySelector(".vp-wait-txt").textContent = "Se așteaptă răspunsul serverului…"; }, 900);
  onAuthChange(async (user) => {
    let profile = null;
    if (user) {
      if (wait.isConnected) wait.querySelector(".vp-wait-txt").textContent = "Se așteaptă răspunsul serverului…";
      try { profile = await Api.authSync(); }
      catch { try { profile = await Api.getUser(user.uid); } catch {} }
    }
    const isAdmin = !!(user && profile && (profile.role === "admin" || profile.role === "owner"));
    document.body.classList.toggle("is-admin", isAdmin);
    try { await callback(user, profile, isAdmin); }
    finally { clearTimeout(slow); serverWait(false); }
  });
}

// <img> cu avatar: inițial avatarul generat, apoi poza reală (applyMedia o înlocuiește).
export function avatarImg(name, avatarKey, sizeClass = "avatar-sm", extra = "", directUrl = "") {
  const key = avatarKey ? ` data-media-key="${escapeHtml(avatarKey)}"` : "";
  const src = directUrl || avatarUrl(name);
  return `<img class="avatar ${sizeClass}" src="${escapeHtml(src)}"${key} alt="" ${extra} />`;
}

// Autor cu poză + nume, apăsabil: duce la profilul public (Administrator sau oricine altcineva).
export function authorChip({ uid, name, avatarKey, avatarUrl: direct, sub = "", size = "avatar-md" }) {
  const attrs = uid ? ` data-profile="${escapeHtml(uid)}" role="link" tabindex="0" title="Vezi profilul lui ${escapeHtml(name || "")}"` : "";
  return `<span class="author-chip"${attrs}>${avatarImg(name, avatarKey, size, "", direct)}<span class="ac-text"><b>${escapeHtml(name || "Anonim")}</b>${sub ? `<span>${sub}</span>` : ""}</span></span>`;
}

export function renderAuthArea(el, user, profile, opts = {}) {
  if (!el) return;
  if (!user) {
    el.innerHTML = `<button class="btn btn-ghost btn-sm nav-login" data-testid="login-trigger">${icon("user", 15)}Autentificare</button>`;
    el.insertAdjacentHTML("afterbegin", `<a class="icon-btn" href="settings.html" title="Setări" aria-label="Setări"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M19.3 10.0L22.3 10.4L22.3 13.6L19.3 14.0L18.6 15.8L20.4 18.1L18.1 20.4L15.8 18.6L14.0 19.3L13.6 22.3L10.4 22.3L10.0 19.3L8.2 18.6L5.9 20.4L3.6 18.1L5.4 15.8L4.7 14.0L1.7 13.6L1.7 10.4L4.7 10.0L5.4 8.2L3.6 5.9L5.9 3.6L8.2 5.4L10.0 4.7L10.4 1.7L13.6 1.7L14.0 4.7L15.8 5.4L18.1 3.6L20.4 5.9L18.6 8.2ZM12 8.4a3.6 3.6 0 100 7.2 3.6 3.6 0 000-7.2z"/></svg></a>`);
    el.querySelector("button").onclick = () => (opts.onLogin ? opts.onLogin() : (window.location.href = "index.html?login=1"));
    return;
  }
  const name = user.displayName || user.email || "Utilizator";
  const onProfile = /profile(\.html|\/)$/.test(location.pathname);
  const admin = profile && (profile.role === "admin" || profile.role === "owner");
  if (profile) localStorage.setItem("vp-admin", admin ? "1" : "");
  const wasOpen = el.querySelector("details")?.open;
  el.innerHTML = `
    <a class="icon-btn" href="settings.html" title="Setări" aria-label="Setări"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M19.3 10.0L22.3 10.4L22.3 13.6L19.3 14.0L18.6 15.8L20.4 18.1L18.1 20.4L15.8 18.6L14.0 19.3L13.6 22.3L10.4 22.3L10.0 19.3L8.2 18.6L5.9 20.4L3.6 18.1L5.4 15.8L4.7 14.0L1.7 13.6L1.7 10.4L4.7 10.0L5.4 8.2L3.6 5.9L5.9 3.6L8.2 5.4L10.0 4.7L10.4 1.7L13.6 1.7L14.0 4.7L15.8 5.4L18.1 3.6L20.4 5.9L18.6 8.2ZM12 8.4a3.6 3.6 0 100 7.2 3.6 3.6 0 000-7.2z"/></svg></a>
    <details class="acc"${wasOpen ? " open" : ""}>
      <summary class="nav-avatar${onProfile ? " is-current" : ""}" aria-label="Contul meu" data-testid="nav-user-avatar"><img class="avatar" width="32" height="32" src="${avatarUrl(name)}" alt="" /></summary>
      <div class="acc-menu">
        <a href="apel.html">Apeluri</a>
        ${admin ? '<a class="acc-admin" href="admin.html" data-testid="nav-link-admin">Studio Admin</a>' : ""}
        <button type="button" class="nav-logout" data-testid="logout-button">Ieși din cont</button>
      </div>
    </details>`;
  const img = el.querySelector("img.avatar");
  avatarFor(name, profile && profile.avatarKey).then((u) => { if (u && img) img.src = u; });
  el.querySelector(".nav-logout").onclick = async () => {
    try {
      await logout();
      toast("Te-ai deconectat.");
      if (opts.onLogout) opts.onLogout(); else setTimeout(() => location.reload(), 400);
    } catch (e) { toast(e.message, "err"); }
  };
}

// ---------- Auto-refresh la 2 secunde (UI <-> server) ----------
export function startAutoRefresh(tick, ms = 2000) {
  let busy = false;
  const modalOpen = () => !!document.querySelector(".modal-backdrop");
  const typingNow = () => {
    const a = document.activeElement;
    return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA");
  };
  async function run() {
    if (busy || document.hidden || modalOpen() || typingNow()) return;
    busy = true;
    try { await tick(); } catch {}
    finally { busy = false; }
  }
  setInterval(run, ms);
}

export function dataChanged(slot, data) {
  const sig = JSON.stringify(data, (k, v) => (k === "url" || k === "coverUrl" || k === "authorAvatarUrl" ? undefined : v));
  window.__vicportSig = window.__vicportSig || {};
  if (window.__vicportSig[slot] === sig) return false;
  window.__vicportSig[slot] = sig;
  return true;
}


// linkurile semnate primite odată cu postările/comentariile intră direct în cache
hooks.onData = (d) => { if (d) primeMedia(d, d.items); };

// ---------- Player video/audio: cerc blurat cu simbol centrat, fade in/out, spectrum analyzer ----------
function fmtTime(s) {
  if (!isFinite(s) || s < 0) s = 0;
  return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
}
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

export function mountVideoPlayer({ src, kind = "video", title = "" }) {
  const isAudio = kind === "audio";
  const wrap = document.createElement("div");
  wrap.className = "vplayer" + (isAudio ? " vplayer-audio" : "");
  wrap.tabIndex = 0;
  wrap.setAttribute("data-testid", isAudio ? "audio-player" : "video-player");
  const tag = isAudio ? "audio" : "video";
  wrap.innerHTML = `
    ${isAudio ? `<div class="vplayer-art"><span class="vp-title">${icon("music", 15)}<span>${escapeHtml(title || "Player audio")}</span></span><canvas class="vp-spectrum" data-testid="audio-spectrum"></canvas></div>` : ""}
    <${tag} preload="metadata" playsinline></${tag}>
    <button class="vp-bigplay is-paused" data-testid="player-big-play" aria-label="Redă"><span class="vp-ring"></span></button>
    ${isAudio ? "" : `<span class="vp-flash" aria-hidden="true"></span>`}
    <div class="vp-controls">
      <button class="vp-btn vp-toggle" data-testid="player-play-button" aria-label="Redă / Pauză"></button>
      <span class="vp-time vp-cur">0:00</span>
      <div class="vp-bar" data-testid="player-progress"><div class="vp-track"><div class="vp-buf"></div><div class="vp-fill"></div><div class="vp-knob"></div></div></div>
      <span class="vp-dur">0:00</span>
      <button class="vp-btn vp-mute" data-testid="player-mute-button" aria-label="Sunet">${icon("volume", 18)}</button>
      <input type="range" class="vp-vol" min="0" max="1" step="0.05" value="1" data-testid="player-volume" aria-label="Volum" />
      ${isAudio ? "" : `<button class="vp-btn vp-fs" data-testid="player-fullscreen-button" aria-label="Ecran complet">${icon("maximize", 18)}</button>`}
    </div>`;

  const media = wrap.querySelector(tag);
  const big = wrap.querySelector(".vp-bigplay");
  const tog = wrap.querySelector(".vp-toggle");
  const cur = wrap.querySelector(".vp-cur");
  const dur = wrap.querySelector(".vp-dur");
  const fill = wrap.querySelector(".vp-fill");
  const buf = wrap.querySelector(".vp-buf");
  const knob = wrap.querySelector(".vp-knob");
  const bar = wrap.querySelector(".vp-bar");
  const muteBtn = wrap.querySelector(".vp-mute");
  const vol = wrap.querySelector(".vp-vol");
  const fsBtn = wrap.querySelector(".vp-fs");
  const flash = wrap.querySelector(".vp-flash");
  const canvas = wrap.querySelector(".vp-spectrum");

  // audio: încercăm cu CORS ca să putem analiza sunetul real; dacă serverul nu permite, redăm normal
  // (fără analiză reală) iar spectrul se animă după ritm simulat.
  let corsOk = isAudio;
  if (isAudio) media.crossOrigin = "anonymous";
  media.addEventListener("error", () => {
    if (isAudio && media.crossOrigin && !media.dataset.retry) {
      media.dataset.retry = "1"; corsOk = false;
      media.removeAttribute("crossorigin");
      media.src = src; media.load();
    }
  });
  media.src = src;

  // ----- stare + fade -----
  let userVol = 1, fadeGain = 0, fadeRaf = 0, wantPlaying = false;
  const applyVol = () => { try { media.volume = Math.max(0, Math.min(1, userVol * fadeGain)); } catch {} };
  function fadeTo(target, ms, done) {
    cancelAnimationFrame(fadeRaf);
    const from = fadeGain, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      fadeGain = from + (target - from) * easeInOut(k);
      applyVol();
      if (k < 1) fadeRaf = requestAnimationFrame(step); else if (done) done();
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function setUi(playing) {
    big.classList.toggle("is-paused", !playing);
    big.innerHTML = `<span class="vp-ring"></span>${icon(playing ? "pause" : "play", 30)}`;
    big.setAttribute("aria-label", playing ? "Pauză" : "Redă");
    tog.innerHTML = icon(playing ? "pause" : "play", 18);
    wrap.classList.toggle("is-playing", playing);
  }
  function doFlash(playing) {
    if (!flash) return;
    flash.innerHTML = icon(playing ? "play" : "pause", 32);
    flash.classList.toggle("is-play", playing);
    flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
  }

  function play() {
    wantPlaying = true;
    setUi(true);
    setupAnalyser();
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    if (media.paused) { fadeGain = Math.min(fadeGain, 0.02); applyVol(); }
    const p = media.play();
    const go = () => { if (wantPlaying) fadeTo(1, isAudio ? 700 : 450); };
    if (p && p.then) p.then(go).catch(() => { wantPlaying = false; setUi(false); }); else go();
    startSpectrum();
  }
  function pause() {
    wantPlaying = false;
    setUi(false);
    fadeTo(0, isAudio ? 650 : 380, () => { if (!wantPlaying) media.pause(); });
  }
  const toggle = () => { const playing = wantPlaying; (playing ? pause : play)(); if (!isAudio) doFlash(!playing); };
  big.onclick = toggle; tog.onclick = toggle;
  if (!isAudio) media.addEventListener("click", toggle);
  wrap.addEventListener("keydown", (e) => {
    if (e.target.closest("input")) return;
    if (e.key === " " || e.key === "k") { e.preventDefault(); toggle(); }
    else if (e.key === "ArrowRight") media.currentTime = Math.min(media.duration || 0, media.currentTime + 5);
    else if (e.key === "ArrowLeft") media.currentTime = Math.max(0, media.currentTime - 5);
  });
  media.addEventListener("pause", () => { if (!wantPlaying) return; if (media.ended) return; wantPlaying = false; setUi(false); });
  media.addEventListener("ended", () => { wantPlaying = false; fadeGain = 0; media.currentTime = 0; setUi(false); sync(); });

  // ----- progres -----
  function sync() {
    const d = media.duration || 0, t = media.currentTime || 0;
    cur.textContent = fmtTime(t); dur.textContent = fmtTime(d);
    const p = d ? (t / d) * 100 : 0;
    fill.style.width = p + "%"; knob.style.left = p + "%";
    try { if (media.buffered.length && d) buf.style.width = ((media.buffered.end(media.buffered.length - 1) / d) * 100) + "%"; } catch {}
  }
  media.addEventListener("timeupdate", sync);
  media.addEventListener("loadedmetadata", sync);
  media.addEventListener("progress", sync);
  const seek = (e) => {
    const r = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (media.duration) media.currentTime = ratio * media.duration;
  };
  bar.addEventListener("pointerdown", (e) => {
    bar.setPointerCapture(e.pointerId); seek(e);
    const mv = (ev) => seek(ev);
    bar.addEventListener("pointermove", mv);
    bar.addEventListener("pointerup", () => bar.removeEventListener("pointermove", mv), { once: true });
  });
  muteBtn.onclick = () => { media.muted = !media.muted; muteBtn.innerHTML = icon(media.muted ? "volume-x" : "volume", 18); };
  vol.oninput = () => { userVol = parseFloat(vol.value); media.muted = userVol === 0; muteBtn.innerHTML = icon(media.muted ? "volume-x" : "volume", 18); applyVol(); };
  if (fsBtn) fsBtn.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (wrap.requestFullscreen) wrap.requestFullscreen(); };

  // ----- spectrum analyzer (doar audio): urcă repede pe ritm, coboară lin la pauză/oprire -----
  let audioCtx = null, analyser = null, freq = null, realOk = false, raf = 0;
  const BARS = 56;
  const levels = new Float32Array(BARS), peaks = new Float32Array(BARS), target = new Float32Array(BARS);
  function setupAnalyser() {
    if (!isAudio || analyser || !corsOk || !media.crossOrigin) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      const node = audioCtx.createMediaElementSource(media);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.74;
      node.connect(analyser); analyser.connect(audioCtx.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
      realOk = true;
    } catch { realOk = false; analyser = null; }
  }
  function startSpectrum() { if (isAudio && canvas && !raf) raf = requestAnimationFrame(drawSpectrum); }
  function drawSpectrum(now) {
    raf = 0;
    if (!canvas.isConnected && !wrap.isConnected) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) { raf = requestAnimationFrame(drawSpectrum); return; }
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const active = wantPlaying && !media.paused;      // și în timpul fade in; la pauză ținta devine 0 => cădere lină
    const env = Math.max(0, Math.min(1, fadeGain));
    if (active || (!media.paused && fadeGain > 0.01)) {
      if (realOk && analyser) {
        analyser.getByteFrequencyData(freq);
        const maxBin = Math.floor(freq.length * 0.72);
        for (let i = 0; i < BARS; i++) {
          const lo = Math.floor(Math.pow(i / BARS, 1.9) * maxBin) + 1;
          const hi = Math.max(lo + 1, Math.floor(Math.pow((i + 1) / BARS, 1.9) * maxBin) + 1);
          let m = 0; for (let b = lo; b < hi; b++) if (freq[b] > m) m = freq[b];
          const tilt = 0.8 + (i / BARS) * 0.55;              // frecvențele înalte sunt mai slabe: le ridicăm puțin
          target[i] = Math.min(1, Math.pow(m / 255, 1.25) * tilt);
        }
      } else {
        const t = now / 1000;                                // ritm simulat, când serverul nu permite analiza reală
        const beat = 0.55 + 0.45 * Math.pow(Math.abs(Math.sin(t * 2.1)), 3);
        for (let i = 0; i < BARS; i++) {
          const v = 0.34 + 0.26 * Math.sin(t * 3.1 + i * 0.55) + 0.2 * Math.sin(t * 5.7 + i * 1.31) + 0.12 * Math.sin(t * 9.3 + i * 2.17);
          target[i] = Math.max(0.04, v * beat * (1 - (i / BARS) * 0.45));
        }
      }
      for (let i = 0; i < BARS; i++) target[i] *= env;
    } else {
      target.fill(0);
    }
    let any = false;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const gap = Math.max(2, w / BARS * 0.28), bw = (w - gap * (BARS - 1)) / BARS;
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, "rgba(232,91,63,0.95)"); grad.addColorStop(0.6, "rgba(243,200,75,0.95)"); grad.addColorStop(1, "rgba(255,255,255,0.95)");
    for (let i = 0; i < BARS; i++) {
      const lv = levels[i];
      levels[i] = lv + (target[i] - lv) * (target[i] > lv ? 0.42 : 0.085);   // atac rapid, eliberare lentă și lină
      peaks[i] = Math.max(levels[i], peaks[i] - 0.006);                       // vârful cade ușor
      if (levels[i] > 0.004 || peaks[i] > 0.01) any = true;
      const bh = Math.max(3, levels[i] * h * 0.94);
      const x = i * (bw + gap), r = Math.min(bw / 2, 4);
      ctx.fillStyle = grad;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, h - bh, bw, bh, r); else ctx.rect(x, h - bh, bw, bh);
      ctx.fill();
      if (peaks[i] > 0.02) { ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(x, h - peaks[i] * h * 0.94 - 5, bw, 2); }
    }
    if (any || active) raf = requestAnimationFrame(drawSpectrum);
    else ctx.clearRect(0, 0, w, h);
  }

  // ----- ascundere comenzi când nu se mișcă mouse-ul -----
  let idleTimer = null;
  const wake = () => {
    wrap.classList.remove("vp-idle");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (wantPlaying && !isAudio) wrap.classList.add("vp-idle"); }, 2400);
  };
  wrap.addEventListener("pointermove", wake);
  wrap.addEventListener("pointerleave", () => { if (wantPlaying && !isAudio) wrap.classList.add("vp-idle"); });

  setUi(false); sync();
  return wrap;
}

// ---------- Tipuri de fișiere + nume ORIGINALE ----------
const EXT = {
  image: ["jpg", "jpeg", "png", "webp", "avif", "bmp"],
  gif: ["gif"],
  video: ["mp4", "webm", "mov", "m4v"],
  audio: ["mp3", "wav", "ogg", "m4a", "aac", "flac", "opus"],
  pdf: ["pdf"],
  office: ["doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "ods", "odp", "rtf"],
  text: ["txt", "md", "csv", "json", "log"],
  archive: ["zip", "rar", "7z", "tar", "gz"],
};
export function viewKind(name = "") {
  const e = fileExt(name);
  for (const [k, list] of Object.entries(EXT)) if (list.includes(e)) return k;
  return "other";
}
export const previewKindOf = (name = "") => { const k = viewKind(name); return k === "gif" ? "image" : ["image", "video", "audio", "pdf"].includes(k) ? k : "download"; };
const baseName = (k) => String(k || "").split("/").pop();
// numele afișat = numele original, trimis de server (attachmentNames); în lipsă, ultima parte din cheie
export function displayName(key, names = {}) { return (names && names[key]) || baseName(key); }

const KIND_LABEL = { image: "Imagine", gif: "GIF", video: "Video", audio: "Audio", pdf: "PDF", office: "Document", text: "Text", archive: "Arhivă", other: "Fișier" };
const KIND_ICON = { image: "image", gif: "image", video: "film", audio: "music", pdf: "file", office: "file", text: "file", archive: "archive", other: "file" };
export const kindLabel = (k) => KIND_LABEL[k] || "Fișier";

// „3 imagini · 1 video · 2 fișiere"
export function attachmentSummary(keys = [], names = {}) {
  const c = {};
  keys.forEach((k) => { const v = viewKind(displayName(k, names)); const g = v === "gif" ? "image" : ["office", "text", "archive", "other"].includes(v) ? "file" : v; c[g] = (c[g] || 0) + 1; });
  const lab = { image: ["imagine", "imagini"], video: ["video", "video"], audio: ["audio", "audio"], pdf: ["PDF", "PDF-uri"], file: ["fișier", "fișiere"] };
  const parts = Object.entries(c).map(([g, n]) => `${n} ${lab[g][n === 1 ? 0 : 1]}`);
  return parts.join(" · ") || "fără atașamente";
}

// Descărcare cu numele ORIGINAL (serverul trimite Content-Disposition: attachment; filename*=UTF-8''…)
export async function downloadFile(key, name, opts = {}) {
  try {
    const url = await resolveMedia(key, { download: true, priv: !!opts.priv });
    if (!url) return toast("Nu am putut genera linkul de descărcare.", "err");
    const a = document.createElement("a");
    a.href = url; a.download = name || baseName(key); a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
  } catch (e) { toast(e.message || "Descărcarea a eșuat.", "err"); }
}

// ---------- Miniatură PDF (prima pagină, pdf.js încărcat la nevoie) ----------
let _pdfjsP = null;
async function loadPdfJs() {
  if (window.pdfjsLib) return window.pdfjsLib;
  if (!_pdfjsP) {
    _pdfjsP = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      s.onload = () => res(window.pdfjsLib);
      s.onerror = () => rej(new Error("pdf.js"));
      document.head.appendChild(s);
    });
  }
  const lib = await _pdfjsP;
  if (!String(lib.GlobalWorkerOptions.workerSrc || "").startsWith("blob:")) {
    const w = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([`importScripts("${w}");`], { type: "text/javascript" }));
  }
  return lib;
}
let _pdfQueue = Promise.resolve();
function renderPdfThumb(key, canvas) {
  _pdfQueue = _pdfQueue.then(async () => {
    try {
      const lib = await loadPdfJs();
      const blob = await Api.blob(key);
      const doc = await lib.getDocument({ data: await blob.arrayBuffer() }).promise;
      const page = await doc.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: 420 / base.width });
      canvas.width = vp.width; canvas.height = vp.height;
      await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
      canvas.classList.add("ready");
      const pg = canvas.closest(".att-tile") && canvas.closest(".att-tile").querySelector(".att-text span");
      if (pg) pg.textContent = `PDF · ${doc.numPages} ${doc.numPages === 1 ? "pagină" : "pagini"}`;
      doc.destroy();
    } catch { /* rămâne pictograma PDF */ }
  });
}
const fmtDur = (s) => (isFinite(s) && s > 0 ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "");

// ---------- Grilă de atașamente: miniatură pentru imagine/GIF/video/audio/PDF/orice + buton de descărcare ----------
export function renderAttachmentGrid(el, keys = [], names = {}, opts = {}) {
  if (!el) return;
  const priv = !!opts.priv;
  const items = keys.map((k) => ({ key: k, name: displayName(k, names) }));
  el.innerHTML = `<div class="att-grid" data-testid="attachment-grid">${items.map((it, i) => {
    const k = viewKind(it.name), ext = (fileExt(it.name) || "fișier").toUpperCase(), kk = escapeHtml(it.key);
    let media = "";
    if (k === "image" || k === "gif") media = `<img data-media-key="${kk}"${priv ? ' data-media-priv="1"' : ""} alt="${escapeHtml(it.name)}" loading="lazy" />${k === "gif" ? '<span class="att-tag">GIF</span>' : ""}<span class="att-zoom">${icon("search", 15)}</span>`;
    else if (k === "video") media = `<video data-vkey="${kk}"${priv ? ' data-vpriv="1"' : ""} muted playsinline preload="metadata"></video><span class="att-play">${icon("play", 20)}</span><span class="att-tag att-dur">VIDEO</span>`;
    else if (k === "audio") media = `<div class="att-ico">${icon("music", 34)}<span>${escapeHtml(ext)}</span></div><span class="att-play">${icon("play", 20)}</span>`;
    else if (k === "pdf") media = `<div class="att-ico">${icon("file", 34)}<span>PDF</span></div><canvas class="att-thumb" data-pdfkey="${kk}"></canvas>`;
    else media = `<div class="att-ico">${icon(KIND_ICON[k], 34)}<span>${escapeHtml(ext.slice(0, 5))}</span></div>`;
    return `<div class="att-tile att-${k}" data-testid="attachment-tile">
      <button type="button" class="att-media" data-open="${i}" aria-label="Previzualizează ${escapeHtml(it.name)}">${media}</button>
      <div class="att-info"><div class="att-text"><b title="${escapeHtml(it.name)}">${escapeHtml(it.name)}</b><span>${kindLabel(k)} · ${escapeHtml(ext)}</span></div>
        <button type="button" class="att-dl" data-dl="${i}" title="Descarcă (numele original)" aria-label="Descarcă ${escapeHtml(it.name)}" data-testid="attachment-download">${icon("download", 16)}</button></div>
    </div>`;
  }).join("")}</div>`;
  applyMedia(el);
  el.querySelectorAll("video[data-vkey]").forEach((v) => {
    resolveMedia(v.dataset.vkey, { priv: v.dataset.vpriv === "1" }).then((u) => {
      if (!u) return;
      v.addEventListener("loadedmetadata", () => {
        v.classList.add("media-loaded");
        const t = v.parentElement.querySelector(".att-dur"); const d = fmtDur(v.duration); if (t && d) t.textContent = d;
      }, { once: true });
      v.src = u + "#t=0.6";
    });
  });
  el.querySelectorAll("canvas[data-pdfkey]").forEach((c) => renderPdfThumb(c.dataset.pdfkey, c));
  el.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openViewer(items, parseInt(b.dataset.open, 10), { priv })));
  el.querySelectorAll("[data-dl]").forEach((b) => (b.onclick = () => { const it = items[parseInt(b.dataset.dl, 10)]; downloadFile(it.key, it.name, { priv }); }));
}

// ---------- Viewer pe ecran complet: imagine, GIF, video, audio, PDF, text, orice alt fișier ----------
export function openViewer(rawItems, index = 0, opts = {}) {
  const items = (rawItems || []).filter(Boolean).map((it) => (typeof it === "string" ? { key: it, name: baseName(it) } : { ...it, name: it.name || baseName(it.key) }));
  if (!items.length) return;
  const priv = !!opts.priv;
  let i = Math.max(0, Math.min(index, items.length - 1)), seq = 0;
  const root = document.createElement("div");
  root.className = "fv";
  root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true");
  root.setAttribute("data-testid", "file-viewer");
  root.innerHTML = `
    <div class="fv-top">
      <div class="fv-title"><span class="fv-kind"></span><div class="fv-name"><b></b><small></small></div></div>
      <div class="fv-actions">
        <button class="fv-btn fv-btn-dl" data-dl data-testid="file-preview-download">${icon("download", 16)}<span>Descarcă</span></button>
        <button class="fv-btn" data-ext title="Deschide în tab nou" aria-label="Deschide în tab nou">${icon("external", 17)}</button>
        <button class="fv-btn" data-close title="Închide (Esc)" aria-label="Închide" data-testid="file-preview-close">${icon("x", 18)}</button>
      </div>
    </div>
    <div class="fv-stage">
      <div class="fv-content"></div>
      ${items.length > 1 ? `<button class="fv-nav fv-prev" aria-label="Anteriorul">${icon("chevron-left", 22)}</button><button class="fv-nav fv-next" aria-label="Următorul">${icon("chevron-right", 22)}</button>` : ""}
    </div>
    ${items.length > 1 ? `<div class="fv-strip">${items.map((it, n) => {
      const k = viewKind(it.name);
      return `<button class="fv-thumb" data-n="${n}" title="${escapeHtml(it.name)}">${k === "image" || k === "gif" ? `<img data-media-key="${escapeHtml(it.key)}"${priv ? ' data-media-priv="1"' : ""} alt="" />` : `${icon(KIND_ICON[k], 17)}<em>${escapeHtml((fileExt(it.name) || "file").slice(0, 4))}</em>`}</button>`;
    }).join("")}</div>` : "<div></div>"}`;
  document.body.appendChild(root);
  document.documentElement.classList.add("fv-lock");
  requestAnimationFrame(() => root.classList.add("is-open"));
  applyMedia(root);

  const content = root.querySelector(".fv-content");
  const urlOf = (it) => (it.url ? Promise.resolve(it.url) : resolveMedia(it.key, { priv }));

  async function show() {
    const it = items[i], k = viewKind(it.name), mine = ++seq;
    root.querySelector(".fv-kind").innerHTML = icon(KIND_ICON[k], 19);
    root.querySelector(".fv-name b").textContent = it.name;
    root.querySelector(".fv-name small").textContent = `${kindLabel(k)}${items.length > 1 ? ` · ${i + 1} / ${items.length}` : ""}`;
    root.querySelectorAll(".fv-thumb").forEach((t) => t.classList.toggle("active", parseInt(t.dataset.n, 10) === i));
    const act = root.querySelector(".fv-thumb.active"); if (act) act.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    stopPlayers(content);
    content.className = `fv-content fv-${k}`;
    content.innerHTML = `<div class="fv-loading"><div class="spinner"></div></div>`;
    const url = await urlOf(it);
    if (mine !== seq) return;
    if (!url) { content.innerHTML = `<div class="fv-card"><div class="fv-card-ico">${icon("alert-circle", 30)}</div><b>Nu am putut deschide fișierul.</b><p>Linkul securizat nu a putut fi generat.</p></div>`; return; }
    if (k === "image" || k === "gif") {
      content.innerHTML = `<img class="fv-img" alt="${escapeHtml(it.name)}" />`;
      const im = content.querySelector("img");
      im.onload = () => im.classList.add("media-loaded");
      im.onclick = () => im.classList.toggle("is-zoomed");
      im.src = url;
    } else if (k === "video" || k === "audio") {
      content.innerHTML = "";
      content.appendChild(mountVideoPlayer({ src: url, kind: k, title: it.name }));
    } else if (k === "pdf") {
      content.innerHTML = `<iframe class="fv-frame" title="${escapeHtml(it.name)}"></iframe>`;
      content.querySelector("iframe").src = url;
    } else if (k === "text") {
      try {
        const r = await fetch(url); if (!r.ok) throw new Error();
        const txt = (await r.text()).slice(0, 200000);
        if (mine !== seq) return;
        content.innerHTML = `<pre class="fv-text"></pre>`;
        content.querySelector("pre").textContent = txt;
      } catch { fallbackCard(it, k); }
    } else if (/\.(docx|xlsx|xls|csv|pptx)$/i.test(it.name)) {
      content.innerHTML = `<div class="of-view">Se încarcă previzualizarea…</div>`;
      try { const r = await fetch(url); if (!r.ok) throw new Error(); const data = await r.arrayBuffer(); if (mine !== seq) return;
        await (await import("./office.js")).openDocument(content.firstChild, it.name, data); } catch { fallbackCard(it, k); }
    } else fallbackCard(it, k);
  }
  function fallbackCard(it, k) {
    content.className = "fv-content fv-other";
    content.innerHTML = `<div class="fv-card"><div class="fv-card-ico">${icon(KIND_ICON[k], 30)}<span>${escapeHtml((fileExt(it.name) || "fișier"))}</span></div><b>${escapeHtml(it.name)}</b><p>Acest tip de fișier nu poate fi previzualizat în pagină, dar îl poți descărca.</p><button class="btn btn-dark" data-dl2>${icon("download", 15)}Descarcă fișierul</button></div>`;
    content.querySelector("[data-dl2]").onclick = download;
  }
  function download() { const it = items[i]; if (it.url && !it.key) { const a = document.createElement("a"); a.href = it.url; a.download = it.name; a.click(); } else downloadFile(it.key, it.name, { priv }); }
  function go(n) { i = (n + items.length) % items.length; show(); }
  function close() {
    document.removeEventListener("keydown", onKey);
    stopPlayers(root);
    document.documentElement.classList.remove("fv-lock");
    root.classList.remove("is-open");
    setTimeout(() => root.remove(), 220);
  }
  function onKey(e) {
    if (e.target.closest && e.target.closest("input,textarea")) return;
    if (e.key === "Escape") close();
    else if (items.length > 1 && e.key === "ArrowLeft") go(i - 1);
    else if (items.length > 1 && e.key === "ArrowRight") go(i + 1);
  }
  document.addEventListener("keydown", onKey);
  root.querySelector("[data-close]").onclick = close;
  root.querySelector("[data-dl]").onclick = download;
  root.querySelector("[data-ext]").onclick = async () => { const u = await urlOf(items[i]); if (u) window.open(u, "_blank", "noopener"); };
  const p = root.querySelector(".fv-prev"), n = root.querySelector(".fv-next");
  if (p) p.onclick = () => go(i - 1);
  if (n) n.onclick = () => go(i + 1);
  root.querySelectorAll(".fv-thumb").forEach((t) => (t.onclick = () => go(parseInt(t.dataset.n, 10))));
  root.querySelector(".fv-stage").addEventListener("click", (e) => { if (e.target === e.currentTarget || e.target === content) close(); });
  let sx = null;
  root.addEventListener("touchstart", (e) => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (sx == null || items.length < 2 || e.target.closest(".vplayer,.fv-frame,.fv-strip")) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 70) go(i + (dx < 0 ? 1 : -1));
    sx = null;
  }, { passive: true });
  show();
}
function stopPlayers(root) { root.querySelectorAll("audio,video").forEach((m) => { try { m.pause(); } catch {} }); }

// compatibilitate cu paginile vechi
export function openLightbox(items, index = 0) {
  openViewer((items || []).map((x) => ({ url: x.url, name: String(x.name || "imagine.jpg").replace(/^Imagine · /, "") })), index);
}
export async function openFilePreview({ name, key }) { openViewer([{ key, name: name || baseName(key) }], 0, { priv: true }); }

// ---------- Editor de imagine: poză de profil (cerc) și copertă (cadru lat) ----------
// Mută cu mouse-ul/degetul, zoom cu slider / rotiță / două degete, rotire, oglindire.
// Starea (poziție, zoom, rotire) se salvează odată cu originalul, deci poza se poate reedita oricând.
async function shrinkOriginal(blob, name = "original.jpg") {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
    const MAX = 2600;
    const big = Math.max(img.width, img.height) > MAX;
    if (!big && blob.size <= 6 * 1024 * 1024 && /^image\/(jpeg|png|webp)$/.test(blob.type)) return blob instanceof File ? blob : new File([blob], name, { type: blob.type });
    const k = Math.min(1, MAX / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    const out = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9));
    return new File([out], name.replace(/\.[a-z0-9]+$/i, "") + ".jpg", { type: "image/jpeg" });
  } finally { URL.revokeObjectURL(url); }
}

export function openImageEditor({
  title = "Editează imaginea", sub = "", shape = "rect", aspect = 1, outW = 1200, outH = 1200,
  file = null, imageKey = null, frame = null, onSave,
}) {
  const VW = shape === "circle" ? 720 : 1200;
  const VH = Math.round(VW / aspect);
  const bd = document.createElement("div");
  bd.className = "modal-backdrop";
  bd.style.zIndex = "140";
  bd.setAttribute("data-testid", "image-editor");
  bd.innerHTML = `<div class="modal crop-modal${shape === "circle" ? "" : " is-wide"}">
    <div class="modal-head"><h2>${escapeHtml(title)}</h2><button class="icon-btn" data-x aria-label="Închide">${icon("x", 18)}</button></div>
    ${sub ? `<p class="modal-sub">${escapeHtml(sub)}</p>` : ""}
    <div class="ed-stage" style="aspect-ratio:${VW} / ${VH};"><canvas class="crop-canvas ed-canvas" width="${VW}" height="${VH}" data-testid="crop-canvas"></canvas><div class="ed-loading"><div class="spinner"></div></div></div>
    <div class="crop-tools">
      <button class="icon-btn" data-rot title="Rotește 90°" aria-label="Rotește">${icon("rotate-cw", 18)}</button>
      <button class="icon-btn" data-flip title="Oglindește" aria-label="Oglindește">${icon("flip", 18)}</button>
      <button class="icon-btn" data-grid title="Grilă de ajutor" aria-label="Grilă">${icon("grid", 18)}</button>
      <span class="crop-z">−</span><input type="range" min="1" max="4" step="0.01" value="1" data-zoom aria-label="Zoom" data-testid="crop-zoom-range" /><span class="crop-z">+</span>
      <button class="btn btn-ghost btn-sm" data-reset>Resetează</button>
    </div>
    <div class="ed-previews" data-previews></div>
    <p class="crop-hint">Trage imaginea ca să o poziționezi · rotița mouse-ului sau două degete pentru zoom.</p>
    <div class="ed-actions">
      <label class="btn btn-ghost" style="flex:1;cursor:pointer;">${icon("upload-cloud", 15)}Alege altă imagine<input type="file" accept="image/*" hidden data-file /></label>
      <button class="btn btn-dark" style="flex:1;" data-save data-testid="crop-save-button">${icon("check-circle", 16)}Salvează</button>
    </div>
  </div>`;
  document.body.appendChild(bd);

  const canvas = bd.querySelector(".ed-canvas");
  const ctx = canvas.getContext("2d");
  const zoomEl = bd.querySelector("[data-zoom]");
  const prevBox = bd.querySelector("[data-previews]");
  const loading = bd.querySelector(".ed-loading");
  const saveBtn = bd.querySelector("[data-save]");

  // previzualizări mici, ca în site
  const previewSpecs = shape === "circle"
    ? [{ w: 92, h: 92, round: true, label: "Profil" }, { w: 42, h: 42, round: true, label: "Meniu" }, { w: 30, h: 30, round: true, label: "Postare" }]
    : [{ w: 300, h: Math.round(300 / aspect), round: false, label: "Pe calculator" }, { w: 150, h: Math.round(150 / aspect), round: false, label: "Pe telefon" }];
  prevBox.innerHTML = previewSpecs.map((p) => `<figure class="ed-prev"><canvas width="${p.w * 2}" height="${p.h * 2}" style="width:${p.w}px;height:${p.h}px;${p.round ? "border-radius:50%;" : "border-radius:8px;"}"></canvas><figcaption>${p.label}</figcaption></figure>`).join("");
  const prevCanvases = [...prevBox.querySelectorAll("canvas")];

  const img = new Image();
  let ready = false, objUrl = null, srcBlob = null, replaced = false;
  const st = { nx: 0, ny: 0, zoom: 1, rot: 0, flip: 0, grid: false };
  if (frame) { st.nx = +frame.x || 0; st.ny = +frame.y || 0; st.zoom = Math.max(1, +frame.zoom || 1); st.rot = (+frame.rot || 0) % 360; st.flip = frame.flip ? 1 : 0; }

  const baseScale = (W, H) => {
    const q = st.rot % 180 !== 0;
    const w = q ? img.height : img.width, h = q ? img.width : img.height;
    return Math.max(W / w, H / h);
  };
  function clamp() {
    const q = st.rot % 180 !== 0;
    const w = q ? img.height : img.width, h = q ? img.width : img.height;
    const s = baseScale(VW, VH) * st.zoom;
    const mx = Math.max(0, (w * s - VW) / 2) / VW, my = Math.max(0, (h * s - VH) / 2) / VH;
    st.nx = Math.max(-mx, Math.min(mx, st.nx));
    st.ny = Math.max(-my, Math.min(my, st.ny));
  }
  function paintTo(c, W, H) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#17191d"; c.fillRect(0, 0, W, H);
    const s = baseScale(W, H) * st.zoom;
    c.translate(W / 2 + st.nx * W, H / 2 + st.ny * H);
    c.rotate((st.rot * Math.PI) / 180);
    c.scale(st.flip ? -s : s, s);
    c.drawImage(img, -img.width / 2, -img.height / 2);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  function draw() {
    if (!ready) return;
    paintTo(ctx, VW, VH);
    // zona din afara cadrului final (la poză: în afara cercului) se întunecă
    if (shape === "circle") {
      ctx.fillStyle = "rgba(23,25,29,0.6)";
      ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.arc(VW / 2, VH / 2, VW / 2 - 2, 0, Math.PI * 2, true); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(VW / 2, VH / 2, VW / 2 - 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (st.grid) {
      ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 1; k < 3; k++) { ctx.moveTo((VW * k) / 3, 0); ctx.lineTo((VW * k) / 3, VH); ctx.moveTo(0, (VH * k) / 3); ctx.lineTo(VW, (VH * k) / 3); }
      ctx.stroke();
    }
    prevCanvases.forEach((pc) => paintTo(pc.getContext("2d"), pc.width, pc.height));
  }

  // ----- gesturi: tragere + ciupire -----
  const ptrs = new Map();
  let pinch0 = null;
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = "grabbing";
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), z: st.zoom }; }
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const r = canvas.getBoundingClientRect();
    if (ptrs.size === 1) {
      st.nx += (e.clientX - p.x) / r.width; st.ny += (e.clientY - p.y) / r.height;
    }
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2 && pinch0) {
      const [a, b] = [...ptrs.values()];
      setZoom(pinch0.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch0.d));
      return;
    }
    clamp(); draw();
  });
  const endPtr = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null; if (!ptrs.size) canvas.style.cursor = "grab"; };
  canvas.addEventListener("pointerup", endPtr);
  canvas.addEventListener("pointercancel", endPtr);
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(st.zoom * (e.deltaY < 0 ? 1.07 : 0.93)); }, { passive: false });
  function setZoom(z) { st.zoom = Math.min(4, Math.max(1, z)); zoomEl.value = String(st.zoom); clamp(); draw(); }
  zoomEl.oninput = () => setZoom(parseFloat(zoomEl.value));
  zoomEl.value = String(st.zoom);

  bd.querySelector("[data-rot]").onclick = () => { st.rot = (st.rot + 90) % 360; st.nx = st.ny = 0; clamp(); draw(); };
  bd.querySelector("[data-flip]").onclick = () => { st.flip = st.flip ? 0 : 1; draw(); };
  bd.querySelector("[data-grid]").onclick = (e) => { st.grid = !st.grid; e.currentTarget.classList.toggle("is-on", st.grid); draw(); };
  bd.querySelector("[data-reset]").onclick = () => { st.nx = st.ny = 0; st.zoom = 1; st.rot = 0; st.flip = 0; zoomEl.value = "1"; draw(); };

  // ----- încărcare sursă -----
  function useBlob(blob) {
    if (objUrl) URL.revokeObjectURL(objUrl);
    srcBlob = blob;
    objUrl = URL.createObjectURL(blob);
    ready = false; loading.hidden = false;
    img.onload = () => { ready = true; loading.hidden = true; clamp(); draw(); };
    img.onerror = () => { toast("Imaginea nu a putut fi deschisă.", "err"); loading.hidden = true; };
    img.src = objUrl;
  }
  if (file) useBlob(file);
  else if (imageKey) Api.blob(imageKey).then((b) => useBlob(b)).catch((e) => { loading.hidden = true; toast("Nu am putut deschide imaginea curentă. Alege din nou o imagine. (" + e.message + ")", "err"); });
  else loading.hidden = true;

  bd.querySelector("[data-file]").onchange = (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    replaced = true; st.nx = st.ny = 0; st.zoom = 1; st.rot = 0; st.flip = 0; zoomEl.value = "1";
    useBlob(f);
  };

  const close = () => { document.removeEventListener("keydown", onKey); if (objUrl) URL.revokeObjectURL(objUrl); bd.remove(); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  bd.querySelector("[data-x]").onclick = close;
  bd.addEventListener("mousedown", (e) => { bd._down = e.target === bd; });
  bd.addEventListener("click", (e) => { if (e.target === bd && bd._down) close(); });

  saveBtn.onclick = async () => {
    if (!ready) return toast("Imaginea nu este gata încă.", "err");
    const old = saveBtn.innerHTML;
    saveBtn.disabled = true; saveBtn.innerHTML = `<div class="spinner" style="width:16px;height:16px;border-color:rgba(255,255,255,.4);border-top-color:#fff;"></div>`;
    try {
      const out = document.createElement("canvas");
      out.width = outW; out.height = outH;
      paintTo(out.getContext("2d"), outW, outH);
      const blob = await new Promise((r) => out.toBlob(r, "image/jpeg", 0.92));
      if (!blob) throw new Error("Decuparea a eșuat. Încearcă altă imagine.");
      // originalul se încarcă doar când s-a ales o imagine nouă
      const original = (file || replaced) ? await shrinkOriginal(srcBlob, (srcBlob && srcBlob.name) || "original.jpg") : null;
      await onSave({ blob, original, frame: { x: st.nx, y: st.ny, zoom: st.zoom, rot: st.rot, flip: st.flip } });
      close();
    } catch (e) {
      toast(e.message || "Salvarea a eșuat.", "err");
      saveBtn.disabled = false; saveBtn.innerHTML = old;
    }
  };
}

// compatibilitate: cropper-ul vechi de poză de profil
export function openCropModal({ file, title = "Poza de profil", onCropped }) {
  if (!file) return;
  openImageEditor({ title, shape: "circle", aspect: 1, outW: 640, outH: 640, file, onSave: async ({ blob }) => onCropped && onCropped(blob) });
}

// ---------- Distribuire: link + cod QR ----------
export function openShareModal({ url, title = "Postare", onShared }) {
  const bd = document.createElement("div");
  bd.className = "modal-backdrop";
  bd.style.zIndex = "150";
  bd.setAttribute("data-testid", "share-modal");
  bd.innerHTML = `<div class="modal share-modal">
    <div class="modal-head"><h2>Distribuie postarea</h2><button class="icon-btn" data-close aria-label="Închide">${icon("x", 18)}</button></div>
    <p class="modal-sub">${escapeHtml(title)}</p>
    <div class="qr-box"><canvas id="shareQr" data-testid="share-qr" role="img" aria-label="Cod QR cu linkul postării"></canvas></div>
    <p class="qr-hint">Scanează codul cu telefonul pentru a deschide postarea.</p>
    <input class="input" id="shareUrl" readonly value="${escapeHtml(url)}" data-testid="share-url" />
    <div class="share-actions">
      <button class="btn btn-dark" data-copy>${icon("copy", 15)}Copiază linkul</button>
      <button class="btn btn-ghost" data-dl>${icon("download", 15)}Descarcă QR</button>
      ${navigator.share ? `<button class="btn btn-ghost" data-native>${icon("share", 15)}Trimite…</button>` : ""}
    </div>
  </div>`;
  document.body.appendChild(bd);
  const close = () => { document.removeEventListener("keydown", onKey); bd.remove(); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  bd.querySelector("[data-close]").onclick = close;
  bd.onclick = (e) => { if (e.target === bd) close(); };

  const canvas = bd.querySelector("#shareQr");
  try { qrToCanvas(url, canvas, { scale: 8 }); }
  catch { bd.querySelector(".qr-box").innerHTML = `<div class="empty" style="padding:20px;">Codul QR nu a putut fi generat.</div>`; }

  const input = bd.querySelector("#shareUrl");
  input.onfocus = () => input.select();
  bd.querySelector("[data-copy]").onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast("Link copiat!"); }
    catch { input.select(); document.execCommand && document.execCommand("copy"); toast("Link copiat!"); }
    if (onShared) onShared();
  };
  bd.querySelector("[data-dl]").onclick = () => {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "vicport-qr.png";
    a.click();
  };
  const nat = bd.querySelector("[data-native]");
  if (nat) nat.onclick = () => navigator.share({ title, url }).then(() => onShared && onShared()).catch(() => {});
  if (onShared) onShared();
}

// ---------- Like optimist: se vede imediat, se trimite după; revine doar dacă serverul refuză ----------
// state: Map id -> { liked, count, until }  (păstrat câteva secunde ca reîmprospătarea automată să nu-l strice)
export const likeState = new Map();

export function likeView(id, serverLiked, serverCount) {
  const o = likeState.get(id);
  if (o && Date.now() < o.until) return { liked: o.liked, count: o.count };
  return { liked: !!serverLiked, count: serverCount || 0 };
}

export function paintLike(btn, liked, count) {
  if (liked && !btn.classList.contains("is-liked")) likeBurst(btn);
  btn.classList.toggle("is-liked", liked);
  btn.setAttribute("aria-pressed", String(liked));
  btn.title = liked ? "Anulează like-ul" : "Apreciază";
  const span = btn.querySelector("span");
  if (span) span.textContent = count;
}

const likeBusy = new Set();
export function toggleLike(btn, id, current) {
  // current: { liked, count } afișate acum
  const next = { liked: !current.liked, count: Math.max(0, current.count + (current.liked ? -1 : 1)) };
  likeState.set(id, { ...next, until: Date.now() + 8000 });
  paintLike(btn, next.liked, next.count);

  const flush = async () => {
    if (likeBusy.has(id)) return;
    likeBusy.add(id);
    try {
      for (;;) {
        const want = likeState.get(id).liked;
        const res = await (want ? Api.like(id) : Api.unlike(id));
        const o = likeState.get(id);
        if (o.liked === want) {
          const count = typeof res.likeCount === "number" ? res.likeCount : o.count;
          likeState.set(id, { liked: want, count, until: Date.now() + 6000 });
          document.querySelectorAll(`[data-like="${CSS.escape(id)}"]`).forEach((b) => paintLike(b, want, count));
          break;
        }
      }
    } catch (e) {
      likeState.set(id, { liked: current.liked, count: current.count, until: Date.now() + 3000 });
      document.querySelectorAll(`[data-like="${CSS.escape(id)}"]`).forEach((b) => paintLike(b, current.liked, current.count));
      toast(e.message, "err");
    } finally { likeBusy.delete(id); }
  };
  flush();
}

// ---------- Elemente apăsabile care duc la un profil (data-profile="uid") ----------
// Capture: rulează înaintea click-ului cardului în care se află autorul.
document.addEventListener("click", (e) => {
  const el = e.target.closest && e.target.closest("[data-profile]");
  if (!el || !el.dataset.profile) return;
  e.preventDefault(); e.stopPropagation();
  location.href = profileHref(el.dataset.profile);
}, true);
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const el = e.target.closest && e.target.closest("[data-profile]");
  if (el && el.dataset.profile) { e.preventDefault(); location.href = profileHref(el.dataset.profile); }
});

// „de Roșca Victor" din bara de sus duce la profilul administratorului.
export async function getOwnerUid() {
  try {
    const c = sessionStorage.getItem("vp_owner");
    if (c) return c;
  } catch {}
  try {
    const m = await Api.meta();
    if (m && m.ownerUid) { try { sessionStorage.setItem("vp_owner", m.ownerUid); } catch {} return m.ownerUid; }
  } catch {}
  return null;
}
async function initOwnerLink() {
  const em = document.querySelector(".brand em");
  if (!em || /Manager|Studio/i.test(em.textContent)) return;
  const uid = await getOwnerUid();
  if (!uid) return;
  em.dataset.profile = uid;
  em.setAttribute("role", "link"); em.tabIndex = 0;
  em.title = "Vezi profilul administratorului";
  em.classList.add("brand-by");
}

// Fundalul cu particule din „hero"-ul fiecărei pagini
function initHeroes() {} // particulele de fundal sunt oprite: consumau resurse

initNavIndicator();
initFx();
initOwnerLink();
initHeroes();

document.addEventListener("click", (e) => document.querySelectorAll("details.acc[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; }));
