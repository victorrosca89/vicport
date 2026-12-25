// ======================================================================
// Bara de căutare din meniu (pe toate paginile): text · temă · hashtag · dată · tip de fișier.
// Starea trăiește în URL (index.html?q=..&topic=..&tag=..&from=..&to=..&file=..), deci rezultatele
// se pot distribui și funcționează cu butonul „înapoi".
// ======================================================================
import { Api, TOPIC_LABELS, TOPIC_STYLES, escapeHtml } from "./api.js?v=20261223d";
import { icon } from "./icons.js?v=20261223d";

export const FILE_FILTERS = {
  image: { label: "Imagini", icon: "image" },
  gif: { label: "GIF-uri", icon: "image" },
  video: { label: "Video", icon: "film" },
  audio: { label: "Audio", icon: "music" },
  pdf: { label: "PDF", icon: "file" },
  doc: { label: "Documente", icon: "file" },
  archive: { label: "Arhive", icon: "archive" },
};
const KEYS = ["q", "topic", "tag", "from", "to", "file"];

export function readSearch() {
  const p = new URLSearchParams(location.search);
  const S = {};
  KEYS.forEach((k) => { const v = (p.get(k) || "").trim(); if (v) S[k] = v; });
  return S;
}

const onFeed = () => /(\/feed\/|\/index\.html)$/.test(location.pathname);

export function applySearch(state, { replace = false } = {}) {
  const S = {};
  KEYS.forEach((k) => { if (state && state[k]) S[k] = state[k]; });
  const qs = new URLSearchParams(S).toString();
  if (onFeed()) {
    history[replace ? "replaceState" : "pushState"](null, "", location.pathname + (qs ? "?" + qs : ""));
    window.dispatchEvent(new CustomEvent("vicport:search", { detail: S }));
  } else {
    location.href = "index.html" + (qs ? "?" + qs : "");
  }
}

const iso = (d) => d.toISOString().slice(0, 10);
function presets() {
  const now = new Date();
  const d7 = new Date(now); d7.setDate(d7.getDate() - 6);
  return [
    ["Azi", iso(now), iso(now)],
    ["Ultimele 7 zile", iso(d7), iso(now)],
    ["Luna aceasta", iso(new Date(now.getFullYear(), now.getMonth(), 1)), iso(now)],
    ["Anul acesta", `${now.getFullYear()}-01-01`, iso(now)],
  ];
}

let S = readSearch();
let tags = [];
let root, input, panel, filterBtn, countEl;

function activeGroups() {
  return ["topic", "tag", "file"].filter((k) => S[k]).length + (S.from || S.to ? 1 : 0);
}

function chip(label, on, attrs, pre = "") {
  return `<button type="button" class="ns-chip${on ? " on" : ""}" ${attrs}>${pre}${label}</button>`;
}

function renderPanel() {
  const topicChips = Object.entries(TOPIC_LABELS).map(([k, l]) =>
    chip(escapeHtml(l), S.topic === k, `data-topic="${k}"`, `<i style="background:${(TOPIC_STYLES[k] || {}).bg || "#ccc"};"></i>`)).join("");
  const tagChips = tags.length
    ? tags.slice(0, 18).map((t) => chip(`#${escapeHtml(t.tag)}${t.count ? ` <small>${t.count}</small>` : ""}`, (S.tag || "").toLowerCase() === t.tag.toLowerCase(), `data-tag="${escapeHtml(t.tag)}"`)).join("")
    : `<span class="ns-muted">Încă nu există hashtaguri.</span>`;
  const dateChips = presets().map(([l, a, b]) => chip(l, S.from === a && S.to === b, `data-from="${a}" data-to="${b}"`, "")).join("");
  const fileChips = Object.entries(FILE_FILTERS).map(([k, f]) => chip(f.label, S.file === k, `data-file="${k}"`, icon(f.icon, 13))).join("");
  panel.innerHTML = `
    <div class="ns-sec"><div class="ns-lbl">${icon("layers", 13)}Temă</div><div class="ns-chips">${topicChips}</div></div>
    <div class="ns-sec"><div class="ns-lbl">${icon("hash", 13)}Hashtag</div><div class="ns-chips">${tagChips}</div></div>
    <div class="ns-sec"><div class="ns-lbl">${icon("calendar", 13)}Dată</div><div class="ns-chips">${dateChips}</div>
      <div class="ns-dates"><label>De la<input class="input" type="date" data-df value="${S.from || ""}" /></label><label>Până la<input class="input" type="date" data-dt value="${S.to || ""}" /></label></div></div>
    <div class="ns-sec"><div class="ns-lbl">${icon("paperclip", 13)}Fișier atașat</div><div class="ns-chips">${fileChips}</div></div>
    <div class="ns-foot"><button type="button" class="btn btn-ghost btn-sm" data-reset>Resetează</button><button type="button" class="btn btn-dark btn-sm" data-done>Gata</button></div>`;

  panel.querySelectorAll("[data-topic]").forEach((b) => (b.onclick = () => set({ topic: S.topic === b.dataset.topic ? "" : b.dataset.topic })));
  panel.querySelectorAll("[data-tag]").forEach((b) => (b.onclick = () => set({ tag: (S.tag || "").toLowerCase() === b.dataset.tag.toLowerCase() ? "" : b.dataset.tag })));
  panel.querySelectorAll("[data-file]").forEach((b) => (b.onclick = () => set({ file: S.file === b.dataset.file ? "" : b.dataset.file })));
  panel.querySelectorAll("[data-from]").forEach((b) => (b.onclick = () => {
    const same = S.from === b.dataset.from && S.to === b.dataset.to;
    set(same ? { from: "", to: "" } : { from: b.dataset.from, to: b.dataset.to });
  }));
  panel.querySelector("[data-df]").onchange = (e) => set({ from: e.target.value });
  panel.querySelector("[data-dt]").onchange = (e) => set({ to: e.target.value });
  panel.querySelector("[data-reset]").onclick = () => { input.value = ""; S = {}; commit(); };
  panel.querySelector("[data-done]").onclick = () => close();
}

