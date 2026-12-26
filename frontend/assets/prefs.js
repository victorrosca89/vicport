document.documentElement.dataset.theme = localStorage.getItem("vp-theme") || "";
// Preferințe de interfață (în acest browser), meniul „Setări” și scurtături.
(() => {
  const def = { density: "normal", size: "100", anim: true, season: true, emoji: "vicport", reduce: false, preview: true, newtab: true, accent: "#24558c", font: "default" };
  let p = def; try { p = { ...def, ...JSON.parse(localStorage.getItem("vp-prefs") || "{}") }; } catch {}
  window.vpPrefs = p;
  const zoom = { compact: .92, normal: 1, relaxed: 1.08 }[p.density] * (p.size / 100);
  const fonts = { serif: "Newsreader, Georgia, serif", system: "system-ui, sans-serif", mono: "'JetBrains Mono', monospace" };
  const css = `:root { --accent: ${p.accent}; } main { zoom: ${zoom}; }` + (fonts[p.font] ? `body { --font-ui: ${fonts[p.font]}; font-family: ${fonts[p.font]}; }` : "") + (p.anim ? "" : "*, *::before, *::after { animation: none !important; transition: none !important; }") +
    (p.reduce ? "* { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; } .color-bg { display: none; }" : "") + (p.season ? "" : ".snow-sky, .snow-yard { display: none !important; }");
  document.head.appendChild(document.createElement("style")).textContent = css;
  if (p.newtab) addEventListener("click", (e) => { const a = e.target.closest?.('a[href^="http"]'); if (a && a.host !== location.host) { a.target = "_blank"; a.rel = "noopener"; } }, true);
  const go = { f: "index.html", c: "chat.html", s: "settings.html", d: "despre.html", v: "saved.html", i: "inbox.html" };
  let g = 0;
  addEventListener("keydown", (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, textarea, select, [contenteditable]")) return;
    const k = e.key.toLowerCase(); if (g && Date.now() - g < 1200 && go[k]) location.href = go[k]; else if (k === "?") location.href = "settings.html#scurtaturi"; g = k === "g" ? Date.now() : 0; });
  document.addEventListener("DOMContentLoaded", () => { if (!localStorage.getItem("vp-consent")) { const bar = document.body.appendChild(document.createElement("div")); bar.className = "ck"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Cookies");
      bar.innerHTML = '<p>Folosim doar stocarea necesară pentru autentificare și preferințe. <a href="termeni.html">Termeni și date personale</a></p><label hidden><input type="checkbox" checked disabled> Esențiale</label><label hidden><input type="checkbox" data-extra> Statistică și publicitate (nefolosite acum)</label><div><button data-c="1">Acceptă</button><button data-c="0">Refuză</button><button data-c="p">Personalizează</button></div>';
      bar.onclick = (e) => { const c = e.target.dataset.c; if (!c) return; if (c === "p") { bar.querySelectorAll("label").forEach((l) => (l.hidden = false)); e.target.dataset.c = "s"; e.target.textContent = "Salvează alegerea"; return; }
        localStorage.setItem("vp-consent", JSON.stringify({ optional: c === "1" || (c === "s" && bar.querySelector("[data-extra]").checked), at: Date.now() })); bar.remove(); }; }
    if (window === top && !document.getElementById("callPage")) { const rung = new Set(); setInterval(async () => { if (document.hidden && Notification?.permission !== "granted") return;
      try { const fb = await import("./firebase.js?v=v54"); const auth = await fb.initFirebase(); if (!auth?.currentUser) return;
        const r = await fetch(window.VICPORT_API_BASE + "/api/calls", { headers: { Authorization: "Bearer " + (await fb.getIdToken()) } }); if (!r.ok) return;
        for (const c of (window.vpNotify ? [] : (await r.json()).items)) if (c.ring && !rung.has(c.id)) { rung.add(c.id); if (window.Notification?.permission === "granted") new Notification("Apel VicPort: " + c.name, { body: "Te sună " + c.caller });
          const n = document.body.appendChild(document.createElement("div")); n.className = "cl-ring"; n.setAttribute("role", "alert"); n.textContent = c.caller + " te sună: " + c.name + " ";
          const a = n.appendChild(document.createElement("a")); a.className = "btn btn-dark"; a.href = "apel.html"; a.textContent = "Răspunde";
          const x = n.appendChild(document.createElement("button")); x.className = "btn btn-ghost"; x.textContent = "Ignoră"; x.onclick = () => n.remove(); setTimeout(() => n.remove(), 45000); } } catch {} }, 6000); }
    import("./maintenance.js?v=v47"); const foot = document.body.appendChild(document.createElement("div")); foot.className = "vp-legal"; foot.style.cssText = "text-align:center;padding:18px 12px 90px;font:13px system-ui";
    const terms = foot.appendChild(document.createElement("a")); terms.href = "termeni.html"; terms.textContent = "Termeni și condiții";
    const rep = foot.appendChild(document.createElement("button")); rep.type = "button"; rep.textContent = "Raportează o problemă"; rep.style.cssText = "margin-left:16px;border:0;background:none;text-decoration:underline;cursor:pointer;font:inherit";
    rep.onclick = async () => { const reason = prompt("Ce vrei să raportezi?"); if (!reason?.trim()) return;
      try { const { getIdToken } = await import("./firebase.js?v=v54"); const fd = new FormData(); fd.append("reason", reason); fd.append("url", location.href);
        const r = await fetch((window.VICPORT_API_BASE || "https://victorrosca89-room89.hf.space") + "/api/reports", { method: "POST", body: fd, headers: { Authorization: "Bearer " + (await getIdToken()) } });
        if (!r.ok) throw 0; alert("Raportarea a fost trimisă."); } catch { alert("Nu s-a trimis. Autentifică-te și încearcă din nou."); } };
    const studio = document.getElementById("studioPage"); if (studio) { const n = document.createElement("p"); n.style.cssText = "text-align:center;font:13px system-ui;margin:0 16px"; n.innerHTML = 'Documentele se salvează în dosarul tău VicPort; administratorul are acces la ele. Folosind Studio accepți <a href="termeni.html">Termenii și condițiile</a>.'; studio.after(n); }
    const act = document.querySelector(".nav-actions"); if (act && !document.getElementById("dlBtn")) { const d = document.createElement("a"); d.href = "download.html"; d.title = "Instalează aplicația"; d.setAttribute("aria-label", d.title); d.style.cssText = "display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:12px;background:#fff;border:1px solid #dfe3ea"; d.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M12 4V14.5M12 14.5L7.5 10M12 14.5L16.5 10M5 19.5H19" stroke="#111111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; act.prepend(d); } const nav = document.querySelector(".nav-links"); if (!nav) return; });
})();

if (document.currentScript) { const at = document.currentScript.src; import(new URL("autofit.js", at).href); addEventListener("DOMContentLoaded", () => import(new URL("previews.js", at).href)); if (document.readyState !== "loading") import(new URL("previews.js", at).href); }
