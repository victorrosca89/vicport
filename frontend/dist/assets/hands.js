const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

// Câte degete sunt ridicate: vârful e mai departe de încheietură decât articulația mijlocie, iar degetul e întins.
const fingers = (p) => {
  const wrist = p[0], palm = dist(p[0], p[9]) || 1e-6;
  const tips = [8, 12, 16, 20], mids = [6, 10, 14, 18];
  let n = tips.filter((t, i) => dist(p[t], wrist) > dist(p[mids[i]], wrist) * 1.05 && dist(p[t], p[mids[i]]) > palm * 0.35).length;
  if (dist(p[4], p[17]) > dist(p[3], p[17]) * 1.12 && dist(p[4], p[0]) > palm * 1.05) n++;
  return Math.min(5, n);
};
// Palmă deschisă, toate degetele apropiate (gestul „stop” / salut).
const together = (p) => [[8, 12], [12, 16], [16, 20]].every(([a, b]) => dist(p[a], p[b]) < dist(p[0], p[9]) * 0.32);

function dots(t, s) {
  const box = t.querySelector(".cl-circle"); if (!box) return;
  const NS = "http://www.w3.org/2000/svg"; let g = box.querySelector("svg");
  if (!g) { g = box.appendChild(document.createElementNS(NS, "svg")); g.setAttribute("preserveAspectRatio", "xMidYMid slice"); }
  const a = s.a > 0.2 && s.a < 5 ? s.a : 1; g.setAttribute("viewBox", `0 0 ${1000 * a} 1000`);
  g.replaceChildren(...(Array.isArray(s.p) ? s.p.slice(0, 42) : []).map((q, i) => {
    const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", Number(q?.[0]) * a); c.setAttribute("cy", Number(q?.[1])); c.setAttribute("r", i % 21 && i % 21 % 4 === 0 ? 24 : 12); return c;
  }));
}

// hands(tile, onChat, onState) — numără degetele arătate spre cameră (123P) și gestul de mână ridicată.
export function hands(tile, onChat, onState) {
  const links = new Set(); let on = false, manual = false, model = null, loading = false, seen = 0, count = null, gesture = false, busy = false, stopped = false, lastErrAt = 0;
  const badge = (t, s) => {
    let b = t.querySelector(".cl-count");
    if (!b) { b = document.createElement("b"); b.className = "cl-count"; b.setAttribute("aria-live", "polite"); t.append(b); }
    const txt = s.hand || s.n != null ? "✋" + (s.n != null ? " " + s.n : "") : "";
    if (b.textContent !== txt) b.textContent = txt;
    b.hidden = !txt; b.classList.toggle("num", s.n != null && s.n > 0);
  };
  const publish = (state) => links.forEach((c) => { if (c.readyState === "open") try { c.send(JSON.stringify(state)); } catch {} });

  const sample = () => {
    const v = tile.querySelector("video"), out = { n: on ? count ?? 0 : null, hand: manual || gesture, p: [], a: 1 };
    if (on && model && v && !busy && v.readyState >= 2 && v.videoWidth) {
      busy = true;
      try {
        count = null; gesture = false;
        const res = model.detectForVideo(v, performance.now()), found = res?.landmarks || [];
        const a = v.videoWidth / v.videoHeight; out.a = a;
        out.p = found.flat().map((q) => [Math.round(q.x * 1000), Math.round(q.y * 1000)]);
        const flat = found.length === 1 && fingers(found[0]) === 5 && together(found[0]);
        seen = flat ? seen + 1 : 0; gesture = seen >= 7;
        if (found.length && !flat) count = Math.min(10, found.reduce((sum, p) => sum + fingers(p), 0));
      } catch (e) {
        busy = false; const now = Date.now();
        if (now - lastErrAt > 5000) { lastErrAt = now; console.warn("123P:", e); }
      }
      busy = false;
    } else { count = null; gesture = false; }
    out.n = on ? count ?? 0 : null; out.hand = manual || gesture;
    dots(tile, out); badge(tile, out); publish(out);
  };
  const timer = setInterval(() => { if (!stopped) sample(); }, 150);

  const use = (c, t) => {
    links.add(c);
    c.onmessage = (e) => { try {
      const s = JSON.parse(e.data || "{}");
      if (typeof s.m === "string") return onChat?.(String(s.who || "").slice(0, 40), s.m.slice(0, 1000));
      const st = { n: Number.isInteger(s.n) ? s.n : null, hand: !!s.hand, p: Array.isArray(s.p) ? s.p : [], a: Number(s.a) || 1 };
      badge(t, st); dots(t, st); t.classList.toggle("hand-up", st.hand);
    } catch {} };
    c.onclose = () => links.delete(c);
  };

  return {
    link(p, offerer) { if (offerer) use(p.pc.createDataChannel("vp-hands"), p.t); else p.pc.ondatachannel = (e) => e.channel.label === "vp-hands" && use(e.channel, p.t); },
    say(who, m) { let sent = 0; links.forEach((c) => { if (c.readyState === "open") { c.send(JSON.stringify({ who, m })); sent++; } }); return sent; },
    raise() { manual = !manual; sample(); return manual; },
    setManual(v) { manual = !!v; sample(); },
    get active() { return on; },
    async count() {
      if (stopped) throw new Error("Apelul s-a încheiat.");
      if (on) { on = false; count = null; gesture = false; seen = 0; sample(); onState?.(false); return false; }
      if (loading) return false;
      loading = true; onState?.(true, { loading: true });
      try {
        if (!model) {
          let m, files;
          try {
            m = await import(/* @vite-ignore */ CDN + "/vision_bundle.mjs");
            files = await m.FilesetResolver.forVisionTasks(CDN + "/wasm");
          } catch { throw new Error("biblioteca MediaPipe nu s-a putut încărca (verifică conexiunea la internet)"); }
          model = await m.HandLandmarker.createFromOptions(files, { runningMode: "VIDEO", numHands: 2, minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.4, baseOptions: { modelAssetPath: MODEL, delegate: "GPU" } })
            .catch(() => m.HandLandmarker.createFromOptions(files, { runningMode: "VIDEO", numHands: 2, baseOptions: { modelAssetPath: MODEL } }));
        }
        on = true; seen = 0; gesture = false; count = null;
        onState?.(true); return true;
      } catch (e) { on = false; model = null; onState?.(false, { error: e }); throw e; }
      finally { loading = false; }
    },
    stop() { stopped = true; clearInterval(timer); links.clear(); on = false; },
  };
}
