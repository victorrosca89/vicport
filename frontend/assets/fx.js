// ======================================================================
// VicPort — efecte vizuale (mișcare discretă; se oprește la „reduce motion")
// - bară de progres la scroll + umbră pe navbar + buton „sus"
// - apariția treptată a cardurilor (o singură dată, nu la fiecare reîmprospătare)
// - explozie de particule la like
// ======================================================================
const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

const REVEAL = ".post-card, .rp-card, .about-card, .about-step, .comment-row, .article-card, .profile-card, .about-hero > :not(.orb):not(.hero-canvas), .about-head-row, .tag-filter, .toolbar, .page-head, .stat-card, .media-thumb, .doc-row";

export function fxReset(el) {            // la schimbarea filtrelor, cardurile intră din nou animat
  if (!el) return;
  delete el.dataset.fxDone;
  delete el.dataset.fxTimer;
}

export function likeBurst(btn) {
  if (reduce || !btn) return;
  for (let i = 0; i < 8; i++) {
    const s = document.createElement("i");
    s.className = "burst";
    s.style.setProperty("--a", i * 45 + "deg");
    btn.appendChild(s);
    setTimeout(() => s.remove(), 700);
  }
}

// ----- indicator care alunecă între linkurile din meniu -----
export function initNavIndicator() {
  const nav = document.querySelector(".nav-links");
  if (!nav || nav.querySelector(".nav-ind")) return;
  const ind = document.createElement("span");
  ind.className = "nav-ind";
  ind.setAttribute("aria-hidden", "true");
  nav.prepend(ind);
  nav.classList.add("has-ind");
  const active = () => nav.querySelector("a.active");
  const place = (a) => {
    if (!a || !a.offsetWidth) { ind.style.opacity = "0"; return; }
    ind.style.opacity = "1";
    ind.style.width = a.offsetWidth + "px";
    ind.style.height = a.offsetHeight + "px";
    ind.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
  };
  ind.style.transition = "none";
  place(active());
  requestAnimationFrame(() => requestAnimationFrame(() => { ind.style.transition = ""; }));
  nav.addEventListener("mouseover", (e) => { const a = e.target.closest("a"); if (a) place(a); });
  nav.addEventListener("focusin", (e) => { const a = e.target.closest("a"); if (a) place(a); });
  nav.addEventListener("mouseleave", () => place(active()));
  nav.addEventListener("focusout", () => place(active()));
  addEventListener("resize", () => place(active()));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(active()));
  new MutationObserver(() => place(active())).observe(document.body, { attributes: true, attributeFilter: ["class"] });
}

// ----- particule vii (hero Despre): plutesc, se leagă între ele și se feresc de cursor -----
export function initParticles(canvas) {
  if (!canvas || reduce) return;
  const ctx = canvas.getContext("2d");
  const COLORS = ["57,120,185", "232,91,63", "243,200,75", "92,148,106"];
  let w = 0, h = 0, pts = [], raf = 0, visible = true;
  const mouse = { x: -999, y: -999 };
  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = r.width; h = r.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(70, Math.round((w * h) / 13000));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
      r: 1.6 + Math.random() * 2.2, c: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));
  }
  function frame() {
    raf = 0;
    if (!visible || document.hidden) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) {
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 130 * 130 && d2 > 1) { const d = Math.sqrt(d2), f = (130 - d) / 130 * 0.9; p.x += (dx / d) * f; p.y += (dy / d) * f; }
      p.x += p.vx; p.y += p.vy;
      if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 115) { ctx.strokeStyle = `rgba(23,25,29,${(1 - d / 115) * 0.14})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    for (const p of pts) { ctx.fillStyle = `rgba(${p.c},0.6)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); }
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener("visibilitychange", kick);
  const host = canvas.parentElement;
  host.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  host.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });
  addEventListener("resize", resize);
  resize(); kick();
}

export function initFx() {
  if (reduce || document.documentElement.classList.contains("fx")) return;
  document.documentElement.classList.add("fx");

  // ----- progres la scroll, navbar, buton sus -----
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const top = document.createElement("button");
  top.className = "to-top";
  top.setAttribute("aria-label", "Înapoi sus");
  top.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>';
  top.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  document.body.appendChild(top);
  const nav = document.querySelector(".navbar");
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    if (nav) nav.classList.toggle("is-scrolled", y > 8);
    top.classList.toggle("show", y > 700);
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  // ----- apariție treptată -----
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      io.unobserve(el);
      el.classList.add("in");
      // după animație, elementul revine la stilurile lui normale (hover etc. fără întârzieri)
      setTimeout(() => el.classList.remove("reveal", "in"), 1500 + (parseInt(el.style.getPropertyValue("--i")) || 0) * 80);
    });
  }, { threshold: 0.06, rootMargin: "0px 0px -3% 0px" });

  const prep = (el) => {
    if (el.dataset.fx) return;
    el.dataset.fx = "1";
    const p = el.parentElement;
    if (p && p.dataset.fxDone) return;               // randări ulterioare (reîmprospătare): fără animație
    el.classList.add("reveal");
    el.style.setProperty("--i", Math.min(p ? [...p.children].indexOf(el) : 0, 8));
    io.observe(el);
    if (p && !p.dataset.fxTimer) { p.dataset.fxTimer = "1"; setTimeout(() => { p.dataset.fxDone = "1"; }, 1200); }
  };
  const scan = (root) => {
    if (root.nodeType !== 1) return;
    if (root.matches(REVEAL)) prep(root);
    root.querySelectorAll(REVEAL).forEach(prep);
  };
  scan(document.body);
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true });
}
