// Formatare în descriere: **bold**, *italic*, __subliniat__, culoare, buton, aliniere și --- pentru linie.
const TAG = /\[(\/?)(b|i|u|left|center|right|color|size|button)(?:=([^\]\n]*))?\]/gi;
const SIZES = { 2: ".85em", 3: "1em", 5: "1.35em", 6: "1.75em" };
window.vpRich = (safe) => { // primește text deja trecut prin escapeHtml; marcajele greșite nu se afișează niciodată
  const open = [];
  const start = (tag, v = "") => {
    if (/^(b|i|u)$/.test(tag)) return [`<${tag}>`, `</${tag}>`];
    if (/^(left|center|right)$/.test(tag)) return [`<div style="text-align:${tag}">`, "</div>"];
    if (tag === "color" && /^#[0-9a-f]{6}$/i.test(v)) return [`<span style="color:${v}">`, "</span>"];
    if (tag === "size" && SIZES[v]) return [`<span data-size="${v}" style="font-size:${SIZES[v]}">`, "</span>"];
    const [url, bg, fg] = v.split("|");
    if (tag === "button" && /^https?:\/\/[^\s"<>]+$/.test(url) && /^#[0-9a-f]{6}$/i.test(bg) && /^#[0-9a-f]{6}$/i.test(fg))
      return [`<a class="rich-btn" href="${url}" target="_blank" rel="noopener" style="background-color:${bg};color:${fg}">`, "</a>"];
    return ["", ""];
  };
  let out = safe.replace(/\[poll:\s*([^\]\n]+)\]/gi, '<div class="vp-poll" data-poll="$1"></div>').replace(/\r/g, "").replace(/^((?:\[[^\]\n]*\])*)[ \t]*---[ \t]*(?=\[|$)/gm, "$1\u0001")
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s()"<>]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(TAG, (m, end, tag, v) => {
      tag = tag.toLowerCase();
      if (!end) { const [a, z] = start(tag, v); open.push({ tag, z }); return a; }
      const at = open.map((o) => o.tag).lastIndexOf(tag);
      return at < 0 ? "" : open.splice(at).reverse().map((o) => o.z).join("");
    });
  out += open.reverse().map((o) => o.z).join("");
  return out.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/__(.+?)__/g, "<u>$1</u>")
    .replace(/(^|\s)(https?:\/\/[^\s<]+[^\s<.,!?)])/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>')
    .replace(/\u0001/g, "<hr>").replace(/\n?(<hr>|<\/div>)\n?/g, "$1").replace(/\n(<div )/g, "$1").replace(/\n{3,}/g, "\n\n");
};
window.vpPlain = (t) => t.replace(/\[poll:[^\]\n]*\]/gi, "📊 Sondaj").replace(TAG, "").replace(/\[([^\]\n]+)\]\(https?:[^)\s]+\)/g, "$1").replace(/---|\*\*|__/g, "").trim();

