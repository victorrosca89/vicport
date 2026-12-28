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
  const reg = await navigator.serviceWorker.register("sw.js?v=102");
  try { await reg.update(); } catch {}
  await navigator.serviceWorker.ready;
  return reg;
}

async function currentSub(reg) {
  const want = key(); if (!want) return null;
  const sub = await reg.pushManager.getSubscription();
  return sub && sub.endpoint === want ? sub : null;
}

// Abonează dispozitivul la notificările push: mesajele și apelurile sosesc și cu site-ul închis.
export async function enablePush() {
  if (!pushSupported()) throw new Error("Acest browser nu suportă notificări push.");
  const cfg = await (await fetch(API() + "/api/push/config")).json();
  if (!cfg.enabled || !cfg.publicKey) throw new Error("Notificările push nu sunt configurate pe server.");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return false;
  const reg = await worker();
  let sub = await reg.pushManager.getSubscription();
  if (!sub || sub.options?.applicationServerKey == null) {
    try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(cfg.publicKey) }); }
    catch (e) {
      if (e.name === "InvalidStateError") { sub = await reg.pushManager.getSubscription(); }
      else throw new Error("Notificările nu s-au putut activa: " + e.message);
    }
  }
  const r = await fetch(API() + "/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await getIdToken()) }, body: JSON.stringify({ subscription: sub.toJSON(), base: new URL(reg.scope).pathname }) });
  if (!r.ok) throw new Error("Abonarea push a fost refuzată de server.");
  try { localStorage.setItem("vp-push-sub", sub.endpoint); } catch {}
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
  try { localStorage.removeItem("vp-push-sub"); } catch {}
}

// Reînnoiește abonarea la pornirea aplicației (dacă permisiunea există deja) și păstrează service worker-ul activ.
export async function syncPush() {
  if (!pushSupported() || Notification.permission !== "granted") return;
  try {
    const cfg = await (await fetch(API() + "/api/push/config")).json();
    if (!cfg.enabled || !cfg.publicKey) return;
    const reg = await worker();
    let sub = await currentSub(reg);
    if (!sub) {
      sub = await reg.pushManager.getSubscription().catch(() => null);
      if (!sub) {
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(cfg.publicKey) }).catch(() => null);
        if (!sub) return;
      }
      const r = await fetch(API() + "/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await getIdToken()) }, body: JSON.stringify({ subscription: sub.toJSON(), base: new URL(reg.scope).pathname }) });
      if (!r.ok) return;
      try { localStorage.setItem("vp-push-sub", sub.endpoint); } catch {}
    }
  } catch {}
}
