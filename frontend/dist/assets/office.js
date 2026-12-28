// Deschide, afișează și editează docx, xlsx/csv, pptx și text. Bibliotecile se încarcă doar la nevoie.
const CDN = { zip: "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm", xlsx: "https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs",
  mammoth: "https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js", pptx: "https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js" };
const script = (src, name) => window[name] ? Promise.resolve(window[name]) : new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = () => ok(window[name]); s.onerror = () => no(new Error("Biblioteca nu s-a putut încărca.")); document.head.append(s); });
const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; parent?.appendChild(e); return e; };
const btn = (bar, label, fn) => { const b = el("button", "", bar, label); b.type = "button"; b.onmousedown = (e) => e.preventDefault(); b.onclick = fn; return b; };
const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");
export const cleanHtml = (html) => { const d = new DOMParser().parseFromString(html, "text/html");
  d.querySelectorAll("script,style,iframe,object,embed,form,meta,link,base,svg").forEach((n) => n.remove());
  d.querySelectorAll("*").forEach((n) => [...n.attributes].forEach((a) => { if (/^on/i.test(a.name) || (/^(href|src)$/i.test(a.name) && !/^(https?:|mailto:|#|data:image\/)/i.test(a.value.trim()))) n.removeAttribute(a.name); }));
  return d.body.innerHTML; };

// ---------- text ----------
function text(box, bar, str, edit) {
  const t = el("textarea", "of-text", box); t.value = str; t.readOnly = !edit; t.spellcheck = false;
  const count = el("small", "of-count", box); const upd = () => (count.textContent = `${t.value.split(/\s+/).filter(Boolean).length} cuvinte · ${t.value.length} caractere`); t.oninput = upd; upd();
  const sel = (fn) => () => { const a = t.selectionStart, b = t.selectionEnd || t.value.length; t.setRangeText(fn(t.value.slice(a, b)), a, b, "select"); upd(); };
  if (edit) { btn(bar, "MAJUSCULE", sel((s) => s.toUpperCase())); btn(bar, "minuscule", sel((s) => s.toLowerCase())); btn(bar, "Sortează rândurile", sel((s) => s.split("\n").sort((a, b) => a.localeCompare(b, "ro")).join("\n")));
    btn(bar, "Înlocuiește", () => { const f = prompt("Caută"); if (!f) return; const r = prompt("Înlocuiește cu", ""); if (r !== null) { t.value = t.value.split(f).join(r); upd(); } }); btn(bar, "Încadrare text", () => t.classList.toggle("nowrap")); }
  return async () => new Blob([t.value], { type: "text/plain;charset=utf-8" });
}

// ---------- Word ----------
async function word(box, bar, data, edit) {
  const page = el("div", "of-page", box); page.contentEditable = edit; 
  const kept = data ? (await (await import(CDN.zip)).default.loadAsync(data)).file("vicport/page.json") : null, saved = kept ? JSON.parse(await kept.async("string")) : null;
  page.innerHTML = saved ? cleanHtml(saved.h) : data ? cleanHtml((await (await script(CDN.mammoth, "mammoth")).convertToHtml({ arrayBuffer: data })).value) : "<p><br></p>";
  let range = null, land = !!saved?.l, margin = saved?.m || 1440;
  page.classList.toggle("land", land); if (saved) page.style.padding = margin / 1440 * 64 + "px";
  document.addEventListener("selectionchange", () => { const s = getSelection(); if (s.rangeCount && page.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); });
  const focus = () => { page.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } };
  const changed = () => page.dispatchEvent(new Event("input", { bubbles: true }));
  const run = (c, v) => { focus(); document.execCommand(c, false, v); };
  const span = (prop, v) => { focus(); document.execCommand("styleWithCSS", false, false); document.execCommand("fontSize", false, "7");
    page.querySelectorAll('font[size="7"]').forEach((f) => { const n = el("span"); n.style[prop] = v; n.append(...f.childNodes); n.querySelectorAll("*").forEach((c) => (c.style[prop] = "")); f.replaceWith(n); }); changed(); };
  const blocks = (fn) => { focus(); if (!range) return; [...page.querySelectorAll("p,h1,h2,h3,h4,h5,h6,li,div,blockquote,pre")].filter((n) => range.intersectsNode(n)).forEach(fn); changed(); };
  if (edit) {
    const tabs = el("div", "of-ribbon-tabs", bar), panels = [];
    const panel = (name) => { const p = el("div", "of-panel", bar), t = btn(tabs, name, () => panels.forEach(([a, b]) => { a.classList.toggle("on", a === t); b.hidden = b !== p; })); p.hidden = panels.length > 0; t.classList.toggle("on", !p.hidden); panels.push([t, p]); return p; };
    const cmds = (p, list) => list.forEach(([l, c]) => btn(p, l, () => run(c)));
    const pick = (p, title, opts, fn) => { const s = el("select", "", p); s.setAttribute("aria-label", title); s.add(new Option(title, "")); opts.forEach((o) => { const [v, l] = [].concat(o); s.add(new Option(l ?? v, v)); }); s.onchange = () => { if (s.value) fn(s.value); s.selectedIndex = 0; }; };
    let p = panel("Acasă");
    cmds(p, [["↶ Anulează", "undo"], ["↷ Refă", "redo"], ["B", "bold"], ["I", "italic"], ["U", "underline"], ["S", "strikeThrough"], ["x²", "superscript"], ["x₂", "subscript"]]);
    pick(p, "Font", ["Calibri", "Cambria", "Arial", "Arial Black", "Verdana", "Tahoma", "Trebuchet MS", "Segoe UI", "Candara", "Corbel", "Century Gothic", "Franklin Gothic Medium", "Impact", "Times New Roman", "Georgia", "Garamond", "Constantia", "Book Antiqua", "Palatino Linotype", "Bookman Old Style", "Courier New", "Consolas", "Lucida Console", "Comic Sans MS"], (v) => span("fontFamily", v));
    pick(p, "Mărime", [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 48, 56, 64, 72, 96], (v) => span("fontSize", v + "pt"));
    [["A+", 2], ["A−", -2]].forEach(([l, d]) => btn(p, l, () => { if (!range) return; const n = range.startContainer, e = n.nodeType === 3 ? n.parentElement : n; span("fontSize", Math.max(8, Math.round(parseFloat(getComputedStyle(e).fontSize) * .75) + d) + "pt"); }));
    [["Culoare", "foreColor", "#24558c"], ["Marcator", "hiliteColor", "#fff29a"]].forEach(([l, c, v]) => { const w = el("label", "", p, l), i = el("input", "", w); i.type = "color"; i.value = v; i.onchange = () => run(c, i.value); });
    btn(p, "MAJUSCULE", () => span("textTransform", "uppercase")); btn(p, "Majuscule mici", () => span("fontVariant", "small-caps")); btn(p, "Umbră", () => span("textShadow", "1px 1px 2px #888"));
    pick(p, "Spațiere litere", [["-0.5pt", "Strânsă"], ["0pt", "Normală"], ["1pt", "Rară"], ["3pt", "Foarte rară"]], (v) => span("letterSpacing", v));
    cmds(p, [["Curăță format", "removeFormat"]]);
    p = panel("Paragraf");
    pick(p, "Stil", [["p", "Paragraf"], ["h1", "Titlu 1"], ["h2", "Titlu 2"], ["h3", "Titlu 3"], ["h4", "Titlu 4"], ["h5", "Titlu 5"], ["h6", "Titlu 6"], ["blockquote", "Citat"], ["pre", "Cod"]], (v) => run("formatBlock", v));
    cmds(p, [["Stânga", "justifyLeft"], ["Centru", "justifyCenter"], ["Dreapta", "justifyRight"], ["Justificat", "justifyFull"], ["• Listă", "insertUnorderedList"], ["1. Listă", "insertOrderedList"], ["Indent +", "indent"], ["Indent −", "outdent"]]);
    pick(p, "Interlinie", ["1", "1.15", "1.5", "2", "2.5", "3"], (v) => blocks((n) => (n.style.lineHeight = v)));
    pick(p, "Spațiu după", [["0pt", "0"], ["6pt", "6 pt"], ["12pt", "12 pt"], ["24pt", "24 pt"]], (v) => blocks((n) => (n.style.marginBottom = v)));
    p = panel("Inserare");
    btn(p, "Imagine", () => { const f = el("input"); f.type = "file"; f.accept = "image/png,image/jpeg,image/gif"; f.multiple = true; f.onchange = async () => { for (const file of f.files) { const src = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); }); run("insertHTML", `<img src="${src}" alt="" style="width:60%"><p><br></p>`); } }; f.click(); });
    let img = null; page.addEventListener("click", (e) => { img = e.target.tagName === "IMG" ? e.target : null; page.querySelectorAll("img").forEach((x) => x.classList.toggle("sel", x === img)); });
    pick(p, "Lățime imagine", [["25%", "25%"], ["50%", "50%"], ["75%", "75%"], ["100%", "100%"]], (v) => { if (img) { img.style.width = v; changed(); } });
    btn(p, "Tabel", () => { const [r, c] = (prompt("Rânduri x coloane", "3x3") || "").split(/x/i).map((n) => Math.min(30, +n || 0)); if (r && c) run("insertHTML", `<table>${("<tr>" + "<td><br></td>".repeat(c) + "</tr>").repeat(r)}</table><p><br></p>`); });
    btn(p, "Link", () => { const u = prompt("Adresa", "https://"); if (/^https?:\/\//.test(u || "")) run("createLink", u); });
    cmds(p, [["Linie", "insertHorizontalRule"]]);
    btn(p, "Pagină nouă", () => run("insertHTML", '<hr class="pb"><p><br></p>'));
    btn(p, "Data", () => run("insertText", new Date().toLocaleDateString("ro-RO", { dateStyle: "long" })));
    pick(p, "Simbol", [..."©®™€£§¶•…—–°±×÷≠≤≥∞√∑πΔΩ←→↑↓✓✗★"], (v) => run("insertText", v));
    p = panel("Pagină");
    pick(p, "Orientare", [["p", "Portret"], ["l", "Vedere"]], (v) => { land = v === "l"; page.classList.toggle("land", land); });
    pick(p, "Margini", [["720", "Înguste"], ["1440", "Normale"], ["2160", "Late"]], (v) => { margin = +v; page.style.padding = v / 1440 * 64 + "px"; });
    btn(p, "Caută și înlocuiește", () => { const a = prompt("Caută"); if (!a) return; const b = prompt("Înlocuiește cu", ""); if (b === null) return; const w = document.createTreeWalker(page, 4); for (let n; (n = w.nextNode()); ) n.data = n.data.split(a).join(b); changed(); });
    btn(p, "Numără cuvintele", () => alert(`${page.innerText.split(/\s+/).filter(Boolean).length} cuvinte, ${page.innerText.length} caractere`));
    btn(p, "Printează", () => print());
  }
  const media = [];
  const paragraphs = () => {
    media.length = 0;
    const size = { 1: 16, 2: 20, 3: 22, 4: 28, 5: 36, 6: 48, 7: 72 }, head = { H1: 40, H2: 32, H3: 26, H4: 24, H5: 22, H6: 20 };
    const runs = (n, f) => { if (n.nodeType === 3) return n.data ? `<w:r><w:rPr>${f.font ? `<w:rFonts w:ascii="${f.font}" w:hAnsi="${f.font}" w:cs="${f.font}"/>` : ""}${f.b ? "<w:b/>" : ""}${f.i ? "<w:i/>" : ""}${f.caps ? "<w:caps/>" : ""}${f.small ? "<w:smallCaps/>" : ""}${f.s ? "<w:strike/>" : ""}${f.sh ? "<w:shadow/>" : ""}${f.c ? `<w:color w:val="${f.c}"/>` : ""}${f.ls ? `<w:spacing w:val="${f.ls}"/>` : ""}${f.sz ? `<w:sz w:val="${f.sz}"/>` : ""}${f.u ? '<w:u w:val="single"/>' : ""}${f.bg ? `<w:shd w:val="clear" w:fill="${f.bg}"/>` : ""}${f.v ? `<w:vertAlign w:val="${f.v}"/>` : ""}</w:rPr><w:t xml:space="preserve">${xml(n.data)}</w:t></w:r>` : "";
      if (n.tagName === "BR") return "<w:r><w:br/></w:r>";
      if (n.tagName === "IMG") { const m = n.src.match(/^data:image\/(png|jpe?g|gif);base64,(.+)$/); if (!m) return "";
        const id = media.push({ ext: m[1].replace("jpg", "jpeg"), data: m[2] }), w = Math.min(600, n.clientWidth || n.naturalWidth || 300), h = Math.round(w * ((n.naturalHeight / n.naturalWidth) || .75)), ext = `cx="${Math.round(w * 9525)}" cy="${h * 9525}"`;
        return `<w:r><w:drawing><wp:inline><wp:extent ${ext}/><wp:docPr id="${id}" name="img${id}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="img${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${ext}/></a:xfrm><a:prstGeom prst="rect"/></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`; }
      const g = { ...f }, t = n.tagName, st = n.style, hex = (c) => c?.startsWith("#") ? c.slice(1) : (c?.match(/\d+/g) || []).slice(0, 3).map((x) => (+x).toString(16).padStart(2, "0")).join("");
      if (/^(B|STRONG|TH)$/.test(t)) g.b = 1; if (/^(I|EM)$/.test(t)) g.i = 1; if (t === "U" || t === "A") g.u = 1; if (/^(S|STRIKE|DEL)$/.test(t)) g.s = 1; if (t === "SUP") g.v = "superscript"; if (t === "SUB") g.v = "subscript";
      if (n.color || st.color) g.c = hex(n.color || st.color); if (st.backgroundColor) g.bg = hex(st.backgroundColor); if (n.face) g.font = xml(n.face); if (st.fontFamily) g.font = xml(st.fontFamily.split(",")[0].replace(/"/g, "")); if (st.fontSize.endsWith("pt")) g.sz = Math.round(parseFloat(st.fontSize) * 2);
      if (st.textTransform === "uppercase") g.caps = 1; if (st.fontVariant === "small-caps") g.small = 1; if (st.textShadow) g.sh = 1; if (st.letterSpacing) g.ls = Math.round(parseFloat(st.letterSpacing) * 20); if (st.fontWeight === "bold") g.b = 1; if (st.fontStyle === "italic") g.i = 1; if (n.size && t === "FONT") g.sz = size[n.size];
      return [...n.childNodes].map((c) => runs(c, g)).join(""); };
    const para = (n, prefix = "") => { const t = n.tagName, a = n.style?.textAlign || n.getAttribute?.("align"), jc = a === "justify" ? "both" : a;
      const lh = parseFloat(n.style?.lineHeight), mb = parseFloat(n.style?.marginBottom), sp = (lh ? ` w:line="${Math.round(lh * 240)}" w:lineRule="auto"` : "") + (mb >= 0 ? ` w:after="${mb * 20}"` : ""), pp = (sp ? `<w:spacing${sp}/>` : "") + (t === "BLOCKQUOTE" ? '<w:ind w:left="720"/>' : "") + (jc ? `<w:jc w:val="${jc}"/>` : "");
      return `<w:p>${pp ? `<w:pPr>${pp}</w:pPr>` : ""}${prefix ? `<w:r><w:t xml:space="preserve">${prefix}</w:t></w:r>` : ""}${runs(n, head[t] ? { b: 1, sz: head[t] } : {})}</w:p>`; };
    const block = (n) => { const t = n.tagName;
      if (t === "UL" || t === "OL") return [...n.children].map((li, i) => para(li, t === "UL" ? "•  " : `${i + 1}.  `)).join("");
      if (t === "TABLE") return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => `<w:${s} w:val="single" w:sz="4"/>`).join("")}</w:tblBorders></w:tblPr>${[...n.rows].map((r) => `<w:tr>${[...r.cells].map((c) => `<w:tc><w:tcPr/>${para(c)}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl>`;
      if (t === "HR" && n.classList.contains("pb")) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      if (t === "HR") return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6"/></w:pBdr></w:pPr></w:p>';
      if ((t === "DIV" || t === "BLOCKQUOTE") && n.querySelector("p,div,ul,ol,table")) return [...n.childNodes].map(block).join("");
      return para(n); };
    return [...page.childNodes].map(block).join("");
  };
  return async () => { const Zip = (await import(CDN.zip)).default, z = new Zip(), head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const body = paragraphs(), R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", [pw, ph] = land ? [16838, 11906] : [11906, 16838];
    z.file("[Content_Types].xml", `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="json" ContentType="application/json"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
    z.file("_rels/.rels", `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`);
    z.file("vicport/page.json", JSON.stringify({ h: page.innerHTML, l: land, m: margin }));
    media.forEach((m, i) => z.file(`word/media/img${i + 1}.${m.ext}`, m.data, { base64: true }));
    z.file("word/_rels/document.xml.rels", `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${media.map((m, i) => `<Relationship Id="img${i + 1}" Type="${R}/image" Target="media/img${i + 1}.${m.ext}"/>`).join("")}</Relationships>`);
    z.file("word/document.xml", `${head}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="${pw}" w:h="${ph}"${land ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}"/></w:sectPr></w:body></w:document>`);
    return z.generateAsync({ type: "blob" }); };
}

// ---------- Excel ----------
async function excel(box, bar, data, edit, ext) {
  const X = await import(CDN.xlsx);
  const wb = data ? X.read(ext === "csv" ? new TextDecoder().decode(data) : data, { type: ext === "csv" ? "string" : "array" }) : null;
  const sheets = wb ? wb.SheetNames.map((name) => { const ws = wb.Sheets[name], rows = [];
    if (ws["!ref"]) { const r = X.utils.decode_range(ws["!ref"]); for (let y = 0; y <= r.e.r; y++) { rows[y] = []; for (let x = 0; x <= r.e.c; x++) { const c = ws[X.utils.encode_cell({ r: y, c: x })]; rows[y][x] = c ? (c.f ? "=" + c.f : c.v) : ""; } } }
    return { name, rows }; }) : [{ name: "Foaie1", rows: [] }];
  let s = 0, at = [0, 0];
  const tabs = el("div", "of-tabs", box), fx = el("input", "of-fx", box), wrap = el("div", "of-grid", box); fx.placeholder = "Valoare sau formulă, de ex. =SUM(A1:A5)"; fx.readOnly = !edit;
  const cell = (y, x) => sheets[s].rows[y]?.[x] ?? "";
  const calc = (v, seen = 0) => { if (typeof v !== "string" || v[0] !== "=") return v; if (seen > 20) return "#CICLU";
    const val = (ref) => { const a = X.utils.decode_cell(ref); return Number(calc(cell(a.r, a.c), seen + 1)) || 0; };
    let e = v.slice(1).toUpperCase().replace(/(SUM|AVERAGE|MIN|MAX|COUNT)\(([A-Z]+\d+):([A-Z]+\d+)\)/g, (_, f, a, b) => { const r = X.utils.decode_range(a + ":" + b), n = [];
      for (let y = r.s.r; y <= r.e.r; y++) for (let x = r.s.c; x <= r.e.c; x++) if (cell(y, x) !== "") n.push(Number(calc(cell(y, x), seen + 1)) || 0);
      const sum = n.reduce((p, q) => p + q, 0); return { SUM: sum, AVERAGE: n.length ? sum / n.length : 0, MIN: n.length ? Math.min(...n) : 0, MAX: n.length ? Math.max(...n) : 0, COUNT: n.length }[f]; }).replace(/[A-Z]+\d+/g, val);
    if (!/^[\d+\-*/().\s]+$/.test(e)) return "#FORMULĂ"; try { return Function(`"use strict";return (${e})`)(); } catch { return "#FORMULĂ"; } };
  const put = (y, x, v) => { const rows = sheets[s].rows; while (rows.length <= y) rows.push([]); rows[y][x] = v !== "" && !isNaN(v) && !/^0\d/.test(v) ? Number(v) : v; };
  const draw = () => {
    tabs.textContent = ""; sheets.forEach((sh, i) => { const b = btn(tabs, sh.name, () => { s = i; draw(); }); b.classList.toggle("on", i === s); });
    const rows = sheets[s].rows, H = Math.min(500, Math.max(30, rows.length + 3)), W = Math.min(60, Math.max(10, ...rows.map((r) => (r?.length || 0) + 2)));
    const t = el("table"); const h = t.insertRow(); el("th", "", h); for (let x = 0; x < W; x++) el("th", "", h, X.utils.encode_col(x));
    for (let y = 0; y < H; y++) { const r = t.insertRow(); el("th", "", r, y + 1); for (let x = 0; x < W; x++) { const d = r.insertCell(); d.textContent = calc(cell(y, x)); d.contentEditable = edit;
      d.onfocus = () => { at = [y, x]; fx.value = cell(y, x); d.textContent = cell(y, x); };
      d.oninput = () => put(y, x, d.textContent);
      d.onblur = () => { if (edit && d.textContent !== String(cell(y, x))) put(y, x, d.textContent); d.textContent = calc(cell(y, x)); };
      d.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); d.blur(); t.rows[y + 2]?.cells[x + 1].focus(); } }; } }
    wrap.replaceChildren(t);
  };
  fx.onchange = () => { put(...at, fx.value); draw(); };
  if (edit) { const rows = () => sheets[s].rows;
    btn(bar, "+ Rând", () => { rows().splice(at[0], 0, []); draw(); }); btn(bar, "− Rând", () => { rows().splice(at[0], 1); draw(); });
    btn(bar, "+ Coloană", () => { rows().forEach((r) => r?.splice(at[1], 0, "")); draw(); }); btn(bar, "− Coloană", () => { rows().forEach((r) => r?.splice(at[1], 1)); draw(); });
    const sort = (dir) => { const [head, ...rest] = rows(); rest.sort((a, b) => dir * String(a?.[at[1]] ?? "").localeCompare(String(b?.[at[1]] ?? ""), "ro", { numeric: true })); sheets[s].rows = [head || [], ...rest]; draw(); };
    btn(bar, "Sortează A→Z", () => sort(1)); btn(bar, "Sortează Z→A", () => sort(-1));
    btn(bar, "Sumă coloană", () => { const c = X.utils.encode_col(at[1]); if (at[0]) { put(...at, `=SUM(${c}1:${c}${at[0]})`); draw(); } });
    btn(bar, "+ Foaie", () => { sheets.push({ name: "Foaie" + (sheets.length + 1), rows: [] }); s = sheets.length - 1; draw(); });
    btn(bar, "Redenumește", () => { const n = prompt("Numele foii", sheets[s].name)?.replace(/[\\/?*[\]:]/g, "").slice(0, 31); if (n && !sheets.some((q) => q.name === n)) { sheets[s].name = n; draw(); } });
    btn(bar, "Șterge foaia", () => { if (sheets.length > 1 && confirm("Ștergi foaia?")) { sheets.splice(s, 1); s = 0; draw(); } }); }
  draw();
  return async () => { const out = X.utils.book_new();
    for (const sh of sheets) { const rows = Array.from(sh.rows, (r) => Array.from(r || [], (v) => v ?? "")), ws = X.utils.aoa_to_sheet(rows), keep = s; s = sheets.indexOf(sh);
      rows.forEach((r, y) => r.forEach((v, x) => { if (typeof v === "string" && v[0] === "=") { const c = calc(v); ws[X.utils.encode_cell({ r: y, c: x })] = { t: typeof c === "number" ? "n" : "s", v: c, f: v.slice(1) }; } })); s = keep; X.utils.book_append_sheet(out, ws, sh.name); }
    return new Blob([X.write(out, { type: "array", bookType: ext === "csv" ? "csv" : "xlsx" })]); };
}

// ---------- PowerPoint ----------
async function slides(box, bar, data, edit) {
  let list = [{ title: "Titlu", body: "", bg: "#ffffff", images: [] }];
  if (data) { const z = await (await import(CDN.zip)).default.loadAsync(data), num = (n) => +n.match(/(\d+)\.xml$/)[1];
    list = await Promise.all(Object.keys(z.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b)).map(async (name) => {
      const parse = async (p) => new DOMParser().parseFromString(await z.file(p).async("string"), "application/xml");
      const lines = [...(await parse(name)).getElementsByTagName("a:p")].map((p) => [...p.getElementsByTagName("a:t")].map((t) => t.textContent).join("")).filter(Boolean), images = [];
      const rel = name.replace("slides/", "slides/_rels/") + ".rels";
      if (z.file(rel)) for (const r of (await parse(rel)).getElementsByTagName("Relationship")) { const m = r.getAttribute("Target").match(/media\/[^/]+\.(png|jpe?g|gif)$/i); if (m && z.file("ppt/" + m[0])) images.push(`data:image/${m[1].toLowerCase().replace("jpg", "jpeg")};base64,` + await z.file("ppt/" + m[0]).async("base64")); }
      return { title: lines[0] || "", body: lines.slice(1).join("\n"), bg: "#ffffff", images }; })); }
  let i = 0;
  const strip = el("div", "of-strip", box), stage = el("div", "of-slide", box);
  const draw = () => {
    strip.textContent = ""; list.forEach((sl, n) => { const b = btn(strip, `${n + 1}. ${sl.title || "Fără titlu"}`, () => { i = n; draw(); }); b.classList.toggle("on", n === i); });
    const sl = list[i]; stage.textContent = ""; stage.style.background = sl.bg;
    ["title", "body"].forEach((k) => { const d = el("div", "of-" + k, stage, sl[k]); d.contentEditable = edit ? "plaintext-only" : false; d.oninput = () => (sl[k] = d.innerText); });
    sl.images.forEach((src) => (el("img", "", stage).src = src));
  };
  if (edit) {
    const add = (sl) => { list.splice(++i, 0, sl); draw(); }, move = (d) => { const j = i + d; if (list[j]) { [list[i], list[j]] = [list[j], list[i]]; i = j; draw(); } };
    btn(bar, "+ Diapozitiv", () => add({ title: "Titlu", body: "", bg: list[i].bg, images: [] })); btn(bar, "Duplică", () => add({ ...list[i], images: [...list[i].images] }));
    btn(bar, "Șterge", () => { if (list.length > 1) { list.splice(i, 1); i = Math.max(0, i - 1); draw(); } }); btn(bar, "Mută sus", () => move(-1)); btn(bar, "Mută jos", () => move(1));
    const l = el("label", "", bar, "Fundal"), c = el("input", "", l); c.type = "color"; c.value = "#ffffff"; c.oninput = () => { list[i].bg = c.value; draw(); };
    btn(bar, "Imagine", () => { const f = document.createElement("input"); f.type = "file"; f.accept = "image/png,image/jpeg,image/gif"; f.onchange = () => { const r = new FileReader(); r.onload = () => { list[i].images.push(r.result); draw(); }; r.readAsDataURL(f.files[0]); }; f.click(); });
  }
  btn(bar, "Prezintă", () => { stage.requestFullscreen?.(); stage.tabIndex = 0; stage.focus(); stage.onkeydown = (e) => { if (e.target !== stage) return; i = Math.max(0, Math.min(list.length - 1, i + (e.key === "ArrowLeft" ? -1 : 1))); draw(); }; });
  draw();
  return async () => { const P = await script(CDN.pptx, "PptxGenJS"), deck = new P();
    for (const sl of list) { const page = deck.addSlide(); page.background = { color: sl.bg.slice(1) };
      page.addText(sl.title || " ", { x: .5, y: .3, w: 9, h: 1, fontSize: 32, bold: true }); if (sl.body) page.addText(sl.body, { x: .5, y: 1.5, w: sl.images.length ? 5 : 9, h: 3.8, fontSize: 18, valign: "top" });
      sl.images.forEach((src, n) => page.addImage({ data: src, x: 5.8, y: 1.5 + n * .3, w: 3.6, h: 2.7, sizing: { type: "contain", w: 3.6, h: 2.7 } })); }
    return deck.write({ outputType: "blob" }); };
}

export const TYPES = ["docx", "xlsx", "xls", "csv", "pptx", "txt", "md", "json", "log", "html", "css", "js", "py", "xml"];
export async function openDocument(box, name, data, edit = false) {
  const ext = name.split(".").pop().toLowerCase();
  if (!TYPES.includes(ext)) throw new Error("Tipul ." + ext + " nu poate fi deschis. Fișierele vechi .doc și .ppt trebuie salvate ca .docx și .pptx.");
  box.textContent = ""; box.classList.add("of"); const bar = el("div", "of-bar", box);
  const save = ext === "docx" ? await word(box, bar, data, edit) : ["xlsx", "xls", "csv"].includes(ext) ? await excel(box, bar, data, edit, ext) : ext === "pptx" ? await slides(box, bar, data, edit) : text(box, bar, data ? new TextDecoder().decode(data) : "", edit);
  return { save, ext: ext === "xls" ? "xlsx" : ext };
}
