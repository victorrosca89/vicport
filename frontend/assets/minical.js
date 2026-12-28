// Calendarul mic de pe pagina principală: evenimentele reale ale contului.
import { onAuthChange, getIdToken } from "./firebase.js?v=102";
const root = document.getElementById("minical"), today = new Date();
let month = new Date(today.getFullYear(), today.getMonth(), 1), items = [], note = "Se încarcă…";
const add = (parent, tag, text = "", cls = "") => { const e = parent.appendChild(document.createElement(tag)); e.textContent = text; e.className = cls; return e; };
function draw() {
  root.textContent = "";
  const head = add(root, "header");
  const move = (n, text, label) => { const b = add(head, "button", text); b.type = "button"; b.setAttribute("aria-label", label);
    b.onclick = () => { month = new Date(month.getFullYear(), month.getMonth() + n, 1); draw(); }; };
  move(-1, "‹", "Luna anterioară"); add(head, "h2", month.toLocaleDateString("ro-RO", { month: "long", year: "numeric" })); move(1, "›", "Luna următoare");
  const grid = add(root, "div", "", "mc-grid");
  ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"].forEach((d) => add(grid, "b", d));
  const y = month.getFullYear(), m = month.getMonth();
  for (let i = 0; i < (month.getDay() + 6) % 7; i++) add(grid, "span");
  for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
    const day = new Date(y, m, n).toDateString(), has = items.some((x) => new Date(x.start).toDateString() === day);
    const cell = add(grid, "span", String(n), (day === today.toDateString() ? "today " : "") + (has ? "has" : ""));
    if (has) cell.setAttribute("aria-label", `${n}, are evenimente`);
  }
  const from = new Date(today.toDateString());
  const next = items.filter((x) => new Date(x.start) >= from).slice(0, 3);
  for (const x of next) add(root, "p", new Date(x.start).toLocaleString("ro-RO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + "  " + x.title);
  if (!next.length) add(root, "p", note || "Niciun eveniment viitor.");
  add(root, "a", "Deschide calendarul", "btn btn-dark").href = "calendar.html";
}
draw();
onAuthChange(async (user) => {
  items = [];
  if (!user) { note = "Autentifică-te ca să vezi evenimentele."; return draw(); }
  try {
    const r = await fetch(window.VICPORT_API_BASE + "/api/calendar", { headers: { Authorization: "Bearer " + (await getIdToken()) } });
    if (!r.ok) throw new Error();
    items = (await r.json()).items.sort((a, b) => new Date(a.start) - new Date(b.start)); note = "";
  } catch { note = "Evenimentele nu s-au putut încărca. Reîncarcă pagina."; }
  draw();
});
