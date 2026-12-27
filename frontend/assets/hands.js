const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fingers = (p) => [8, 12, 16, 20].filter((t) => d(p[t], p[0]) > d(p[t - 2], p[0]) * 1.15).length + (d(p[4], p[17]) > d(p[3], p[17]) * 1.1 ? 1 : 0);
const together = (p) => [[8, 12], [12, 16], [16, 20]].every(([a, b]) => d(p[a], p[b]) < d(p[0], p[9]) * 0.3);

const dots = (t, s) => { const box = t.querySelector(".cl-circle"), NS = "http://www.w3.org/2000/svg"; let g = box.querySelector("svg"); if (!g) { g = box.appendChild(document.createElementNS(NS, "svg")); g.setAttribute("preserveAspectRatio", "xMidYMid slice"); }
  const a = s.a > 0.2 && s.a < 5 ? s.a : 1; g.setAttribute("viewBox", `0 0 ${1000 * a} 1000`);
  g.replaceChildren(...(Array.isArray(s.p) ? s.p.slice(0, 42) : []).map((q, i) => { const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", Number(q?.[0]) * a); c.setAttribute("cy", Number(q?.[1])); c.setAttribute("r", i % 21 && i % 21 % 4 === 0 ? 24 : 12); return c; })); };

export function hands(tile, onChat) {
  const links = new Set(); let on = false, manual = false, model, seen = 0, count = null, gesture = false, busy = false;
  const badge = (t, s) => { let b = t.querySelector(".cl-count"); if (!b) { b = document.createElement("b"); b.className = "cl-count"; t.append(b); } b.textContent = [s.hand ? "Mână sus" : "", s.n ?? ""].join(" ").trim(); b.hidden = !b.textContent; };
  const timer = setInterval(() => {
    const v = tile.querySelector("video");
    count = null; gesture = false; let points = [], aspect = 1;
    if (on && model && v.videoWidth && !busy) {
      const found = model.detectForVideo(v, performance.now()).landmarks;
      aspect = v.videoWidth / v.videoHeight; points = found.flat().map((q) => [Math.round(q.x * 1000), Math.round(q.y * 1000)]);
      const flat = found.length === 1 && fingers(found[0]) === 5 && together(found[0]);
      seen = flat ? seen + 1 : 0; gesture = seen >= 7;
      if (found.length && !flat) count = found.reduce((sum, p) => sum + fingers(p), 0);
    }
    const state = { n: on ? count ?? 0 : null, hand: manual || gesture, p: points, a: aspect };
    dots(tile, state);
    badge(tile, state);
    links.forEach((c) => c.readyState === "open" && c.send(JSON.stringify(state)));
  }, 150);
  const use = (c, t) => { links.add(c); c.onmessage = (e) => { try { const s = JSON.parse(e.data); if (typeof s.m === "string") return onChat(String(s.who).slice(0, 40), s.m.slice(0, 1000)); badge(t, { n: Number.isInteger(s.n) ? s.n : null, hand: !!s.hand }); dots(t, s); } catch {} }; c.onclose = () => links.delete(c); };
  return {
    link(p, offerer) { if (offerer) use(p.pc.createDataChannel("vp"), p.t); else p.pc.ondatachannel = (e) => use(e.channel, p.t); },
    say(who, m) { let sent = 0; links.forEach((c) => { if (c.readyState === "open") { c.send(JSON.stringify({ who, m })); sent++; } }); return sent; },
    raise() { manual = !manual; return manual; },
    async count() {
      if (!on && !model) { busy = true; try { const m = await import(CDN + "/vision_bundle.mjs"), files = await m.FilesetResolver.forVisionTasks(CDN + "/wasm");
        model = await m.HandLandmarker.createFromOptions(files, { runningMode: "VIDEO", numHands: 2, baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" } }); } finally { busy = false; } }
      return (on = !on);
    },
    stop() { clearInterval(timer); links.clear(); },
  };
}
