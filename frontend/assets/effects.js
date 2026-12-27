const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
let detector, segmenter;
async function load(bg) {
  const m = await import(CDN + "/vision_bundle.mjs"), files = await m.FilesetResolver.forVisionTasks(CDN + "/wasm");
  // Placa video întâi (mult mai fluid), procesorul ca rezervă.
  const make = async (T, path, extra) => { const build = (delegate) => T.createFromOptions(files, { runningMode: "VIDEO", baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/" + path, delegate }, ...extra });
    try { return await build("GPU"); } catch { return build("CPU"); } };
  if (bg) segmenter ||= await make(m.ImageSegmenter, "image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite", { outputConfidenceMasks: true });
  else detector ||= await make(m.FaceDetector, "face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite");
}
const canvas = (s) => { const c = document.createElement("canvas"); c.width = c.height = s; return c; };
export async function effects(source) {
  const v = document.createElement("video"); v.muted = v.playsInline = true; v.srcObject = new MediaStream([source]); await v.play();
  const S = 540, out = canvas(S), frame = canvas(S), person = canvas(S), mask = canvas(S), tiny = canvas(90);
  const small = canvas(256), m2 = mask.getContext("2d"); let data, busyUntil = 0;
  const o = out.getContext("2d"), f = frame.getContext("2d"), p = person.getContext("2d");
  const state = { center: false, bg: null };
  let goal, now, n = 0;
  const draw = () => {
    const W = v.videoWidth, H = v.videoHeight, side = Math.min(W, H); if (!side || performance.now() < busyUntil) return;
    const middle = { x: W / 2, y: H / 2, s: side }; now ||= { ...middle }; goal ||= middle;
    if (!state.center) goal = middle;
    else if (++n % 4 === 0) {
      const face = detector.detectForVideo(v, performance.now()).detections.map((d) => d.boundingBox).sort((a, b) => b.width - a.width)[0];
      const next = face ? { x: face.originX + face.width / 2, y: face.originY + face.height / 2, s: Math.min(side, Math.max(face.width * 2.6, side * 0.55)) } : middle;
      if (Math.hypot(next.x - goal.x, next.y - goal.y) > side * 0.04 || Math.abs(next.s - goal.s) > side * 0.08) goal = next;
    }
    for (const k of ["x", "y", "s"]) now[k] += (goal[k] - now[k]) * 0.09;
    const at = (c, max) => Math.min(Math.max(c - now.s / 2, 0), max - now.s);
    f.drawImage(v, at(now.x, W), at(now.y, H), now.s, now.s, 0, 0, S, S);
    if (!state.bg) return o.drawImage(frame, 0, 0);
    const began = performance.now(); small.getContext("2d").drawImage(frame, 0, 0, 256, 256);
    segmenter.segmentForVideo(small, began, (r) => {
      const m = r.confidenceMasks[0], values = m.getAsFloat32Array(); mask.width = m.width; mask.height = m.height;
      if (data?.width !== m.width) data = new ImageData(m.width, m.height); const px = data.data; for (let i = 0; i < values.length; i++) px[i * 4 + 3] = values[i] * 255; m2.putImageData(data, 0, 0);
      p.globalCompositeOperation = "copy"; p.drawImage(frame, 0, 0); p.globalCompositeOperation = "destination-in"; p.drawImage(mask, 0, 0, S, S);
      if (state.bg === "blur") { tiny.getContext("2d").drawImage(frame, 0, 0, 90, 90); o.imageSmoothingQuality = "high"; o.drawImage(tiny, 0, 0, S, S); }
      else { const i = state.bg, k = Math.max(S / i.width, S / i.height); o.drawImage(i, (S - i.width * k) / 2, (S - i.height * k) / 2, i.width * k, i.height * k); }
      o.drawImage(person, 0, 0);
    });
    // Pe un dispozitiv lent sărim cadre, ca imaginea să nu rămână în urmă.
    const took = performance.now() - began; busyUntil = took > 40 ? performance.now() + took : 0;
  };
  draw(); // Ceasul rulează într-un worker: tabul ascuns nu încetinește centrarea.
  const url = URL.createObjectURL(new Blob(["setInterval(() => postMessage(0), 42)"])), timer = new Worker(url); URL.revokeObjectURL(url); timer.onmessage = draw;
  const track = out.captureStream(24).getVideoTracks()[0];
  return { track, state, async set(change) { if (change.center) await load(false); if (change.bg) await load(true); Object.assign(state, change); },
    stop: () => { timer.terminate(); track.stop(); v.srcObject = null; } };
}
