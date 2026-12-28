// Istoricul de activitate de pe profil. Serverul îl trimite doar administratorului.
import { onAuthChange, getIdToken } from "./firebase.js?v=102";
const uid = new URLSearchParams(location.search).get("uid"), host = document.querySelector("main");
onAuthChange(async (user) => {
  document.getElementById("activity")?.remove();
  if (!user || !uid || !host) return;
  const headers = { Authorization: "Bearer " + (await getIdToken()) };
  const box = document.createElement("details"); box.id = "activity";
  box.appendChild(document.createElement("summary")).textContent = "Istoric de activitate (30 de zile)";
  const body = box.appendChild(document.createElement("div"));
  // Se încarcă doar la deschidere.
  box.ontoggle = async () => {
    if (!box.open) return;
    body.textContent = "Se încarcă…";
    try {
      const r = await fetch(`${window.VICPORT_API_BASE}/api/admin/users/${encodeURIComponent(uid)}/activity`, { headers });
      if (!r.ok) throw new Error();
      const { items } = await r.json();
      body.textContent = items.length ? "" : "Nu există activitate înregistrată.";
      for (const x of items) body.appendChild(document.createElement("p")).textContent = `${new Date(x.at).toLocaleString("ro-RO")}: ${x.action}${x.ip ? " (" + x.ip + ")" : ""}`;
    } catch { body.textContent = "Istoricul nu s-a putut încărca."; }
  };
  // Butonul apare numai pentru administratori.
  const probe = await fetch(window.VICPORT_API_BASE + "/api/user-reports", { headers }).catch(() => null);
  if (probe?.ok) host.appendChild(box);
});
