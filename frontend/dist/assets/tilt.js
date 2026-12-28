// Înclinare 3D după cursor (doar cu mouse și fără „reduced motion”).
if (matchMedia("(any-pointer:fine) and (prefers-reduced-motion:no-preference)").matches) {
  const S = ".poster,.post-card,.topic-filter .chip,.st-create>*"; let last;
  const reset = () => { if (last) last.style.transform = ""; last = null; };
  addEventListener("pointermove", (e) => {
    const c = e.target.closest?.(S); if (c !== last) reset(); if (!c) return; last = c;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    const k = c.matches(".post-card") ? 3 : 12;
    c.style.transform = `perspective(900px) rotateX(${-y * k}deg) rotateY(${x * k}deg)`;
  });
  document.documentElement.addEventListener("pointerleave", reset);
}
