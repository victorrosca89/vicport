// Poarta VicPort: pagina se vede doar cât timp serverul răspunde.
(() => {
  const url = window.VICPORT_API_BASE + "/api/health", root = document.documentElement;
  let gate, since = 0, fails = 0;
  const ping = async () => { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
    try { const r = await fetch(url, { cache: "no-store", signal: c.signal }); return r.ok && (await r.json()).status === "ok"; }
    catch { return false; } finally { clearTimeout(t); } };
  const text = (title, body) => { gate.querySelector("h1").textContent = title; gate.querySelector("p").textContent = body; };
  const PUBLIC = /\/(feed|about|instalare|termeni)(\/|$)|(index|despre|download|termeni)\.html$/.test(location.pathname);
  function lock() {
    if (PUBLIC) return root.classList.add("srv-ok"); // nu se blochează niciodată
    root.classList.remove("srv-ok"); since = Date.now();
    gate = document.createElement("div"); gate.id = "vp-gate"; gate.setAttribute("role", "alert");
    gate.innerHTML = '<div><img src="assets/logo-144.png" alt="VicPort" width="72" height="72"><h1></h1><p></p><span class="gate-spin" aria-hidden="true"></span></div>';
    (document.body || root).appendChild(gate);
    text("Vă rugăm să așteptați", "Se caută un răspuns de la server.");
    const late = setTimeout(() => { if (navigator.onLine) { localStorage.setItem("vp-down", JSON.stringify({ until: Date.now() + 172800000, code: "VP-NET", id: "" })); location.replace("indisponibil.html"); return; } text("Ne cerem scuze", "Trecem printr-un proces de mentenanță și paginile VicPort nu sunt disponibile momentan. Timpul de reparare este nedeterminat; probabil totul se va rezolva în aproximativ 2 zile.");
      gate.querySelector(".gate-spin").remove(); }, 30000);
    (async function retry() {
      if (await ping()) { clearTimeout(late); const old = gate; gate = null; fails = 0; root.classList.add("srv-ok"); old.classList.add("out"); setTimeout(() => old.remove(), 600); dispatchEvent(new Event("resize")); return; }
      setTimeout(retry, Date.now() - since < 30000 ? 2000 : 30000);
    })();
  }
  setInterval(async () => { if (gate || document.hidden) return; fails = (await ping()) ? 0 : fails + 1; if (fails >= 2) lock(); }, 45000);
  // Paginile publice statice se văd imediat, și fără server (contează pentru viteză și motoarele de căutare).
  if (/\/(feed|about|instalare|termeni)(\/|$)|(index|despre|download|termeni)\.html$/.test(location.pathname)) root.classList.add("srv-ok");
  else document.addEventListener("DOMContentLoaded", lock);
})();

// Internet pierdut în timp ce pagina e deschisă
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
(() => { let box; const sync = () => { box?.remove(); box = null; if (navigator.onLine) return;
  box = document.createElement("iframe"); box.id = "vp-gate"; box.title = "Fără internet"; box.style.cssText = "width:100%;height:100%;border:0;padding:0;z-index:100001";
  box.src = new URL("offline.html", document.baseURI).href;
  document.documentElement.appendChild(box); };
  addEventListener("online", sync); addEventListener("offline", sync); })();
