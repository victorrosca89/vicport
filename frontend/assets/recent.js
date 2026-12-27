(async () => {
  const box = document.getElementById("vpRecent"), stats = document.getElementById("vpStats");
  const fail = () => { if (box) box.textContent = "Postările nu pot fi încărcate acum."; stats?.querySelectorAll("b").forEach((b) => { if (b.textContent === "…") b.textContent = "–"; }); };
  try {
    const r = await fetch((window.VICPORT_API_BASE || "https://victorrosca89-room89.hf.space") + "/api/posts?limit=100");
    if (!r.ok) return fail();
    const d = await r.json(), list = Array.isArray(d) ? d : d.items || d.posts || [];
    const sum = (k) => list.reduce((n, p) => n + (p[k] || 0), 0);
    if (stats) for (const [k, v] of [["docs", list.length], ["views", sum("views")], ["likes", sum("likeCount")]]) stats.querySelector(`[data-s="${k}"]`).textContent = v.toLocaleString("ro-RO");
  } catch { fail(); }
})();
