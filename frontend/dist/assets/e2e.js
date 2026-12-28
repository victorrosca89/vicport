// Criptare end-to-end (ECDH P-256 + AES-GCM). Cheia privată ajunge pe server criptată cu un secret al dispozitivului, fără parolă.
const C = crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder(), curve = { name: "ECDH", namedCurve: "P-256" };
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const seal = async (key, data) => { const iv = rnd(12); return { iv: b64(iv), ct: b64(await C.encrypt({ name: "AES-GCM", iv }, key, data)) }; };
const open = (key, box) => C.decrypt({ name: "AES-GCM", iv: un(box.iv) }, key, un(box.ct));
const fromPassword = async (password, salt) => C.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 }, await C.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
const shared = async (mine, pub) => C.deriveKey({ name: "ECDH", public: await C.importKey("raw", un(pub), curve, false, []) }, mine, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
const store = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open("vp-e2e", 1); o.onupgradeneeded = () => o.result.createObjectStore("k"); o.onerror = () => no(o.error);
  o.onsuccess = () => { const q = fn(o.result.transaction("k", mode).objectStore("k")); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }; });
// Secretul dispozitivului: înlocuiește parola de rezervă. Rămâne doar în acest browser.
const deviceSecret = () => { let v = null; try { v = localStorage.getItem("vp-e2e-dev"); } catch {}
  if (!v) { v = b64(rnd(32)); try { localStorage.setItem("vp-e2e-dev", v); } catch {} } return v; };

export async function unlock(uid, call) {
  const remote = (await call("/api/e2e/me")).item, saved = await store("readonly", (s) => s.get(uid));
  if (saved && saved.pub === remote?.pub) return saved;
  const secret = deviceSecret();
  let pub, raw;
  if (remote?.vault) {
    // Încercăm decriptarea cu secretul acestui dispozitiv; dacă vault-ul e vechi (parolă), generăm chei noi.
    try { const vault = JSON.parse(remote.vault); pub = remote.pub; raw = await open(await fromPassword(secret, un(vault.salt)), vault); }
    catch { pub = null; }
  }
  if (!pub) {
    const pair = await C.generateKey(curve, true, ["deriveKey"]), salt = rnd(16);
    pub = b64(await C.exportKey("raw", pair.publicKey)); raw = await C.exportKey("pkcs8", pair.privateKey);
    await call("/api/e2e/me", { pub, vault: JSON.stringify({ salt: b64(salt), ...(await seal(await fromPassword(secret, salt), raw)) }), reset: !!remote });
  }
  const me = { pub, key: await C.importKey("pkcs8", raw, curve, false, ["deriveKey"]) };
  await store("readwrite", (s) => s.put(me, uid)); return me;
}
export async function encrypt(me, people, text) {
  const raw = rnd(32), body = await seal(await C.importKey("raw", raw, "AES-GCM", false, ["encrypt"]), enc.encode(text)), keys = {};
  for (const [mail, pub] of Object.entries(people)) keys[mail] = await seal(await shared(me.key, pub), raw);
  return "e2e1:" + JSON.stringify({ from: me.pub, ...body, keys });
}
export async function decrypt(me, mail, text) {
  if (!text.startsWith("e2e1:")) return text;
  try { const m = JSON.parse(text.slice(5)), raw = await open(await shared(me.key, m.from), m.keys[mail]);
    return "🔒 " + dec.decode(await open(await C.importKey("raw", raw, "AES-GCM", false, ["decrypt"]), m)); } catch { return "🔒 Mesaj care nu poate fi citit cu cheile tale."; }
}