// Editor ca în Word: se vede direct formatarea; în textarea (ascunsă) se păstrează textul de salvat.
(() => {
  const esc = (v) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const hex = (c) => !c ? "" : c[0] === "#" ? c : "#" + (c.match(/\d+/g) || []).slice(0, 3).map((n) => (+n).toString(16).padStart(2, "0")).join("");
  const wrap = (x, a, z) => x.split("\n").map((l) => (l ? a + l + z : l)).join("\n"); // marcajele nu trec peste rânduri
  const read = (n) => {
    if (n.nodeType === 3) return n.data.replace(/\u00a0/g, " ");
    const tag = n.tagName;
    if (tag === "BR") return n.nextSibling ? "\n" : "";
    if (tag === "HR") return "\n---\n";
    if (tag === "IMG") return n.alt;
    if (n.matches("a.rich-btn")) return `[button=${n.getAttribute("href")}|${hex(n.style.backgroundColor)}|${hex(n.style.color)}]${n.textContent}[/button]`;
    let x = [...n.childNodes].map(read).join("");
    const st = n.style, color = hex(n.getAttribute("color") || st.color);
    if (tag === "B" || tag === "STRONG" || st.fontWeight === "bold") x = wrap(x, "[b]", "[/b]");
    if (tag === "I" || tag === "EM" || st.fontStyle === "italic") x = wrap(x, "[i]", "[/i]");
    if (tag === "U" || st.textDecorationLine === "underline") x = wrap(x, "[u]", "[/u]");
    if (color) x = `[color=${color}]${x}[/color]`;
    const size = n.getAttribute("size") || n.dataset.size;
    if (size) x = wrap(x, `[size=${size}]`, "[/size]");
    if (tag === "A") x = `[${x}](${n.getAttribute("href")})`;
    const align = st.textAlign || n.getAttribute("align");
    if (["left", "center", "right"].includes(align)) x = `[${align}]${x.replace(/\n$/, "")}[/${align}]`;
    if ((tag === "DIV" || tag === "P") && n.previousSibling) x = "\n" + x;
    return x;
  };
  function build(t) {
    t.dataset.rich = "1"; t.hidden = true; t.style.display = "none";
    const ed = document.createElement("div"); ed.className = "rich-ed"; ed.contentEditable = "true"; ed.setAttribute("role", "textbox"); ed.setAttribute("aria-multiline", "true"); ed.setAttribute("aria-label", "Conținut"); ed.dataset.hint = "Scrie articolul aici…";
    const html = window.vpRich(esc(t.value)); ed.innerHTML = window.vpEmoHTML ? window.vpEmoHTML(html) : html;
    ed.querySelectorAll(".rich-btn").forEach((a) => (a.contentEditable = "false"));
    const bar = document.createElement("div"); bar.className = "rich-bar"; t.after(ed, bar);
    let range = null;
    const sync = () => { t.value = [...ed.childNodes].map(read).join(""); t.dispatchEvent(new Event("input", { bubbles: true })); };
    ed.addEventListener("input", sync);
    ed.addEventListener("paste", (e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); });
    ed.addEventListener("click", (e) => e.target.closest("a") && e.preventDefault());
    const keep = () => { const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); };
    document.addEventListener("selectionchange", keep);
    const run = (cmd, value) => { ed.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); }
      document.execCommand("styleWithCSS", false, false); document.execCommand(cmd, false, value); keep(); sync(); };
    const group = () => bar.appendChild(document.createElement("span"));
    const add = (g, label, title, fn) => { const b = g.appendChild(document.createElement("button")); b.type = "button"; b.innerHTML = label; b.title = title; b.setAttribute("aria-label", title); b.onmousedown = (e) => e.preventDefault(); b.onclick = fn; };
    const color = (g, value, label) => { const l = g.appendChild(document.createElement("label")), c = document.createElement("input"); c.type = "color"; c.value = value; l.append(c, label); return c; };
    const lines = (d) => `<svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" stroke-width="1.6"><path d="${d}"/></svg>`;
    let g = group(); add(g, "<b>B</b>", "Bold", () => run("bold")); add(g, "<i>I</i>", "Italic", () => run("italic")); add(g, "<u>U</u>", "Subliniat", () => run("underline"));
    g = group(); const size = g.appendChild(document.createElement("select")); size.setAttribute("aria-label", "Mărimea textului");
    [["", "Mărime"], [2, "Mic"], [3, "Normal"], [5, "Mare"], [6, "Titlu"]].forEach(([v, l]) => size.add(new Option(l, v)));
    size.onchange = () => { if (size.value) run("fontSize", size.value); size.selectedIndex = 0; };
    g = group(); const ink = color(g, "#2f6db0", "Culoare text"); ink.onchange = () => run("foreColor", ink.value); add(g, "A", "Aplică aceeași culoare", () => run("foreColor", ink.value));
    g = group(); add(g, lines("M2 3h12M2 8h8M2 13h11"), "Stânga", () => run("justifyLeft")); add(g, lines("M2 3h12M4 8h8M3 13h10"), "Mijloc", () => run("justifyCenter")); add(g, lines("M2 3h12M6 8h8M3 13h11"), "Dreapta", () => run("justifyRight")); add(g, "Linie", "Linie de despărțire", () => run("insertHorizontalRule"));
    g = group(); const bg = color(g, "#24272d", "Fundal"), fg = color(g, "#ffffff", "Scris");
    add(g, "Buton", "Buton cu link", () => { const label = prompt("Textul butonului", String(range || "")), url = label && prompt("Linkul", "https://");
      if (url && /^https?:\/\/[^|\]\s"]+$/.test(url)) run("insertHTML", `<a class="rich-btn" contenteditable="false" href="${esc(url)}" style="background-color:${bg.value};color:${fg.value}">${esc(label)}</a>&nbsp;`); });
    add(group(), "Sondaj", "Adaugă sondaj", () => { const q = prompt("Întrebarea sondajului"), o = q && prompt("Variantele, separate prin virgulă", "Da, Nu");
      const list = String(o || "").split(",").map((x) => x.replace(/[|\[\]]/g, "").trim()).filter(Boolean).slice(0, 10);
      if (list.length > 1) run("insertText", `[poll: ${q.replace(/[|\[\]]/g, "")} | ${list.join(" | ")}]`); });
    add(group(), '<img src="assets/emoji/1f913.png" width="22" height="22" alt="">', "Emoji", (e) => { e.stopPropagation(); ed.focus(); window.vpEmoji?.(); });
  }
  // zonă de tragere cu previzualizare pentru copertă și fișiere
  function zone(inp) {
    inp.dataset.zone = "1";
    const box = document.createElement("div"); box.className = "drop"; inp.before(box);
    const tip = box.appendChild(document.createElement("p")); tip.textContent = inp.multiple ? "Trage fișierele aici sau apasă ca să alegi" : "Trage imaginea aici sau apasă ca să alegi";
    const list = box.appendChild(document.createElement("div")); list.className = "drop-list"; inp.hidden = true; inp.style.display = "none"; box.append(inp);
    const set = (files, edited) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); inp.files = dt.files; if (edited) inp.dataset.edited = "1"; inp.dispatchEvent(new Event("change", { bubbles: true })); };
    const draw = () => { list.querySelectorAll("[src]").forEach((m) => URL.revokeObjectURL(m.src)); list.textContent = "";
      [...inp.files].forEach((f, i) => { const item = list.appendChild(document.createElement("figure")), kind = f.type.split("/")[0];
        const media = item.appendChild(document.createElement(kind === "image" ? "img" : kind === "video" ? "video" : "b"));
        if (kind === "image" || kind === "video") media.src = URL.createObjectURL(f); else media.textContent = (f.name.split(".").pop() || "?").toUpperCase().slice(0, 5);
        item.appendChild(document.createElement("figcaption")).textContent = f.name;
        const x = item.appendChild(document.createElement("button")); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "Scoate " + f.name);
        x.onclick = (e) => { e.stopPropagation(); set([...inp.files].filter((_, j) => j !== i), true); }; }); };
    inp.addEventListener("change", draw);
    box.addEventListener("click", (e) => { if (e.target !== inp && !e.target.closest("button, video")) inp.click(); });
    inp.addEventListener("click", (e) => e.stopPropagation());
    box.addEventListener("dragover", (e) => { e.preventDefault(); box.classList.add("over"); });
    box.addEventListener("dragleave", () => box.classList.remove("over"));
    box.addEventListener("drop", (e) => { e.preventDefault(); box.classList.remove("over");
      const files = [...e.dataTransfer.files].filter((f) => inp.multiple || f.type.startsWith("image/"));
      if (files.length) set(inp.multiple ? [...inp.files, ...files] : [files[0]]); });
  }
  const scan = () => { document.querySelectorAll("textarea:not([data-rich])").forEach((t) => /desc|content/i.test(t.id + t.dataset.testid) && build(t));
    document.querySelectorAll("#pCover:not([data-zone]), #pAttachments:not([data-zone])").forEach(zone); };
  document.addEventListener("DOMContentLoaded", () => { new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); scan(); });
})();

// Fereastra de articol se închide doar din butoanele ei, nu la un clic pe lângă sau cu Escape.
addEventListener("click", (e) => { if (e.target.matches?.(".modal-backdrop") && e.target.querySelector("#pDesc")) e.stopImmediatePropagation(); }, true);
addEventListener("keydown", (e) => { if (e.key === "Escape" && document.getElementById("pDesc")) e.stopImmediatePropagation(); }, true);
document.addEventListener("selectionchange", () => ["bold", "italic", "underline", "justifyLeft", "justifyCenter", "justifyRight"].forEach((cmd, i) => {
  const label = ["Bold", "Italic", "Subliniat", "Stânga", "Mijloc", "Dreapta"][i];
  document.querySelector(`.rich-bar [aria-label="${label}"]`)?.classList.toggle("on", document.queryCommandState(cmd)); }));
