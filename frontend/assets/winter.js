// VicPort — iarnă: ninsoare, joacă în zăpadă și mascota „Baba de zăpadă"
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } },
                  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const $ = (tag, css, parent = document.body) => { const e = document.createElement(tag); e.style.cssText = css; parent.appendChild(e); return e; };
  const fit = (c, w, h) => { c.width = w * dpr; c.height = h * dpr; const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); return x; };
  const dot = (x, a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const ball = (x, a, b, r, rot = 0, seed = 1) => { x.beginPath();
    for (let i = 0; i <= 28; i++) { const n = i % 28, u = rot + n / 28 * Math.PI * 2, q = r * (1 + .055 * Math.sin(n * 1.35 + seed) + .04 * Math.sin(n * 2.7 + seed * 3));
      x[i ? "lineTo" : "moveTo"](a + Math.cos(u) * q, b + Math.sin(u) * q); }
    x.closePath(); x.fillStyle = "#fff"; x.fill(); x.lineJoin = "round"; x.strokeStyle = "#8fb0d4"; x.lineWidth = 1.5; x.stroke(); };

  // ----- Baba de zăpadă (desenată de la tălpi în sus) -----
  function baba(x, px, py, s, t, speed, dir) {
    const fast = Math.min(speed / 25, 1), bob = Math.sin(t / (speed > 1 ? 90 : 500)) * (1 + fast * 2);
    x.save(); x.translate(px, py); x.scale(s, s); x.rotate(dir * fast * .3);
    ball(x, 0, -18, 19); ball(x, 0, -44 + bob, 12);
    const y = -44 + bob;
    x.fillStyle = "#c8372d"; x.beginPath(); x.arc(0, y - 2, 11, Math.PI, 0); x.lineTo(14, y + 6); x.lineTo(8, y - 1); x.lineTo(-8, y - 1); x.lineTo(-14, y + 6); x.fill(); // batic
    x.strokeStyle = "#2f7d5b"; x.lineWidth = 5; x.lineCap = "round"; x.beginPath(); x.moveTo(-9, y + 9); x.lineTo(9, y + 9); // fular care flutură
    x.quadraticCurveTo(-dir * (10 + fast * 18), y + 12 + Math.sin(t / 60) * 6 * fast, -dir * (9 + fast * 30), y + 19 - fast * 10); x.stroke();
    const blink = t % 3200 < 130;
    [-4, 4].forEach(e => { if (speed > 30) { x.strokeStyle = "#222"; x.lineWidth = 1.3; x.beginPath(); x.arc(e, y + 1, 2.4, t / 60, t / 60 + 5); x.stroke(); }
      else { x.fillStyle = "#222"; x.fillRect(e - 1.5, y, 3, blink ? 1 : 3); } });
    x.fillStyle = "#f08a24"; x.beginPath(); x.moveTo(0, y + 3); x.lineTo(dir * 11, y + 5); x.lineTo(0, y + 7); x.fill();
    x.strokeStyle = "#6b4a32"; x.lineWidth = 2; const arm = Math.sin(t / (fast > .2 ? 70 : 400)) * (4 + fast * 8);
    x.beginPath(); x.moveTo(-15, -24); x.lineTo(-28, -30 + arm); x.moveTo(15, -24); x.lineTo(28, -30 - arm); x.stroke();
    x.restore();
  }

  // ----- pete de culoare în mișcare, în spatele conținutului -----
  const bg = document.body.appendChild(document.createElement("div")); bg.className = "color-bg"; bg.setAttribute("aria-hidden", "true");
  bg.innerHTML = "<i></i><i></i><i></i><i></i><i></i>";

  // ----- meniu cu buton (telefon) -----
  const nav = document.querySelector(".nav-links"), inner = document.querySelector(".nav-inner");
  if (nav && inner) {
    const b = document.createElement("button"); b.className = "menu-btn"; b.type = "button";
    b.setAttribute("aria-label", "Meniu"); b.innerHTML = "<i></i><i></i><i></i>"; inner.appendChild(b);
    const set = o => { nav.classList.toggle("open", o); b.setAttribute("aria-expanded", o); };
    set(false); b.onclick = () => set(!nav.classList.contains("open"));
    addEventListener("click", e => { if (!b.contains(e.target) && !nav.contains(e.target)) set(false); });
    addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
  }

  const azi = new Date();
  if (!(azi.getMonth() === 11 || azi.getMonth() === 0 && azi.getDate() <= 15)) return;

  if (window.vpPrefs?.season === false) return;

  // ----- ninsoare pe toată pagina -----
  if (!reduce) {
    const sky = document.body.appendChild(document.createElement("canvas")); sky.className = "snow-sky"; sky.setAttribute("aria-hidden", "true");
    let c, w, h, last = 0; const rs = () => { w = innerWidth; h = innerHeight; c = fit(sky, w, h); }; rs(); addEventListener("resize", rs);
    const fl = Array.from({ length: w < 600 ? 16 : 36 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 1.4, p: Math.random() * 7 }));
    const fall = t => { requestAnimationFrame(fall); const k = Math.min((t - last) / 16.7, 3); last = t; c.clearRect(0, 0, w, h);
      fl.forEach(f => { f.y += f.r * .35 * k; if (f.y > h) { f.y = -5; f.x = Math.random() * w; } dot(c, f.x + Math.sin(t / 1100 + f.p) * 10, f.y, f.r, "rgba(125,165,215,.65)"); }); };
    requestAnimationFrame(fall);
  }

  // ----- zăpada din footer: rostogolești, ridici, arunci -----
  return; // bulgărele din footer a fost scos; rămâne doar ninsoarea
  const foot = null;
  const cv = document.createElement("canvas"); cv.className = "snow-yard";
  foot.insertBefore(cv, foot.querySelector(":scope > :not(.contact)"));
  cv.setAttribute("aria-label", "Zăpadă: treci cu cursorul sau ține apăsat ca să faci bulgări");
  const N = 140, H = 200, BASE = 18, MAX = 52, MR = 34;
  let g, W, snow = Array(N).fill(BASE), balls = [], bits = [], active = null, mode = "", last = 0, vis = false, timer = 0, start = null;
  let lastSpawn = -9999, stains = [], travel = 0, pet = false, px = .8, trail = [];
  const m = { x: 0, y: 0 };
  const size = () => { W = cv.clientWidth; g = fit(cv, W, H); }; size(); addEventListener("resize", size);
  new IntersectionObserver(e => vis = e[0].isIntersecting).observe(cv);
  const col = x => Math.max(0, Math.min(N - 1, Math.round(x / W * (N - 1))));
  const top = x => H - snow[col(x)];
  const add = (x, v, spread) => { const i = col(x); for (let k = -spread; k <= spread; k++) if (snow[i + k] !== undefined) snow[i + k] = Math.max(8, Math.min(MAX, snow[i + k] + v * (1 - Math.abs(k) / (spread + 1)))); };
  const at = e => { const r = cv.getBoundingClientRect(); m.x = Math.max(0, Math.min(W, e.clientX - r.left)); m.y = e.clientY - r.top; trail.push({ x: m.x, y: m.y, t: performance.now() }); if (trail.length > 6) trail.shift(); };
  const near = () => balls.find(b => Math.hypot(m.x - b.x, m.y - b.y) < b.r + 14);
  const spawn = () => { const now = performance.now(); if (balls.length + (carry ? 1 : 0) >= 2 || now - lastSpawn < 1500) return null; lastSpawn = now; const b = { x: m.x, y: top(m.x) - 6, r: 3, rot: 0, seed: Math.random() * 7, vx: 0, vy: 0, air: false }; balls.push(b); return b; };
  const release = () => { if (active) { const a = trail[0], z = trail[trail.length - 1], dt = a && z && performance.now() - z.t < 90 ? Math.max(z.t - a.t, 16) / 16.7 : 0;
      if (mode === "hold") { active.vx = dt ? Math.max(-18, Math.min(18, (z.x - a.x) / dt)) : 0; active.vy = dt ? Math.max(-18, Math.min(18, (z.y - a.y) / dt)) : 0; }
      active.air = true; } active = null; mode = ""; };
  const press = touch => {
    if (pet && Math.abs(m.x - px * W) < 30 && m.y > top(px * W) - 80) { mode = "pet"; return; }
    const b = near();
    if (b) { active = b; mode = "hold"; }
    else if (m.y > top(m.x) - 40) { active = spawn(); mode = active ? (touch ? "roll" : "hold") : ""; }
  };
  cv.addEventListener("pointerdown", e => { at(e); try { cv.setPointerCapture(e.pointerId); } catch {}
    if (e.pointerType === "mouse") { active = null; press(false); return; }
    start = { x: e.clientX, y: e.clientY }; timer = setTimeout(() => { timer = 0; press(true); if (mode) navigator.vibrate?.(15); }, 260); });
  cv.addEventListener("pointermove", e => { if (timer && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) { clearTimeout(timer); timer = 0; }
    at(e);
    if (carry && mode === "carry") { carry.cx = e.clientX; carry.cy = e.clientY; return; }
    if (mode === "hold" && active && m.y < -12) { lift(e); return; }
    if (e.pointerType !== "mouse" || e.buttons || pet && Math.abs(m.x - px * W) < 30) return;
    const a = trail[trail.length - 2]; if (!active && m.y > top(m.x) - 26 && a) travel += Math.abs(m.x - a.x); else travel = 0;
    if (!active && travel > 30) { travel = 0; active = near() || spawn(); if (active) { active.air = false; mode = "roll"; } } });
  const end = () => { clearTimeout(timer); timer = 0; if (mode === "carry") { mode = ""; drop(); } else release(); };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end); cv.addEventListener("pointerleave", e => { if (!e.buttons) end(); });
  cv.addEventListener("touchmove", e => { if (mode) e.preventDefault(); }, { passive: false });
  cv.addEventListener("contextmenu", e => e.preventDefault());
  cv.ondblclick = () => { if (pet) { pet = false; store.set("vp-baba", "0"); } };
  const smash = b => { for (let i = 0; i < b.r * 1.6; i++) bits.push({ x: b.x, y: b.y + b.r / 2, vx: (Math.random() - .5) * 9, vy: -Math.random() * 5, r: 1.5 + Math.random() * b.r / 7, l: 1 });
    for (let i = 0; i < 9; i++) bits.push({ chunk: true, x: b.x, y: b.y, r: b.r * (.18 + Math.random() * .22), vx: (Math.random() - .5) * 11, vy: -3 - Math.random() * 6, rot: Math.random() * 7, spin: (Math.random() - .5) * .5, seed: Math.random() * 7, l: 1.3 });
    add(b.x, b.r * .7, 8); balls.splice(balls.indexOf(b), 1); };

  // ----- mingea scoasă din zăpadă: o pui pe orice element, apoi cade -----
  let carry = null;
  const lift = e => { if (carry) return; const b = active; balls.splice(balls.indexOf(b), 1); active = null; mode = "carry";
    const el = document.body.appendChild(document.createElement("canvas")); el.className = "snow-carry"; el.setAttribute("aria-hidden", "true");
    carry = { b, el, c: fit(el, 120, 240), cx: e.clientX, cy: e.clientY, x: 0, y: 0, vy: 0, state: "held", trail: [] };
    let last = 0; requestAnimationFrame(function loop(t) { if (!carry) return; const k = Math.min((t - (last || t - 16)) / 16.7, 2.5); last = t; step(k); if (carry) requestAnimationFrame(loop); }); };
  // caută ceva real sub bulgăre: marginea unui element vizibil sau un rând de litere (nu spațiul gol din jur)
  const support = (x, y, r) => {
    for (let dy = 0; dy <= r + 24; dy += 6) {
      const hit = document.elementFromPoint(x, y + dy);
      if (!hit || hit.closest(".navbar, .snow-yard")) continue;
      for (let el = hit; el && !el.matches("html, body, main, footer"); el = el.parentElement) {
        const st = getComputedStyle(el), box = el.getBoundingClientRect();
        const solid = el.matches("img, video, button, input, textarea") || st.backgroundColor !== "rgba(0, 0, 0, 0)" || parseFloat(st.borderTopWidth) > 0;
        if (solid && Math.abs(box.top - (y + r)) <= r + 14) return { el, top: box.top };
      }
      for (const n of hit.childNodes) {
        if (n.nodeType !== 3 || !n.textContent.trim()) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const line of range.getClientRects()) {
          const t = line.top + line.height * .18;
          if (x >= line.left && x <= line.right && Math.abs(t - (y + r)) <= r + 14) return { el: hit, top: t };
        }
      }
    }
    return null;
  };
  const drop = () => { const c = carry, found = support(c.cx, c.cy, c.b.r);
    c.x = c.cx + scrollX; c.y = c.cy + scrollY;
    if (!found) return fall();
    let host = found.el; while (getComputedStyle(host).display === "inline") host = host.parentElement;
    const r = host.getBoundingClientRect(); c.host = host; c.off = c.cx - r.left; c.dy = found.top - r.top; c.state = "rest"; c.since = performance.now(); };
  const fall = () => { const c = carry; c.state = "fall"; c.vy = 1; c.follow = !reduce; const stop = () => c.follow = false;
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach(n => addEventListener(n, stop, { once: true, passive: true })); };
  const step = k => { const c = carry, b = c.b;
    if (c.state === "held") { if (c.cy < 100) scrollBy({ top: -(100 - c.cy) * .18 * k, behavior: "instant" });
      else if (c.cy > innerHeight - 70) scrollBy({ top: (c.cy - innerHeight + 70) * .18 * k, behavior: "instant" });
      c.x = c.cx + scrollX; c.y = c.cy + scrollY; }
    if (c.state === "rest") { if (!c.host.isConnected) return fall();
      const r = c.host.getBoundingClientRect(); c.x = r.left + scrollX + c.off; c.y = r.top + scrollY + c.dy - b.r + 3;
      if (performance.now() - c.since > 5000) { const side = c.off > r.width / 2 ? 1 : -1;
        if (!reduce) c.host.animate([{ rotate: "0deg" }, { rotate: side * 3.5 + "deg", offset: .35 }, { rotate: side * 3.5 + "deg", offset: .7 }, { rotate: "0deg" }], { duration: 1600, easing: "ease-in-out" });
        c.state = "tilt"; c.since = performance.now(); c.side = side; } }
    if (c.state === "tilt") { const u = (performance.now() - c.since) / 600; c.x += c.side * u * 2 * k; b.rot += c.side * .06 * k; if (u >= 1) fall(); }
    const ground = cv.getBoundingClientRect().top + scrollY + top(c.x);
    if (c.state === "fall") { c.vy = Math.min(24, c.vy + .6 * k); c.y += c.vy * k; b.rot += (c.side || 1) * .3 * k;
      if (c.follow) scrollTo({ top: scrollY + (c.y - innerHeight * .45 - scrollY) * Math.min(1, .2 * k), behavior: "instant" });
      if (c.y + b.r >= ground) { Object.assign(b, { x: Math.max(b.r, Math.min(W - b.r, c.x)), y: top(c.x) - b.r, vx: 0, vy: c.vy, air: true, crumble: true }); balls.push(b); c.el.remove(); carry = null; return; } }
    const v = c.state === "fall" && !reduce ? c.vy : 0, g2 = c.c;
    g2.clearRect(0, 0, 120, 240);
    for (let i = 6; i > 0 && v > 3; i--) { g2.globalAlpha = .05 * (7 - i); ball(g2, 60, 200 - i * v * 1.1, b.r * (1 - i * .04), b.rot - i * .12, b.seed); }
    g2.globalAlpha = 1; g2.save(); g2.translate(60, 200); g2.scale(1 - v * .004, 1 + v * .012); ball(g2, 0, 0, b.r, b.rot, b.seed); g2.rotate(b.rot);
    [[.45, -.2], [-.3, .45], [-.45, -.35]].forEach(([u, w]) => dot(g2, u * b.r, w * b.r, b.r * .14, "#a9c8ee")); g2.restore();
    c.el.style.filter = v > 6 ? `blur(${(v - 6) * .12}px)` : "none";
    c.el.style.transform = `translate(${c.x - scrollX - 60}px, ${c.y - scrollY - 200}px)`;
  };

  function frame(t) {
    requestAnimationFrame(frame); const k = Math.min((t - last) / 16.7, 2.5); last = t; if (!vis) return;
    const ease = 1 - Math.pow(.65, k);
    if (mode === "pet") px += (Math.max(30, Math.min(W - 30, m.x)) / W - px) * ease;
    if (!balls.includes(active)) active = null;
    if (active) { const b = active, ox = b.x;
      if (mode === "roll" && m.y < top(b.x) - b.r - 50) { mode = "hold"; if (!start) { release(); } }
      if (active && mode === "roll") { b.x += (m.x - b.x) * ease; const d = Math.abs(b.x - ox);
        b.r = Math.min(MR, b.r + d * .045 * (1 - b.r / (MR + 4))); b.rot += (b.x - ox) / b.r; b.y += (top(b.x) - b.r + 3 - b.y) * ease; add(b.x, -d * .06, 4);
        if (d > 1.5 && Math.random() < .5) bits.push({ x: b.x, y: b.y + b.r, vx: (ox - b.x) * .2, vy: -Math.random() * 2, r: 1.5, l: .6 }); }
      else if (active) { b.air = false; b.x += (m.x - b.x) * ease; b.y += (m.y - b.y) * ease; b.rot += (b.x - ox) / b.r; } }
    for (const b of [...balls]) { if (b === active || !b.air) continue;
      b.vy += .5 * k; b.x += b.vx * k; b.y += b.vy * k; b.rot += (b.vx / b.r + Math.sign(b.vx || 1) * .15) * k;
      if ((b.x < b.r || b.x > W - b.r) && Math.abs(b.vx) > 7) { const x = b.x < b.r ? 0 : W; stains.push({ x, y: b.y, r: b.r, seed: b.seed, l: 1 }); smash(b); continue; }
      if (b.x < b.r || b.x > W - b.r) { b.vx *= -.6; b.x = Math.max(b.r, Math.min(W - b.r, b.x)); }
      const o = balls.find(o => o !== b && o !== active && !o.air && Math.abs(o.x - b.x) < o.r * .9 && b.y + b.r >= o.y - o.r && b.y < o.y);
      if (!o && b.y + b.r < top(b.x)) continue;
      if (b.vy > 8 || b.crumble) smash(b);
      else if (o && !pet && b.r > 10 && o.r > 10) { pet = true; store.set("vp-baba", "1"); px = o.x / W; balls = balls.filter(x => x !== o && x !== b);
        for (let i = 0; i < 40; i++) bits.push({ x: o.x, y: o.y - o.r, vx: Math.random() * 6 - 3, vy: -Math.random() * 6, r: 2.5, l: 1 }); }
      else { b.air = false; b.y = o ? o.y - o.r - b.r + 3 : top(b.x) - b.r + 3; b.vx = b.vy = 0; } }
    const prev = snow.slice(); for (let i = 1; i < N - 1; i++) snow[i] = prev[i] + ((prev[i - 1] + prev[i + 1]) / 2 - prev[i]) * .25 * k;
    if (Math.random() < .3) add(Math.random() * W, .5, 5);

    g.clearRect(0, 0, W, H);
    const step = W / (N - 1); g.beginPath(); g.moveTo(-2, H + 2); g.lineTo(-2, top(0));
    for (let i = 0; i < N - 1; i++) g.quadraticCurveTo(i * step, H - snow[i], (i + .5) * step, H - (snow[i] + snow[i + 1]) / 2);
    g.lineTo(W + 2, top(W)); g.lineTo(W + 2, H + 2); g.fillStyle = "#e3effc"; g.fill(); g.strokeStyle = "#a9c4e6"; g.lineWidth = 1.5; g.stroke();
    if (pet) baba(g, px * W, top(px * W) + 6, 1.2, t, mode === "pet" ? Math.min(40, Math.abs(m.x - px * W)) : 0, m.x < px * W ? -1 : 1);
    balls.forEach(b => { ball(g, b.x, b.y, b.r, b.rot, b.seed); g.save(); g.translate(b.x, b.y); g.rotate(b.rot);
      [[.45, -.2], [-.3, .45], [-.45, -.35]].forEach(([u, v]) => dot(g, u * b.r, v * b.r, b.r * .11, "#c9ddf3")); g.restore(); });
    stains = stains.filter(s => (s.l -= .004 * k) > 0);
    stains.forEach(s => { s.y = Math.min(top(s.x), s.y + .25 * k); g.globalAlpha = Math.min(1, s.l * 1.5);
      const tail = s.r * (1 - s.l) * 2.5; g.fillStyle = "#c9ddf3"; g.fillRect(s.x ? s.x - s.r * .3 : 0, s.y - tail, s.r * .3, tail);
      ball(g, s.x, s.y, s.r * (.4 + s.l * .6), 0, s.seed); }); g.globalAlpha = 1;
    bits = bits.filter(s => (s.l -= .018 * k) > 0);
    bits.forEach(s => { s.x += s.vx * k; s.y += s.vy * k; s.vy += .3 * k; g.globalAlpha = Math.min(1, s.l);
      if (!s.chunk) return dot(g, s.x, s.y, s.r, "#a9c8ee");
      s.rot += s.spin * k; if (s.y > top(s.x)) { s.y = top(s.x); s.vx *= .7; s.vy = 0; s.spin *= .8; }
      ball(g, s.x, s.y, s.r, s.rot, s.seed); }); g.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
})();
