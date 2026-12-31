import { onAuthChange, loginWithGoogle } from "./firebase.js?v=102";
let box;
onAuthChange((user) => {
  if (user) { box?.remove(); box = null; document.documentElement.classList.remove("vp-locked"); return; }
  if (box) return;
  document.documentElement.classList.add("vp-locked");
  box = document.body.appendChild(document.createElement("div")); box.className = "vp-guard";
  box.innerHTML = '<h2>Trebuie să fii conectat</h2><p>Intră în cont ca să accesezi această pagină.</p><button type="button">Continuă cu Google</button><p><a href="index.html">Alte metode de conectare</a></p><p><a href="portofoliu.html">Înapoi la Portofoliu</a></p>';
  box.querySelector("button").onclick = () => loginWithGoogle().catch((e) => alert(e.message));
});
