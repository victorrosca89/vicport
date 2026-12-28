// Emoji VicPort: în text se salvează caracterul Unicode, pe ecran apare desenul din pachet.
(() => {
  const codes = "2714 1f44c 1f60d 1f60a 1f602 1f923 1f44d 1f601 1f60e 1f609 2764 1f622 1f62d 1f62c 1f92f 1f92a 1f60f 1f928 1f635 1f973 1f920 1f92d 1f92b 1f913 1f9d0".split(" "), chars = codes.map((c) => String.fromCodePoint(parseInt(c, 16)));
  const re = new RegExp("(" + chars.join("|") + ")\\uFE0F?", "g"), any = /\p{Extended_Pictographic}\uFE0F?/gu;
  const isTitle = (el) => /title|titlu|name|nume/i.test(`${el.id} ${el.name} ${el.getAttribute("data-testid")}`);
  const img = (ch) => Object.assign(document.createElement("img"), { className: "vp-emo", alt: ch, src: `assets/emoji/${ch.codePointAt(0).toString(16)}.png` });
  const clean = (v) => window.vpPrefs?.emoji === "system" ? v : v.replace(/\uFE0F|\u200D|\p{Emoji_Modifier}/gu, "").replace(/\p{Extended_Pictographic}/gu, (c) => (chars.includes(c) || c.codePointAt(0) < 0x2100 ? c : ""));
  const paint = (root) => { const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = root.nodeType === 3 ? root : walk.nextNode(); n; n = walk.nextNode()) {
      if (n.parentElement?.closest("script, style, textarea, [contenteditable]")) continue; const v = clean(n.data); if (v !== n.data) n.data = v; } };
  window.vpEmoHTML = (s) => clean(s);
  let field = null;
  const make = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; if (tag === "button") e.type = "button"; parent?.appendChild(e); return e; };
  const btn = make("button", "vp-emo-btn", document.body); btn.setAttribute("aria-label", "Emoji"); btn.appendChild(img("\u{1F913}"));
  const pick = make("div", "vp-pick", document.body); pick.setAttribute("role", "dialog"); pick.setAttribute("aria-label", "Emoji");
  const head = make("div", "vp-pick-head", pick); head.append("Emoji"); const x = make("button", "", head); x.textContent = "Închide";
  const grid = make("div", "vp-pick-grid", pick), hint = make("small", "", pick); hint.textContent = "Trage de bara de sus ca să muți fereastra.";
  const toggle = (on = !pick.classList.contains("open"), at = null) => { pick.classList.toggle("open", on);
    if (!on || !at) return; // fereastra se deschide deasupra butonului apăsat
    const r = at.getBoundingClientRect();
    pick.style.left = Math.max(4, Math.min(innerWidth - pick.offsetWidth - 4, r.right - pick.offsetWidth)) + "px";
    pick.style.top = Math.max(4, r.top - pick.offsetHeight - 8) + "px"; pick.style.right = pick.style.bottom = "auto"; };
  // butonul mic stă în capătul din dreapta al câmpului în care scrii
  btn.hidden = true;
  const place = () => { if (btn.hidden) return; if (!field?.isConnected || !field.offsetParent && !field.getClientRects().length) { btn.hidden = true; return; }
    const host = field.parentElement; if (btn.parentElement !== host) { host.style.position = "relative"; field.after(btn); btn.classList.add("anchored"); }
    btn.style.left = field.offsetLeft + field.offsetWidth - 36 + "px"; btn.style.top = field.offsetTop + (field.matches("textarea") ? field.offsetHeight - 36 : (field.offsetHeight - 30) / 2) + "px"; requestAnimationFrame(place); };
  chars.forEach((ch) => { const b = make("button", "", grid); b.appendChild(img(ch));
    b.onclick = () => { if (!field?.isConnected) { hint.textContent = "Apasă întâi în câmpul în care vrei emoji-ul."; return; } field.focus();
      if (field.isContentEditable) document.execCommand("insertText", false, ch);
      else { field.setRangeText(ch, field.selectionStart, field.selectionEnd, "end"); field.dispatchEvent(new Event("input", { bubbles: true })); } }; });
  [btn, pick].forEach((e) => { e.addEventListener("pointerdown", (ev) => ev.preventDefault()); e.addEventListener("click", (ev) => ev.stopPropagation()); });
  btn.onclick = () => toggle(undefined, btn); x.onclick = () => toggle(false);
  window.vpEmoji = toggle;
  let drag = null;
  head.addEventListener("pointerdown", (e) => { if (e.target === x || matchMedia("(max-width: 820px), (pointer: coarse)").matches) return; const r = pick.getBoundingClientRect(); drag = { x: e.clientX - r.left, y: e.clientY - r.top }; head.setPointerCapture(e.pointerId); });
  head.addEventListener("pointermove", (e) => { if (!drag) return;
    pick.style.left = Math.max(4, Math.min(innerWidth - pick.offsetWidth - 4, e.clientX - drag.x)) + "px";
    pick.style.top = Math.max(4, Math.min(innerHeight - pick.offsetHeight - 4, e.clientY - drag.y)) + "px"; pick.style.right = pick.style.bottom = "auto"; });
  head.addEventListener("pointerup", () => (drag = null));
  document.addEventListener("focusin", (e) => { const t = e.target;
    if (t.matches("textarea, input[type=text], input:not([type]), [contenteditable=true]")) field = isTitle(t) ? null : t;
    btn.hidden = !field || t.isContentEditable || !!t.closest(".chat-form, .cl-compose"); // chatul și editorul au butonul lor
    requestAnimationFrame(place); });
  document.addEventListener("focusout", () => setTimeout(() => { if (document.activeElement !== field) btn.hidden = true; }, 150));
  let editing = false; // după trimiterea postării, fereastra dispare odată cu editorul
  new MutationObserver(() => { const now = !!document.getElementById("pDesc"); if (editing && !now) toggle(false); editing = now; }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("input", (e) => { const t = e.target; if (!t.matches?.("input, textarea") || t.type === "file") return;
    let v = clean(t.value); if (t.matches("input") && isTitle(t)) v = v.replace(any, "");
    if (v !== t.value) { const at = t.selectionStart; t.value = v; try { t.setSelectionRange(at, at); } catch {} } }, true);
  new MutationObserver((list) => list.forEach((m) => m.type === "characterData" ? paint(m.target) : m.addedNodes.forEach((n) => n.isConnected && paint(n))))
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  paint(document.body);
})();
// preferința „emoji ale sistemului” scoate fontul nostru
if (window.vpPrefs?.emoji === "system") for (const sheet of document.styleSheets) { try { for (let i = sheet.cssRules.length - 1; i >= 0; i--) if (sheet.cssRules[i].cssText.startsWith("@font-face") && sheet.cssRules[i].cssText.includes("VicEmoji")) sheet.deleteRule(i); } catch {} }
