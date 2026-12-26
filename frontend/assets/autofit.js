// Autoajustare design: tabele derulabile, câmpuri care cresc, imagini care nu ies din pagină.
const css = document.head.appendChild(document.createElement("style"));
css.textContent = "img,video,iframe,canvas{max-width:100%}.vp-scroll{overflow-x:auto;max-width:100%}button,a,input,select{touch-action:manipulation}@media(max-width:720px){input,textarea,select{font-size:16px}}";
const fit = () => document.querySelectorAll("table").forEach((t) => { if (t.closest(".vp-scroll,[contenteditable]")) return; const w = document.createElement("div"); w.className = "vp-scroll"; t.before(w); w.append(t); });
addEventListener("input", (e) => { const t = e.target; if (t.tagName !== "TEXTAREA") return; t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, innerHeight * 0.6) + "px"; });
addEventListener("load", fit); setTimeout(fit, 2000);
