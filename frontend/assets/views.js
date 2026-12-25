// Feed: Listă / Plăci / Galerie. Se ține minte în browser și, cu cont, în Firebase.
const grid = document.getElementById("feedGrid"), api = async () => (await import("./api.js?v=20261223d")).Api;
const fab = document.createElement("div"); fab.className = "view-fab";
const toggle = document.createElement("button"); toggle.type = "button"; toggle.setAttribute("aria-label", "Mod de afișare");
toggle.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="2.5" y="3.5" width="19" height="17" rx="3.5" stroke="currentColor" stroke-width="1.8"/><rect x="5.5" y="6.5" width="6.5" height="11" rx="1.5" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5"/><rect x="14.5" y="6.5" width="4" height="4" rx="1.2" fill="currentColor"/><rect x="14.5" y="12.5" width="4" height="1.8" rx="0.9" fill="currentColor"/><rect x="14.5" y="15.7" width="4" height="1.8" rx="0.9" fill="currentColor"/></svg>`;
const bar = document.createElement("div"); bar.className = "view-menu"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Mod de afișare");
let chosen = false;
const apply = (v) => { grid.dataset.view = v; bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v)); try { localStorage.setItem("vp-view", v); } catch {} };
[["list", "List"], ["tiles", "Tiles"], ["gallery", "Gallery"]].forEach(([v, label]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.v = v; b.textContent = label; bar.appendChild(b);
  b.onclick = async () => { chosen = true; apply(v); try { await (await api()).setPrefs({ feedView: v }); } catch {} }; });
fab.append(toggle, bar); grid.before(fab);
const icons = { list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", tiles: "M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z", gallery: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15.5 8.5h.01" };
bar.querySelectorAll("button").forEach((b) => b.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[b.dataset.v]}"/></svg>`));
const menu = (on) => { bar.classList.toggle("open", on); toggle.setAttribute("aria-expanded", on); };
toggle.onclick = () => menu(!bar.classList.contains("open"));
document.addEventListener("click", (e) => { if (!toggle.contains(e.target)) menu(false); });
document.addEventListener("keydown", (e) => e.key === "Escape" && menu(false));
let saved = "tiles"; try { saved = localStorage.getItem("vp-view") || saved; } catch {}
apply(saved);
setTimeout(async () => { try { const p = await (await api()).prefs(); if (p.feedView && !chosen) apply(p.feedView); } catch {} }, 1500);
fab.remove(); // alegerea modului de afișare s-a mutat în Setări
