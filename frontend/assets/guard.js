import { onAuthChange, loginWithGoogle } from "./firebase.js?v=102";
let box;
onAuthChange((user) => {
  if (user) { box?.remove(); box = null; document.documentElement.classList.remove("vp-locked"); return; }
  if (box) return;
  document.documentElement.classList.add("vp-locked");
  box = document.body.appendChild(document.createElement("div")); box.className = "mnt vp-guard";
  box.innerHTML = '<div class="mnt-card"><img src="assets/logo-144.png" width="72" height="72" alt=""><h1>Trebuie să fii conectat</h1><p>Intră în cont ca să accesezi această pagină.</p><button type="button" class="btn btn-dark">Continuă cu Google</button><a class="btn btn-ghost" href="index.html">Alte metode de conectare</a><a href="portofoliu.html">Înapoi la Portofoliu</a></div>';
  box.querySelector("button").onclick = () => loginWithGoogle().catch((e) => alert(e.message));
});
