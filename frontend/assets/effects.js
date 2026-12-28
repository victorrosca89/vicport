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
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export async function effects(source) {
  const v = document.createElement("video"); v.muted = v.playsInline = true; v.srcObject = new MediaStream([source]); await v.play();
  // Ieșirea păstrează proporția 16:9 a camerei, ca imaginea să nu fie mărită artificial.
  const OW = 960, OH = 540, AR = OW / OH;
  const out = canvas(OW, OH), frame = canvas(OW, OH), person = canvas(OW, OH), mask = canvas(OW, OH), tiny = canvas(160, 90);
  const small = canvas(256, 144), m2 = mask.getContext("2d"); let data, busyUntil = 0;
  const o = out.getContext("2d"), f = frame.getContext("2d"), p = person.getContext("2d");
  const state = { center: false, bg: null };
  let goal, now, n = 0;
  const draw = () => {
    const W = v.videoWidth, H = v.videoHeight; if (!W || !H || performance.now() < busyUntil) return;
    const maxH = Math.min(H, W / AR);
    const middle = { x: W / 2, y: H / 2, s: maxH }; now ||= { ...middle }; goal ||= middle;
    if (!state.center) goal = middle;
    else if (++n % 4 === 0) {
      const face = detector.detectForVideo(v, performance.now()).detections.map((d) => d.boundingBox).sort((a, b) => b.width - a.width)[0];
      const next = face ? { x: face.originX + face.width / 2, y: face.originY + face.height / 2, s: Math.min(maxH, Math.max(face.width * 3.1 / AR, maxH * 0.72)) } : middle;
      if (Math.hypot(next.x - goal.x, next.y - goal.y) > maxH * 0.04 || Math.abs(next.s - goal.s) > maxH * 0.08) goal = next;
    }
    for (const k of ["x", "y", "s"]) now[k] += (goal[k] - now[k]) * 0.09;
    const cw = Math.min(W, now.s * AR), ch = Math.min(H, now.s);
    const at = (c, max, size) => Math.min(Math.max(c - size / 2, 0), Math.max(0, max - size));
    f.drawImage(v, at(now.x, W, cw), at(now.y, H, ch), cw, ch, 0, 0, OW, OH);
    if (!state.bg) return o.drawImage(frame, 0, 0);
    const began = performance.now(); small.getContext("2d").drawImage(frame, 0, 0, 256, 144);
    segmenter.segmentForVideo(small, began, (r) => {
      const m = r.confidenceMasks[0], values = m.getAsFloat32Array(); mask.width = m.width; mask.height = m.height;
      if (data?.width !== m.width) data = new ImageData(m.width, m.height); const px = data.data; for (let i = 0; i < values.length; i++) px[i * 4 + 3] = values[i] * 255; m2.putImageData(data, 0, 0);
      p.globalCompositeOperation = "copy"; p.drawImage(frame, 0, 0); p.globalCompositeOperation = "destination-in"; p.drawImage(mask, 0, 0, OW, OH);
      if (state.bg === "blur") { tiny.getContext("2d").drawImage(frame, 0, 0, 160, 90); o.imageSmoothingQuality = "high"; o.drawImage(tiny, 0, 0, OW, OH); }
      else { const i = state.bg, k = Math.max(OW / i.width, OH / i.height); o.drawImage(i, (OW - i.width * k) / 2, (OH - i.height * k) / 2, i.width * k, i.height * k); }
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
