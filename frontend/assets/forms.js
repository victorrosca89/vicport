import { initFirebase, getIdToken, onAuthChange, loginWithGoogle } from "./firebase.js?v=102";
const API = window.VICPORT_API_BASE || "https://victorrosca89-room89.hf.space", root = document.getElementById("forms");
const id = new URLSearchParams(location.search).get("id"), view = new URLSearchParams(location.search).get("view");
const el = (tag, text, parent = root, attrs = {}) => { const e = Object.assign(document.createElement(tag), attrs); if (text) e.textContent = text; parent.append(e); return e; };
let user;
const LAYOUT = ["section", "title_desc", "image_block", "video_block"];
const src = (fid, name) => `${API}/api/forms/${fid}/asset/${name}`;
const pic = (parent, fid, name, alt = "", className = "pic") => name && el("img", "", parent, { src: src(fid, name), alt, className, loading: "lazy" });
async function api(path, body, method) {
  const headers = { "Content-Type": "application/json" }; if (user) headers.Authorization = "Bearer " + (await getIdToken());
  const r = await fetch(API + path, { method: method || (body ? "POST" : "GET"), headers, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(typeof d.detail === "string" ? d.detail : "Eroare " + r.status), { status: r.status, detail: d.detail }); return d;
}
const login = () => { el("p", "Intră în cont ca să continui."); el("button", "Continuă cu Google", root, { className: "btn btn-dark", onclick: () => loginWithGoogle() }); };
const choices = (q) => (q.type === "scale" || q.type === "rating" ? Array.from({ length: q.size || 5 }, (_, n) => String(n + 1)) : q.options);
const mixed = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const broken = (q, v) => {
  if (!v?.length) return "";
  if (q.type === "checkbox") return q.exact && v.length !== q.exact ? `alege exact ${q.exact}` : q.min && v.length < q.min ? `alege cel puțin ${q.min}` : q.max && v.length > q.max ? `alege cel mult ${q.max}` : "";
  if (q.type !== "short_text" && q.type !== "paragraph") return "";
  const n = [...v].length;
  if (q.minLen && n < q.minLen) return `minimum ${q.minLen} caractere`;
  if (q.maxLen && n > q.maxLen) return `maximum ${q.maxLen} caractere`;
  try { return q.pattern && !new RegExp(`^(?:${q.pattern})$`).test(v) ? "format invalid" : ""; } catch { return ""; }
};
const hint = (q) => (q.type === "checkbox" ? [q.exact && `Alege exact ${q.exact}`, q.min && `Minimum ${q.min}`, q.max && `Maximum ${q.max}`] : [q.minLen && `Minimum ${q.minLen} caractere`, q.maxLen && `Maximum ${q.maxLen} caractere`]).filter(Boolean).join(" · ");
async function fill() {
  const f = await api("/api/forms/" + id); root.style.setProperty("--fc", f.color);
  pic(root, id, f.banner, "", "banner"); el("h1", f.title); el("p", f.description); if (!user) return login();
  const pages = []; let page;
  const newPage = (id) => { page = { id, box: el("div"), read: [] }; pages.push(page); };
  newPage("");
  f.questions.forEach((q) => {
    if (LAYOUT.includes(q.type)) {
      if (q.type === "section") newPage(q.id);
      el("h2", q.label, page.box); pic(page.box, id, q.image, q.label);
      if (q.video) el("iframe", "", page.box, { className: "video", src: "https://www.youtube-nocookie.com/embed/" + q.video, title: q.label || "Video", allowFullscreen: true });
      el("p", q.help, page.box); return;
    }
    const here = page, field = (() => {
    const box = el("fieldset", "", here.box); el("legend", q.label + (q.required ? " *" : ""), box); pic(box, id, q.image); if (hint(q)) el("small", hint(q), box);
    const group = (type, options, name, parent, other, images = [], shuffle = false) => {
      const inputs = options.map((o, n) => { const l = el("label", "", parent), i = el("input", "", l, { type, name, value: o }); l.append(" " + o); pic(l, id, images[n], "", "thumb"); return i; });
      if (shuffle) mixed(inputs).forEach((i) => parent.append(i.parentNode));
      let text; if (other) { const l = el("label", "", parent), i = el("input", "", l, { type, name }); l.append(" Altul: "); text = el("input", "", l, { oninput: () => (i.checked = true) }); inputs.push(i); }
      return () => { const v = inputs.filter((i) => i.checked).map((i) => (text && i === inputs.at(-1) ? text.value.trim() : i.value)).filter(Boolean); return type === "radio" ? v[0] : v; };
    };
    if (q.type === "radio" || q.type === "checkbox") return [q.id, group(q.type, q.options, q.id, box, q.other, q.optionImages, q.shuffle)];
    if (q.type.startsWith("matrix")) {
      const rows = q.rows.map((row, n) => { const line = el("div", "", box); el("b", row, line); return [row, group(q.type === "matrix_radio" ? "radio" : "checkbox", q.options, q.id + n, line)]; });
      return [q.id, () => Object.fromEntries(rows.map(([row, get]) => [row, get()]))];
    }
    if (q.type === "file_upload") {
      let value = ""; const input = el("input", "", box, { type: "file" }), note = el("small", "Maximum 10 MB", box);
      input.onchange = async () => { const data = new FormData(); data.append("file", input.files[0]); note.textContent = "Se încarcă…"; value = "";
        const r = await fetch(`${API}/api/forms/${id}/upload/${q.id}`, { method: "POST", body: data, headers: { Authorization: "Bearer " + (await getIdToken()) } }).catch(() => null);
        if (r?.ok) { value = await r.json(); note.textContent = "Încărcat: " + value.name; } else note.textContent = "Fișierul nu s-a încărcat."; };
      return [q.id, () => value];
    }
    let i; const native = { date: "date", time: "time", datetime: "datetime-local" }[q.type];
    if (["dropdown", "scale", "rating"].includes(q.type)) { i = el("select", "", box); for (const o of ["", ...(q.type === "dropdown" && q.shuffle ? mixed(q.options) : choices(q))]) el("option", o ? (q.type === "rating" ? "★".repeat(o) : o) : "Alege", i, { value: o }); }
    else i = el(q.type === "paragraph" ? "textarea" : "input", "", box, native ? { type: native } : {});
    i.setAttribute("aria-label", q.label); return [q.id, () => i.value];
    })();
    here.read.push({ q, get: field[1] });
  });
  if (pages.length > 1 && !pages[0].box.childElementCount) pages.shift().box.remove();
  if (f.shuffleQuestions) for (const p of pages) {
    const runs = [[]]; for (const node of p.box.children) node.tagName === "FIELDSET" ? runs.at(-1).push(node) : runs.push([]);
    for (const run of runs) if (run.length > 1) { const end = run.at(-1).nextSibling; mixed(run).forEach((node) => p.box.insertBefore(node, end)); }
  }
  const history = []; let cur = 0;
  const msg = el("p", "", root, { role: "alert" }), bar = el("div", "", root, { className: "pager glass" });
  const back = el("button", "Înapoi", bar, { type: "button", className: "btn btn-ghost" }), send = el("button", "", bar, { type: "button", className: "btn fc" });
  const target = () => {
    let next = cur + 1;
    for (const { q, get } of pages[cur].read) {
      if (q.type !== "radio" && q.type !== "dropdown") continue;
      const n = q.options.indexOf(get()), g = n < 0 ? "" : (q.goto || [])[n];
      if (g === "submit") next = pages.length;
      else if (g) { const k = pages.findIndex((p) => p.id === g); if (k > cur) next = k; }
    }
    return next;
  };
  const show = () => { pages.forEach((p, n) => { p.box.hidden = n !== cur; if (n !== cur) p.box.querySelectorAll("iframe").forEach((v) => (v.src = v.src)); }); back.hidden = !history.length; send.textContent = target() >= pages.length ? "Trimite" : "Continuă"; msg.textContent = ""; };
  const empty = (q, v) => !v || (Array.isArray(v) && !v.length) || (q.type.startsWith("matrix") && q.rows.some((r) => !v[r]?.length));
  root.oninput = root.onchange = () => (send.textContent = target() >= pages.length ? "Trimite" : "Continuă");
  back.onclick = () => { cur = history.pop(); show(); scrollTo(0, 0); };
  send.onclick = async () => {
    const miss = pages[cur].read.find(({ q, get }) => q.required && empty(q, get()));
    if (miss) return (msg.textContent = "Răspunde la: " + miss.q.label);
    const wrong = pages[cur].read.find(({ q, get }) => broken(q, get()));
    if (wrong) return (msg.textContent = `${wrong.q.label}: ${broken(wrong.q, wrong.get())}.`);
    const next = target();
    if (next < pages.length) { history.push(cur); cur = next; show(); return scrollTo(0, 0); }
    send.disabled = true;
    const answers = Object.fromEntries([...history, cur].flatMap((n) => pages[n].read).map(({ q, get }) => [q.id, get()]));
    try { await api(`/api/forms/${id}/submit`, { answers }); root.textContent = ""; el("h1", "Răspuns trimis"); el("p", "Mulțumim!"); scoreLink(f); } catch (e) { msg.textContent = e.message; send.disabled = false; }
  };
  show(); scoreLink(f);
}
const scoreLink = (f) => f.quiz && el("a", "Vezi rezultatul meu", root, { className: "btn btn-ghost", href: `forms.html?id=${id}&view=score` });
async function score() {
  if (!user) return login();
  const d = await api(`/api/forms/${id}/score`); el("h1", d.title);
  if (!d.results.length) el("p", "Nu ai trimis niciun răspuns.");
  for (const r of d.results) {
    el("h2", `${r.score} din ${r.max} puncte${r.pending ? ` · ${r.pending} în așteptare` : ""}`);
    for (const i of r.items) { const box = el("fieldset"); el("legend", i.label, box); el("p", "Răspunsul tău: " + ([].concat(i.answer ?? []).map((x) => x?.name || (typeof x === "object" ? JSON.stringify(x) : x)).join(", ") || "—"), box); if (i.correct.length) el("p", "Corect: " + i.correct.join(", "), box); el("p", i.got === null ? "Așteaptă notarea" : `${i.got} / ${i.points} puncte`, box); }
  }
}
const PALETTE = ["#2563EB", "#D9383A", "#16A34A", "#EAB308", "#24272c"];
const kinds = new Map(); let feed;
function chart(parent, key, labels, answers) {
  const count = labels.map((l) => answers.filter((a) => a.includes(l)).length), picks = count.reduce((x, y) => x + y, 0), people = answers.filter((a) => a.length).length;
  const pct = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : 0);
  const pick = el("select", "", parent, { ariaLabel: "Tip grafic" }), area = el("div", "", parent), legend = el("ul", "", parent, { className: "legend" });
  for (const [v, n] of [["bars", "Bare orizontale"], ["donut", "Donut"], ["stack", "Stacked 100%"], ["cols", "Coloane"]]) el("option", n, pick, { value: v });
  pick.value = kinds.get(key) || "bars";
  const paint = () => {
    area.textContent = ""; area.className = "chart " + pick.value;
    if (pick.value === "donut") {
      let from = 0;
      const stops = count.map((n, i) => `${PALETTE[i % 5]} ${from}% ${(from += pct(n, picks))}%`);
      el("div", "", area, { className: "ring" }).style.background = picks ? `conic-gradient(${stops.join(",")}, #8886 0)` : "#8886";
    } else count.forEach((n, i) => {
      const item = el("div", "", area, { className: "item", title: `${labels[i]}: ${n}` }), mark = el("span", "", item);
      mark.style.background = PALETTE[i % 5];
      if (pick.value === "stack") item.style.width = pct(n, picks) + "%";
      else mark.style[pick.value === "cols" ? "height" : "width"] = pct(n, people) + "%";
      if (pick.value !== "stack") el("small", labels[i], item);
    });
  };
  pick.onchange = () => { kinds.set(key, pick.value); paint(); };
  labels.forEach((l, i) => { const li = el("li", "", legend); el("i", "", li).style.background = PALETTE[i % 5]; li.append(`${l}: ${count[i]} · ${pct(count[i], people)}% din respondenți · ${pct(count[i], picks)}% din selecții`); });
  paint();
}
async function watch(rev, changed) {
  feed?.abort(); const ctl = (feed = new AbortController());
  while (!ctl.signal.aborted) {
    try {
      const r = await fetch(`${API}/api/forms/${id}/stream?since=${rev}`, { signal: ctl.signal, headers: { Authorization: "Bearer " + (await getIdToken()) } });
      if (r.status === 401 || r.status === 403) return;
      if (r.ok) for (const reader = r.body.pipeThrough(new TextDecoderStream()).getReader(); ; ) {
        const { value, done } = await reader.read(); if (done) break;
        const hit = [...value.matchAll(/^data: (\d+)/gm)].pop(); if (hit) { rev = Number(hit[1]); changed(); }
      }
    } catch {}
    await new Promise((ok) => setTimeout(ok, 3000));
  }
}
async function results() {
  if (!user) return login();
  let timer; const open = new Set();
  const changed = () => { clearTimeout(timer); if (document.activeElement?.matches("#forms input, #forms select")) timer = setTimeout(changed, 2000); else draw().catch(() => (timer = setTimeout(changed, 5000))); };
  let rev = 0;
  const draw = async () => {
    clearTimeout(timer);
    const data = await api(`/api/forms/${id}/results`), { schema, submissions, grades } = data; rev = data.rev; root.textContent = "";
    el("h1", schema.title); el("p", submissions.length + " răspunsuri · actualizare live"); root.style.setProperty("--fc", schema.color);
    const asked = schema.questions.filter((q) => !LAYOUT.includes(q.type));
    for (const q of asked) {
      const box = el("fieldset"); el("legend", q.label, box);
      const all = submissions.flatMap((s) => s.answers[q.id] || []);
      const given = submissions.map((s) => [].concat(s.answers[q.id] || []));
      if (["radio", "checkbox", "dropdown", "scale", "rating"].includes(q.type)) {
        const known = choices(q), extra = all.filter((v) => !known.includes(v)), labels = extra.length ? [...known, "Altul"] : known;
        if ((q.type === "scale" || q.type === "rating") && all.length) el("p", `Media: ${(all.reduce((t, v) => t + Number(v), 0) / all.length).toFixed(2)} din ${known.length}`, box, { className: "mean" });
        chart(box, q.id, labels, given.map((a) => a.map((v) => (known.includes(v) ? v : "Altul"))));
        if (extra.length) { const other = el("details", "", box); el("summary", `Răspunsuri „Altul” (${extra.length})`, other); extra.forEach((v) => el("p", v, other)); }
      } else if (q.type.startsWith("matrix")) {
        for (const row of q.rows) { el("b", row, box); chart(box, q.id + row, q.options, submissions.map((s) => [].concat(s.answers[q.id]?.[row] || []))); }
      } else if (q.type === "file_upload") all.forEach((v) => el("button", v.name, box, { className: "btn btn-ghost", onclick: async () => {
        const r = await fetch(`${API}/api/forms/${id}/file?key=${encodeURIComponent(v.key)}`, { headers: { Authorization: "Bearer " + (await getIdToken()) } });
        if (r.ok) Object.assign(document.createElement("a"), { href: URL.createObjectURL(await r.blob()), download: v.name }).click(); } }));
      else all.forEach((v) => el("p", v, box));
    }
    const save = (name, text, type) => { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); };
    for (const kind of ["xlsx", "json.gz", "zip"]) el("button", "Descarcă ." + kind, root, { className: "btn btn-ghost", onclick: async (e) => {
      const button = e.target; button.disabled = true;
      const r = await fetch(`${API}/api/forms/${id}/export/${kind}`, { headers: { Authorization: "Bearer " + (await getIdToken()) } }).catch(() => null);
      if (r?.ok) Object.assign(document.createElement("a"), { href: URL.createObjectURL(await r.blob()), download: "raspunsuri." + kind }).click();
      button.disabled = false; button.textContent = r?.ok ? "Descarcă ." + kind : "Exportul ." + kind + " a eșuat. Reîncearcă";
    } });
    const flat = (v) => (v?.name ? v.name : Array.isArray(v) ? v.join("; ") : v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `${k}: ${[].concat(x).join("; ")}`).join(" | ") : v);
    const cell = (v) => { let t = String(v ?? ""); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replaceAll('"', '""') + '"'; };
    el("button", "Descarcă CSV", root, { className: "btn fc", onclick: () => save("raspunsuri.csv", "\ufeff" + [["Data", "Cine", ...asked.map((q) => q.label)], ...submissions.map((s) => [s.submittedAt, s.respondent, ...asked.map((q) => flat(s.answers[q.id]))])].map((r) => r.map(cell).join(",")).join("\n"), "text/csv") });
    el("button", "Descarcă JSON", root, { className: "btn btn-ghost", onclick: () => save("raspunsuri.json", JSON.stringify(submissions, null, 2), "application/json") });
    if (schema.quiz) {
      el("h2", "Notare");
      el("button", schema.resultsPublished ? "Retrage rezultatele" : "Publică rezultatele", root, { className: "btn fc", onclick: async () => { await api(`/api/forms/${id}/publish`, { published: !schema.resultsPublished }); await draw(); } });
      for (const s of submissions) {
        const r = grades[s.id], d = el("details"); el("summary", `${s.respondent}: ${r.score}/${r.max}${r.pending ? ` (${r.pending} de notat)` : ""}`, d);
        for (const i of r.items) {
          const l = el("label", `${i.label}: ${i.answer?.name || [].concat(i.answer ?? []).join(", ") || JSON.stringify(i.answer) || "—"} `, el("p", "", d));
          const input = el("input", "", l, { type: "number", min: 0, max: i.points, value: i.got ?? "" }); l.append(` / ${i.points}`);
          input.onchange = async () => { await api(`/api/forms/${id}/grade`, { submission: s.id, question: i.id, points: input.value === "" ? null : Number(input.value) }); input.blur(); };
        }
        d.open = open.has(s.id); d.ontoggle = () => (d.open ? open.add(s.id) : open.delete(s.id));
      }
    }
  };
  await draw();
  watch(rev, changed);
}
async function home() {
  el("h1", "VicPort Forms"); if (!user) return login();
  const old = view === "edit" ? await api(`/api/forms/${id}/edit`) : null;
  const list = el("div", "");
  const fid = old ? id : crypto.randomUUID().replaceAll("-", "").slice(0, 16);
  let banner = old?.banner || "", pending = 0;
  const picker = (parent, text, get, set) => {
    const wrap = el("div", "", parent, { className: "pick" });
    const draw = () => {
      wrap.textContent = ""; const name = get(); pic(wrap, fid, name, "", "thumb");
      const input = el("input", "", el("label", (name ? "Schimbă " : "Adaugă ") + text + " ", wrap), { type: "file", accept: "image/*" });
      input.onchange = async (e) => {
        e.stopPropagation(); const data = new FormData(); data.append("file", input.files[0]); input.disabled = true; pending++;
        const r = await fetch(`${API}/api/forms/${fid}/asset`, { method: "POST", body: data, headers: { Authorization: "Bearer " + (await getIdToken()) } }).catch(() => null);
        pending--;
        if (r?.ok) { set((await r.json()).name); draw(); refresh(); } else { input.disabled = false; el("small", "Imaginea nu s-a încărcat.", wrap); }
      };
      if (name) el("button", "Scoate " + text, wrap, { type: "button", className: "btn btn-ghost", onclick: () => { set(""); draw(); refresh(); } });
    };
    draw();
  };
  picker(root, "bannerul", () => banner, (v) => (banner = v));
  const title = el("input", "", root, { placeholder: "Titlul formularului" }), desc = el("textarea", "", root, { placeholder: "Descriere" });
  const color = el("select", ""); for (const [n, v] of [["Albastru", "#2563EB"], ["Roșu", "#D9383A"], ["Verde", "#16A34A"], ["Galben", "#EAB308"], ["BlackCharcoal", "#24272c"]]) el("option", n, color, { value: v });
  const exp = el("input", "", el("label", "Expiră la (ora ta, opțional) "), { type: "datetime-local" });
  const closed = el("input", "", root, { placeholder: "Mesaj afișat după expirare" });
  if (old) { title.value = old.title; desc.value = old.description; color.value = old.color; closed.value = old.closedMessage || ""; if (old.expiresAt) { const d = new Date(old.expiresAt); exp.value = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); } }
  const mixAll = el("input", "", el("label", "Amestecă întrebările (în cadrul fiecărei pagini) "), { type: "checkbox", checked: !!old?.shuffleQuestions });
  const quiz = el("input", "", el("label", "Quiz (cu puncte) "), { type: "checkbox", checked: !!old?.quiz });
  const mayShare = !old || old.ownerId === user.uid;
  const editors = el("textarea", "", root, { placeholder: "Editori: adrese de email, câte una pe rând", value: (old?.editors || []).join("\n"), hidden: !mayShare });
  const qs = el("div", ""), rows = [], jumps = [];
  const refresh = () => jumps.forEach((f) => f());
  qs.addEventListener("change", refresh);
  const add = (q = {}) => {
    const box = el("fieldset", "", qs), label = el("input", "", box, { placeholder: "Întrebarea" }), type = el("select", "", box);
    for (const [v, n] of [["short_text", "Text scurt"], ["paragraph", "Paragraf"], ["radio", "O variantă"], ["checkbox", "Mai multe variante"], ["dropdown", "Listă"], ["scale", "Scară"], ["rating", "Stele"], ["date", "Dată"], ["time", "Oră"], ["datetime", "Dată și oră"], ["matrix_radio", "Matrice, o variantă"], ["matrix_checkbox", "Matrice, mai multe"], ["file_upload", "Fișier"], ["section", "Secțiune (pagină nouă)"], ["title_desc", "Titlu și explicație"], ["image_block", "Bloc imagine"], ["video_block", "Bloc video"]]) el("option", n, type, { value: v });
    const opts = el("textarea", "", box, { placeholder: "Variante, câte una pe rând", hidden: true }), l = el("label", "", box), req = el("input", "", l, { type: "checkbox" }); l.append(" Obligatorie");
    const lines = el("textarea", "", box, { placeholder: "Rândurile matricei, câte unul pe rând" }), o = el("label", "", box), other = el("input", "", o, { type: "checkbox" }); o.append(" Permite „Altul”");
    const qid = q.id || "q" + crypto.randomUUID().slice(0, 8), go = [...(q.goto || [])];
    let image = q.image || ""; const optionImages = [...(q.optionImages || [])];
    picker(box, "imaginea", () => image, (v) => (image = v));
    const video = el("input", "", box, { placeholder: "Link YouTube", value: q.video ? "https://youtu.be/" + q.video : "" });
    const rule = {}, area = el("div", "", box);
    const field = (key, text, types, attrs) => { const l = el("label", text + " ", area), i = el("input", "", l, attrs); if (attrs.type === "checkbox") i.checked = !!q[key]; else i.value = q[key] || ""; rule[key] = { l, i, types }; };
    for (const [k, t] of [["min", "Minimum alegeri"], ["max", "Maximum alegeri"], ["exact", "Exact atâtea alegeri"]]) field(k, t, ["checkbox"], { type: "number", min: 0, max: 31 });
    for (const [k, t] of [["minLen", "Lungime minimă"], ["maxLen", "Lungime maximă"]]) field(k, t, ["short_text", "paragraph"], { type: "number", min: 0, max: 5000 });
    field("pattern", "Regex (tot răspunsul)", ["short_text", "paragraph"], { type: "text", maxLength: 200 });
    field("size", "Număr de trepte (scară: 5 sau 10; stele: 3–10)", ["scale", "rating"], { type: "number", min: 3, max: 10 });
    field("shuffle", "Amestecă variantele", ["radio", "checkbox", "dropdown"], { type: "checkbox" });
    const showRules = () => Object.values(rule).forEach((r) => (r.l.hidden = !r.types.includes(type.value)));
    const readRules = () => Object.fromEntries(Object.entries(rule).map(([k, r]) => [k, r.i.type === "checkbox" ? r.i.checked : r.i.type === "number" ? Number(r.i.value) || 0 : r.i.value]));
    const key = el("div", "", box), points = el("input", "", el("label", "Puncte ", key), { type: "number", min: 0, max: 1000, value: q.points || 0 });
    const correct = el("textarea", "", key, { placeholder: "Răspunsuri corecte, câte unul pe rând (gol = notare manuală)", value: (q.correct || []).join("\n") });
    const showKey = () => { key.hidden = !quiz.checked || LAYOUT.includes(type.value); correct.hidden = ["short_text", "paragraph", "file_upload"].includes(type.value) || type.value.startsWith("matrix"); };
    jumps.push(showKey);
    const help = el("textarea", "", box, { placeholder: "Explicație" }), jump = el("div", "", box);
    const draw = () => {
      jump.textContent = ""; box.dataset.id = qid; box.dataset.type = type.value; box.dataset.name = label.value;
      if (!["radio", "checkbox", "dropdown"].includes(type.value)) return;
      const later = [...qs.children].slice([...qs.children].indexOf(box) + 1).filter((b) => b.dataset.type === "section");
      opts.value.split("\n").map((x) => x.trim()).filter(Boolean).forEach((o, n) => {
        const row = el("div", "", jump);
        if (type.value !== "dropdown") picker(row, `imaginea pentru „${o}”`, () => optionImages[n] || "", (v) => (optionImages[n] = v));
        if (type.value === "checkbox") return;
        const s = el("select", "", el("label", o + " → ", row));
        el("option", "Pagina următoare", s, { value: "" }); later.forEach((b) => el("option", b.dataset.name || "Secțiune", s, { value: b.dataset.id })); el("option", "Trimite formularul", s, { value: "submit" });
        s.value = go[n] || ""; s.onchange = () => (go[n] = s.value);
      });
    };
    jumps.push(draw);
    el("button", "Șterge întrebarea", box, { className: "btn btn-ghost", onclick: () => { box.remove(); rows.splice(rows.indexOf(read), 1); jumps.splice(jumps.indexOf(draw), 1); refresh(); } });
    type.onchange = () => { opts.hidden = !/radio|checkbox|dropdown/.test(type.value); lines.hidden = !type.value.startsWith("matrix"); o.hidden = !["radio", "checkbox"].includes(type.value); showRules(); showKey(); const layout = LAYOUT.includes(type.value); help.hidden = !layout; video.hidden = type.value !== "video_block"; l.hidden = layout; label.placeholder = layout ? "Titlu" : "Întrebarea"; };
    label.value = q.label || ""; type.value = q.type || "short_text"; opts.value = (q.options || []).join("\n"); lines.value = (q.rows || []).join("\n"); req.checked = !!q.required; other.checked = !!q.other; help.value = q.help || ""; type.onchange();
    const split = (t) => t.value.split("\n").map((x) => x.trim()).filter(Boolean);
    const read = () => ({ ...readRules(), points: Number(points.value) || 0, correct: correct.hidden ? [] : correct.value.split("\n").map((x) => x.trim()).filter(Boolean), id: qid, help: help.value.trim(), goto: go, image, optionImages: Array.from(optionImages, (x) => x || ""), video: type.value === "video_block" ? video.value.trim() : "", label: label.value.trim(), type: type.value, required: req.checked, other: other.checked, options: split(opts), rows: split(lines) });
    rows.push(read);
  };
  old ? old.questions.forEach(add) : add();
  quiz.onchange = refresh; refresh();
  el("button", "+ Întrebare", root, { className: "btn btn-ghost", onclick: () => { add(); refresh(); } });
  const msg = el("p", "");
  el("button", old ? "Salvează modificările" : "Publică", root, { className: "btn btn-dark", onclick: async () => { if (pending) return (msg.textContent = "Așteaptă să se încarce imaginile."); try {
    const d = await api(old ? "/api/forms/" + id : "/api/forms", { id: fid, editors: editors.value.split("\n").map((x) => x.trim()).filter(Boolean), quiz: quiz.checked, banner, shuffleQuestions: mixAll.checked, closedMessage: closed.value, title: title.value, description: desc.value, color: color.value, expiresAt: exp.value ? new Date(exp.value).toISOString() : "", questions: rows.map((r) => r()).filter((q) => q.label || q.type === "image_block" || q.type === "video_block") }, old ? "PUT" : "POST");
    location.search = "?id=" + d.id + "&view=results"; } catch (e) { msg.textContent = e.message; } } });
  for (const f of (await api("/api/forms")).items) { const p = el("p", f.title + " · ", list); el("a", "Link de completat", p, { href: "forms.html?id=" + f.id }); p.append(" · "); el("a", "Răspunsuri", p, { href: `forms.html?id=${f.id}&view=results` }); p.append(" · "); el("a", "Editează", p, { href: `forms.html?id=${f.id}&view=edit` }); }
}
async function run() {
  root.textContent = "";
  try { await (view === "edit" ? home() : id ? (view === "results" ? results() : view === "score" ? score() : fill()) : home()); }
  catch (e) {
    root.textContent = "";
    if (e.status === 410) location.replace(`forms/expired?id=${id}`);
    else el("p", e.message);
  }
}
try { await initFirebase(); onAuthChange((u) => { user = u; run(); }); } catch { run(); }
