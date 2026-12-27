(() => {
const root = document.getElementById("vpDemo"); if (!root) return;
const stage = root.querySelector(".dm-stage"), acts = root.querySelector(".dm-acts"), C = ["#3978B9", "#E5B630", "#E85B3F"];
const scenes = [
  ["Feed", "index.html", 1, ["Postare nouă cu imagini", "Video din proiect", "Comentarii și aprecieri"]],
  ["Calendar", "calendar.html", 4, ["Lun", "Mar: ședință", "Mie", "Joi: eveniment", "Vin", "Sâm: termen", "Dum", "Accept sau refuz"]],
  ["Chat", "chat.html", 2, ["Conversații", "Salut! Ai văzut fișierul?", "Grupuri și sondaje", "Da, îl deschid acum."]],
  ["Apel", "apel.html", 2, ["Participant 1", "Participant 2", "Microfon și cameră", "Durata apelului"]],
  ["Studio", "studio.html", 3, ["Documente", "Formatare", "Salvare automată", "Fișiere recente", "Export", "Publicare"]],
  ["Și multe altele", "", 3, ["Grupuri", "Salvate", "Fișiere", "Inbox", "Profil", "Setări"]]];
let timer, at = 0;
const el = (tag, cls, text, parent) => { const e = document.createElement(tag); e.className = cls || ""; e.textContent = text || ""; parent?.append(e); return e; };
const button = (text, fn, dark) => { const b = el("button", "btn " + (dark ? "btn-dark" : "btn-ghost"), text, acts); b.type = "button"; b.onclick = fn; };
function show(i) {
  clearTimeout(timer); at = i; acts.textContent = ""; stage.textContent = "";
  if (i >= scenes.length) { el("div", "dm-scene", "Totul într-un singur loc: VicPort.", stage); return button("Reia demo", gather, true); }
  const [name, url, cols, items] = scenes[i], box = el("div", "dm-scene", "", stage);
  el("h3", "", name, box);
  const grid = el("div", "dm-grid", "", box); grid.style.setProperty("--n", cols);
  items.forEach((t, k) => { const s = el("span", "", t, grid); s.style.setProperty("--i", k); s.style.setProperty("--c", C[k % 3]); });
  timer = setTimeout(() => { el("i", "", "", el("div", "dm-bar", "", box));
    if (url) button("Deschide pagina", () => window.open(url, "_blank", "noopener"));
    button("Continuă", () => show(at + 1), true);
    timer = setTimeout(() => show(at + 1), 3500); }, 1400);
}
function gather() {
  clearTimeout(timer); acts.textContent = ""; stage.textContent = "";
  const names = ["Postări", "Mesaje", "Evenimente", "Apeluri", "Documente", "Fișiere", "Grupuri", "Notificări", "Fotografii", "Video", "Sondaje", "Profil"];
  const bits = names.map((n, i) => { const b = el("span", "dm-bit", n, stage), a = i / names.length * 6.283;
    b.style.setProperty("--c", C[i % 3]); b.style.transform = `translate(${Math.cos(a) * stage.clientWidth * .36}px, ${Math.sin(a) * 140}px) rotate(${(i % 5 - 2) * 9}deg)`; return b; });
  timer = setTimeout(() => { bits.forEach((b) => { b.style.transform = "scale(.1)"; b.style.opacity = 0; });
    const logo = el("img", "dm-logo", "", stage); logo.src = "assets/logo-256.png"; logo.alt = "VicPort";
    timer = setTimeout(() => show(0), 2800); }, 900);
}
button("Pornește demo", gather, true);
el("div", "", "Vezi cum totul se adună într-un singur loc.", stage);
})();
