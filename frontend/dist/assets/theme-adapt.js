// Adaptare automată la temă: orice element cu culori „hardcodate” pentru Light Mode
// este corectat în Dark Mode (și readus la valorile originale când se revine la Light).
// Rulează pe toate paginile: importat de app-common.js și încărcat direct pe pagina de prezentare.
(() => {
  if (window.__vpThemeAdapt) return; window.__vpThemeAdapt = true;
  const SKIP = ".cl, .cl-shell, .cl-site, .poster, .post-banner, .banner-word, .rc-cover, .rc-word, .belt, .word, .vfx, .vword, canvas, video, svg, img, [data-keep-theme]";
  const SEL = "button, .btn, .chip, .pill, .badge, .tag, .af-chip, input, select, textarea, .card, .modal, .vp-pop, .set-nav button, .chat-thread, .toast, .set-card, .folder > div, .empty, .skeleton";
  const isDark = () => document.documentElement.dataset.theme === "dark";
  const rgb = (v) => {
    if (!v || v.startsWith("var(") || v === "transparent" || v === "inherit" || v === "currentcolor") return null;
    const m = v.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
    if (!m) return null;
    if (m[4] !== undefined && parseFloat(m[4]) < 0.5) return null;
    return [+m[1], +m[2], +m[3]];
  };
  const lum = (c) => c && (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  const originals = new WeakMap();
  const remember = (el, prop) => {
    let o = originals.get(el); if (!o) { o = {}; originals.set(el, o); }
    if (!(prop in o)) o[prop] = el.style.getPropertyValue(prop);
  };
  const restore = (el) => {
    const o = originals.get(el); if (!o) return;
    for (const [prop, val] of Object.entries(o)) val ? el.style.setProperty(prop, val) : el.style.removeProperty(prop);
    originals.delete(el);
  };
  const fixInline = (el) => {
    const st = el.style;
    const bg = rgb(st.backgroundColor), fg = rgb(st.color), bd = rgb(st.borderColor);
    if (bg && lum(bg) > 0.72) { remember(el, "background-color"); st.backgroundColor = "var(--card)"; }
    if (fg && lum(fg) < 0.3) { remember(el, "color"); st.color = "var(--ink)"; }
    if (bd && lum(bd) > 0.72) { remember(el, "border-color"); st.borderColor = "var(--line)"; }
  };
  // Repară contrastul: text alb pe fundal deschis (sau închis pe închis) devine lizibil.
  const fixContrast = (el) => {
    if (!el.textContent?.trim() || el.children.length > 6) return;
    const cs = getComputedStyle(el), bg = lum(rgb(cs.backgroundColor)), fg = lum(rgb(cs.color));
    if (bg == null || fg == null) return;
    if (bg > 0.62 && fg > 0.62) { remember(el, "color"); el.style.color = "#121316"; }
    else if (bg < 0.26 && fg < 0.26) { remember(el, "color"); el.style.color = "#F5F4F0"; }
  };
  let queued = false;
  const sweep = () => {
    queued = false;
    const dark = isDark();
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    const nodes = document.querySelectorAll(SEL);
    let n = 0;
    for (const el of nodes) {
      if (n++ > 1200) break;
      if (el.closest(SKIP)) { restore(el); continue; }
      if (!dark) { restore(el); continue; }
      fixInline(el); fixContrast(el);
    }
  };
  const plan = () => { if (!queued) { queued = true; setTimeout(sweep, 140); } };
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "attributes") { plan(); return; }
      for (const node of m.addedNodes) if (node.nodeType === 1) { plan(); return; }
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
  new MutationObserver((list) => {
    for (const m of list) for (const node of m.addedNodes) if (node.nodeType === 1) { plan(); return; }
  }).observe(document.body || document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sweep); else sweep();
  addEventListener("load", plan);
})();