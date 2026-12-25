import "./notify.js?v=v54";
import { openImageEditor } from "./app-common.js?v=v54";
// Coperta postării trece prin același editor ca la profil.
document.addEventListener("change", (e) => {
  const inp = e.target;
  if (inp.type !== "file" || !/cover|banner/i.test(inp.id + inp.dataset.testid) || inp.dataset.edited) { delete inp.dataset?.edited; return; }
  const f = inp.files[0]; if (!f || !f.type.startsWith("image/")) return;
  e.stopImmediatePropagation();
  openImageEditor({ title: "Editează coperta", shape: "rect", aspect: 16 / 9, outW: 1280, outH: 720, file: f, onSave: async ({ blob }) => {
    const dt = new DataTransfer(); dt.items.add(new File([blob], "coperta.jpg", { type: blob.type || "image/jpeg" }));
    inp.files = dt.files; inp.dataset.edited = "1"; inp.dispatchEvent(new Event("change", { bubbles: true })); } });
}, true);
// Ferestrele cresc din elementul apăsat și se întorc în el.
let x = innerWidth / 2, y = innerHeight / 2;
addEventListener("pointerdown", (e) => { x = e.clientX; y = e.clientY; }, true);
const run = (el, direction) => el.animate([{ transformOrigin: `${x}px ${y}px`, transform: "scale(.08)", opacity: 0 }, { transformOrigin: `${x}px ${y}px`, transform: "none", opacity: 1 }],
  { duration: 420, easing: "cubic-bezier(.22,1,.36,1)", direction, fill: "both" });
const isModal = (n) => n.nodeType === 1 && (n.matches(".modal, .modal-overlay, .modal-backdrop") || n.querySelector(":scope > .modal"));
new MutationObserver((list) => list.forEach((m) => {
  m.addedNodes.forEach((n) => { if (isModal(n) && !n.dataset.ghost) run(n, "normal").onfinish = function () { this.cancel(); }; });
  m.removedNodes.forEach((n) => { if (!isModal(n) || n.dataset.ghost || n.isConnected) return; n.dataset.ghost = "1"; n.style.pointerEvents = "none";
    document.body.appendChild(n); run(n, "reverse").onfinish = () => n.remove(); });
})).observe(document.body, { childList: true });
// Articolele noi se scriu doar de pe calculator.
addEventListener("click", (e) => { if (matchMedia("(max-width: 820px)").matches && e.target.closest?.("#newPostBtn")) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
// Căutarea de pe telefon crește exact din butonul apăsat și se strânge înapoi în el.
document.addEventListener("click", (e) => { const b = e.target.closest?.(".ns-mobile"); if (!b) return; const r = b.getBoundingClientRect(), s = document.documentElement.style;
  s.setProperty("--sl", r.left - 8 + "px"); s.setProperty("--sr", innerWidth - 8 - r.right + "px"); s.setProperty("--st", r.top - 9 + "px"); s.setProperty("--sb", 57 - r.bottom + "px"); }, true);
