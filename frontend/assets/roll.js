// cifra veche cade, cea nouă se ridică; se animă doar caracterele schimbate
window.vpRoll = (el, text) => {
  text = String(text);
  if (el.dataset.roll === text && el.children.length) return;
  const first = !el.dataset.roll, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.dataset.roll = text; el.setAttribute("aria-label", text);
  while (el.children.length > text.length) el.lastChild.remove();
  if (!el.children.length) el.textContent = "";
  [...text].forEach((ch, i) => {
    let s = el.children[i];
    if (!s) { s = el.appendChild(document.createElement("span")); s.className = "vp-roll"; s.setAttribute("aria-hidden", "true"); }
    if (s.dataset.c === ch) return;
    s.dataset.c = ch;
    if (first || calm || !/\d/.test(ch) || !s.textContent) return void (s.textContent = ch);
    s.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(60%)", opacity: 0 }], { duration: 180, easing: "ease-in" }).onfinish = () => {
      s.textContent = s.dataset.c;
      s.animate([{ transform: "translateY(60%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1.4)" });
    };
  });
};
