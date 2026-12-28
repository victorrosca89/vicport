// Postări recente pe pagina de prezentare: carduri cu copertă, temă, titlu, extras și statistici.
(async () => {
  const box = document.getElementById("vpRecent"), stats = document.getElementById("vpStats");
  const BASE = window.VICPORT_API_BASE || "https://victorrosca89-room89.hf.space";
  const TOPICS = {
    educatie: { label: "Educație", bg: "#F3C84B", fg: "#24272B" },
    design: { label: "Design", bg: "#E85B3F", fg: "#ffffff" },
    tehnologie: { label: "Tehnologie", bg: "#3978B9", fg: "#ffffff" },
    biologie: { label: "Biologie", bg: "#5C946A", fg: "#ffffff" },
    inginerie: { label: "Diverse", bg: "#24272B", fg: "#ffffff" },
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (v) => { const d = new Date(v); return isNaN(d) ? "" : d.toLocaleDateString("ro-RO", { day: "numeric", month: "short", year: "numeric" }); };
  const fail = () => {
    if (box) box.innerHTML = '<div class="rc-state" role="alert"><b>Postările nu pot fi încărcate acum.</b><span>Verifică conexiunea și revino în câteva momente.</span><a class="btn btn-dark" href="index.html">Deschide Feed</a></div>';
    stats?.querySelectorAll("b").forEach((b) => { if (b.textContent === "…") b.textContent = "–"; });
  };
  if (box) box.innerHTML = Array.from({ length: 3 }, () => '<div class="rc-card rc-skeleton" aria-hidden="true"><span class="rc-cover"></span><span class="rc-body"><i style="width:34%"></i><i style="width:88%"></i><i style="width:70%"></i><i style="width:46%"></i></span></div>').join("");
  try {
    const r = await fetch(BASE + "/api/posts?limit=50");
    if (!r.ok) return fail();
    const d = await r.json(), list = Array.isArray(d) ? d : d.items || d.posts || [];
    const sum = (k) => list.reduce((n, p) => n + (p[k] || 0), 0);
    if (stats) for (const [k, v] of [["docs", list.length], ["views", sum("views")], ["likes", sum("likeCount")]]) { const t = stats.querySelector(`[data-s="${k}"]`); if (t) t.textContent = v.toLocaleString("ro-RO"); }
    if (!box) return;
    const posts = [...list].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 6);
    if (!posts.length) { box.innerHTML = '<div class="rc-state"><b>Nu există încă postări.</b><span>Primele articole și proiecte apar aici, imediat ce sunt publicate.</span><a class="btn btn-dark" href="index.html">Deschide Feed</a></div>'; return; }
    const covers = await Promise.all(posts.map(async (p) => {
      const key = p.coverKey || (p.attachments || []).find((a) => /\.(png|jpe?g|webp|gif|avif)$/i.test(a.name || a.key || ""))?.key;
      if (!key) return "";
      try { const c = await fetch(BASE + "/api/storage/public-url?key=" + encodeURIComponent(key)); return c.ok ? (await c.json()).url || "" : ""; } catch { return ""; }
    }));
    box.innerHTML = posts.map((p, i) => {
      const st = TOPICS[p.topic] || { label: "Diverse", bg: "#24272B", fg: "#ffffff" };
      const cover = covers[i]
        ? `<img src="${esc(covers[i])}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`
        : `<span class="rc-word" style="color:${st.fg}">${esc(st.label)}</span>`;
      const excerpt = (p.description || "").replace(/\s+/g, " ").trim().slice(0, 170);
      const date = fmtDate(p.createdAt);
      return `<a class="rc-card" href="post.html?id=${encodeURIComponent(p.id)}" style="--rc:${st.bg};--rcfg:${st.fg}">
        <span class="rc-cover" style="background:${st.bg}">${cover}<span class="rc-topic">${esc(st.label)}</span></span>
        <span class="rc-body"><strong>${esc(p.title || "Postare")}</strong>${excerpt ? `<span class="rc-ex">${esc(excerpt)}${(p.description || "").length > 170 ? "…" : ""}</span>` : ""}
        <small class="rc-meta">${date ? `<span>${esc(date)}</span>` : ""}<span>${(p.views || 0).toLocaleString("ro-RO")} vizualizări</span><span>${(p.likeCount || 0).toLocaleString("ro-RO")} aprecieri</span></small></span>
        <span class="rc-go" aria-hidden="true">Citește →</span></a>`;
    }).join("");
  } catch { fail(); }
})();