function set(patch) {
  S = { ...S, ...patch };
  KEYS.forEach((k) => { if (!S[k]) delete S[k]; });
  commit();
}
function commit() {
  applySearch(S, { replace: true });
  sync();
}
function sync() {
  if (input && document.activeElement !== input) input.value = S.q || "";
  const n = activeGroups();
  countEl.hidden = !n;
  countEl.textContent = n;
  if (!panel.hidden) renderPanel();
}

function open() {
  panel.hidden = false;
  root.classList.add("is-open");
  filterBtn.setAttribute("aria-expanded", "true");
  renderPanel();
}
function close() {
  panel.hidden = true;
  filterBtn.setAttribute("aria-expanded", "false");
  if (!input.matches(":focus")) root.classList.remove("is-open");
}

function submitText() {
  let v = input.value.trim();
  const next = { ...S };
  if (v.startsWith("#") && v.length > 1) { next.tag = v.replace(/^#+/, ""); delete next.q; input.value = ""; }
  else if (v) next.q = v; else delete next.q;
  S = next;
  commit();
}

function mount() {
  const host = document.querySelector(".nav-actions");
  if (!host || host.querySelector(".nsearch")) return;
  root = document.createElement("div");
  root.className = "nsearch";
  root.setAttribute("data-testid", "nav-search");
  root.innerHTML = `
    <button class="ns-mobile" type="button" aria-label="Caută" data-testid="nav-search-open">${icon("search", 18)}</button>
    <div class="ns-bar" role="search">
      <span class="ns-ico">${icon("search", 16)}</span>
      <input type="search" placeholder="Caută postări, #tag…" autocomplete="off" aria-label="Caută" data-testid="nav-search-input" />
      <span class="ns-kbd" aria-hidden="true">/</span>
      <button class="ns-filter" type="button" aria-expanded="false" aria-label="Filtre" title="Filtre: temă, hashtag, dată, fișier" data-testid="nav-search-filters">${icon("sliders", 16)}<span class="ns-count" hidden></span></button>
    </div>
    <div class="ns-panel" hidden data-testid="nav-search-panel"></div>`;
  host.insertBefore(root, host.firstChild);
  input = root.querySelector("input");
  panel = root.querySelector(".ns-panel");
  filterBtn = root.querySelector(".ns-filter");
  countEl = root.querySelector(".ns-count");
  input.value = S.q || "";
  sync();

  let t = null;
  input.addEventListener("input", () => {
    if (!onFeed()) return;                       // pe celelalte pagini se caută la Enter
    clearTimeout(t);
    t = setTimeout(() => { const v = input.value.trim(); if (!v.startsWith("#")) { S = { ...S, q: v }; if (!v) delete S.q; commit(); } }, 380);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); clearTimeout(t); submitText(); close(); input.blur(); }
    if (e.key === "Escape") { close(); input.blur(); root.classList.remove("is-open"); }
  });
  input.addEventListener("focus", () => { root.classList.add("is-open"); });
  input.addEventListener("blur", () => { setTimeout(() => { if (panel.hidden) root.classList.remove("is-open"); }, 120); });
  filterBtn.addEventListener("click", () => (panel.hidden ? open() : close()));
  root.querySelector(".ns-mobile").addEventListener("click", () => { root.classList.add("is-open"); open(); input.focus(); });

  document.addEventListener("click", (e) => { if (!root.contains(e.target)) { if (!panel.hidden) close(); root.classList.remove("is-open"); } });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/^(input|textarea|select)$/i.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { e.preventDefault(); input.focus(); }
    if (e.key === "Escape" && !panel.hidden) close();
  });
  window.addEventListener("vicport:search", (e) => { S = e.detail || {}; sync(); });
  window.addEventListener("popstate", () => { S = readSearch(); sync(); });

  Api.hashtags().then((r) => { tags = (r.items || []).filter((x) => x.count > 0); if (!panel.hidden) renderPanel(); }).catch(() => {});
}

mount();
