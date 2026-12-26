// Criptare end-to-end (ECDH P-256 + AES-GCM). Cheia privată ajunge pe server doar criptată cu parola de rezervă.
const C = crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder(), curve = { name: "ECDH", namedCurve: "P-256" };
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const seal = async (key, data) => { const iv = rnd(12); return { iv: b64(iv), ct: b64(await C.encrypt({ name: "AES-GCM", iv }, key, data)) }; };
const open = (key, box) => C.decrypt({ name: "AES-GCM", iv: un(box.iv) }, key, un(box.ct));
const fromPassword = async (password, salt) => C.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 }, await C.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
const shared = async (mine, pub) => C.deriveKey({ name: "ECDH", public: await C.importKey("raw", un(pub), curve, false, []) }, mine, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
const store = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open("vp-e2e", 1); o.onupgradeneeded = () => o.result.createObjectStore("k"); o.onerror = () => no(o.error);
  o.onsuccess = () => { const q = fn(o.result.transaction("k", mode).objectStore("k")); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }; });
const ask = (fresh) => new Promise((ok) => { const d = document.body.appendChild(document.createElement("dialog")); d.className = "gr-card";
  d.innerHTML = `<h3>${fresh ? "Alege o parolă de rezervă" : "Parola de rezervă"}</h3><p>${fresh ? "Minimum 10 caractere. Dacă o uiți, mesajele criptate nu pot fi recuperate." : "Deblochează mesajele pe acest dispozitiv."}</p><input type="password" autocomplete="${fresh ? "new" : "current"}-password"><p><button class="btn btn-dark" value="ok">Continuă</button> <button class="btn btn-ghost" value="no">Renunță</button>${fresh ? "" : ' <button class="btn btn-ghost" value="reset">Am uitat parola</button>'}</p>`;
  const done = (action) => { const password = d.querySelector("input").value; d.remove(); ok({ action, password }); };
  d.querySelectorAll("button").forEach((b) => (b.onclick = () => done(b.value))); d.oncancel = () => done("no"); d.showModal(); });

export async function unlock(uid, call) {
  const remote = (await call("/api/e2e/me")).item, saved = await store("readonly", (s) => s.get(uid));
  if (saved && saved.pub === remote?.pub) return saved;
  let fresh = !remote;
  for (;;) {
    const { action, password } = await ask(fresh);
    if (action === "no") throw new Error("Mesajele criptate rămân blocate.");
    if (action === "reset") { if (confirm("Creezi chei noi? Mesajele criptate vechi se pierd definitiv.")) fresh = true; continue; }
    let pub, raw;
    if (fresh) {
      if (password.length < 10) { alert("Minimum 10 caractere."); continue; }
      const pair = await C.generateKey(curve, true, ["deriveKey"]), salt = rnd(16);
      pub = b64(await C.exportKey("raw", pair.publicKey)); raw = await C.exportKey("pkcs8", pair.privateKey);
      await call("/api/e2e/me", { pub, vault: JSON.stringify({ salt: b64(salt), ...(await seal(await fromPassword(password, salt), raw)) }), reset: !!remote });
    } else {
      const vault = JSON.parse(remote.vault); pub = remote.pub;
      try { raw = await open(await fromPassword(password, un(vault.salt)), vault); } catch { alert("Parolă greșită."); continue; }
    }
    const me = { pub, key: await C.importKey("pkcs8", raw, curve, false, ["deriveKey"]) };
    await store("readwrite", (s) => s.put(me, uid)); return me;
  }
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
