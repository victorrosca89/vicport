import { getIdToken } from "./firebase.js?v=102";

const API = () => window.VICPORT_API_BASE;
const urlB64 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const key = () => {
  try { return localStorage.getItem("vp-push-sub") || ""; } catch { return ""; }
};

export function pushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
export function isSubscribed() {
  return !!key() && Notification.permission === "granted";
}

async function worker() {
  const reg = await navigator.serviceWorker.register("sw.js");
  try { await reg.update(); } catch {}
  await navigator.serviceWorker.ready;
  return reg;
}

async function config() {
  let r;
  try { r = await fetch(API() + "/api/push/config", { headers: { Authorization: "Bearer " + (await getIdToken()) } }); }
  catch { throw new Error("Serverul nu răspunde. Încearcă din nou."); }
  if (r.status === 401) throw new Error("Intră în cont ca să activezi notificările.");
  if (!r.ok) throw new Error("Serverul a răspuns cu eroarea " + r.status + ". Încearcă din nou.");
  const cfg = await r.json();
  if (!cfg.enabled || !cfg.publicKey) throw new Error("Notificările push nu sunt configurate pe server.");
  return cfg;
}

// Creează (sau reface, dacă serverul are altă cheie) abonarea și o trimite la server.
async function subscribe(cfg) {
  const reg = await worker(), want = urlB64(cfg.publicKey);
  let sub = await reg.pushManager.getSubscription();
  const have = sub?.options?.applicationServerKey;
  if (have && String(new Uint8Array(have)) !== String(want)) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
  const r = await fetch(API() + "/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await getIdToken()) }, body: JSON.stringify({ subscription: sub.toJSON(), base: new URL(reg.scope).pathname }) });
  if (!r.ok) throw new Error("Abonarea push a fost refuzată de server (" + r.status + ").");
  try { localStorage.setItem("vp-push-sub", sub.endpoint); } catch {}
}

// Abonează dispozitivul la notificările push: mesajele și apelurile sosesc și cu site-ul închis.
export async function enablePush() {
  if (!pushSupported()) throw new Error("Acest browser nu suportă notificări push.");
  if ((await Notification.requestPermission()) !== "granted") return false;
  try { localStorage.removeItem("vp-push-off"); } catch {}
  await subscribe(await config());
  return true;
}

export async function disablePush() {
  if (!pushSupported()) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await fetch(API() + "/api/push/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await getIdToken()) }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
  } catch {}
  try { localStorage.removeItem("vp-push-sub"); localStorage.setItem("vp-push-off", "1"); } catch {}
}

// Reînnoiește abonarea la pornire, dacă permisiunea există și utilizatorul nu a oprit notificările.
export async function syncPush() {
  if (!pushSupported() || Notification.permission !== "granted") return;
  try {
    if (localStorage.getItem("vp-push-off")) return;
    await subscribe(await config());
  } catch (e) { console.warn("push:", e.message); }
}
