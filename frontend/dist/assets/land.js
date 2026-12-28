// Interactivitate pentru pagina de prezentare: dezvăluiri la derulare, lumină pe postere,
// progres de citire, pauză pe banda rulantă și navigare din tastatură în dosare.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(any-pointer: fine)").matches;

  // Progres de citire — o linie subțire în culorile platformei.
  const bar = document.body.appendChild(document.createElement("div"));
  bar.className = "land-progress"; bar.setAttribute("aria-hidden", "true");
  const paintBar = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener("scroll", paintBar, { passive: true }); addEventListener("resize", paintBar); paintBar();

  // Dezvăluire lină la intrarea în ecran.
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    const watch = (el, i = 0) => { if (el.classList.contains("land-rv")) return; el.classList.add("land-rv"); el.style.setProperty("--d", Math.min(i * 70, 350) + "ms"); io.observe(el); };
    const seed = () => {
      document.querySelectorAll(".posters .poster").forEach((el, i) => watch(el, i));
      document.querySelectorAll(".files .folder").forEach((el, i) => watch(el, i));
      document.querySelectorAll(".intro li").forEach((el, i) => watch(el, i));
      document.querySelectorAll(".rc-grid .rc-card").forEach((el, i) => watch(el, i));
      document.querySelectorAll(".about p, .rc h2, .files h2").forEach((el) => watch(el));
    };
    seed();
    const rc = document.getElementById("vpRecent");
    if (rc) new MutationObserver(() => seed()).observe(rc, { childList: true });
  }

  // Lumină care urmărește cursorul pe postere (tilt-ul vine din tilt.js).
  if (fine && !reduce) {
    document.querySelectorAll(".poster").forEach((p) => {
      p.addEventListener("pointermove", (e) => {
        const r = p.getBoundingClientRect();
        p.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
        p.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
      });
      p.addEventListener("pointerleave", () => { p.style.removeProperty("--mx"); p.style.removeProperty("--my"); });
    });
    // CTA-ul principal răspunde magnetic la cursor.
    const cta = document.querySelector("header.top .pill");
    if (cta) {
      cta.addEventListener("pointermove", (e) => {
        const r = cta.getBoundingClientRect();
        cta.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.12}px ${(e.clientY - r.top - r.height / 2) * 0.2}px`;
      });
      cta.addEventListener("pointerleave", () => { cta.style.translate = ""; });
    }
    // Parallax discret pentru cuvântul mare VICPORT.
    const word = document.querySelector(".word");
    if (word) {
      let tick = false;
      addEventListener("scroll", () => {
        if (tick) return; tick = true;
        requestAnimationFrame(() => { word.style.translate = `0 ${Math.min(60, scrollY * 0.07)}px`; tick = false; });
      }, { passive: true });
    }
  }

  // Dosarele se deschid și din tastatură (Enter / Space).
  document.querySelectorAll(".files .folder").forEach((f) => {
    f.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f.querySelector("a")?.click(); }
    });
  });
})();