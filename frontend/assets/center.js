// Încadrare automată: găsește fața cea mai mare și o ține stabil în mijloc.
const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
let detector;
async function load() {
  const { FaceDetector, FilesetResolver } = await import(CDN + "/vision_bundle.mjs");
  return FaceDetector.createFromOptions(await FilesetResolver.forVisionTasks(CDN + "/wasm"), { runningMode: "VIDEO",
    baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite" } });
}
export async function center(source) {
  detector ||= await load();
  const v = document.createElement("video"); v.muted = v.playsInline = true; v.srcObject = new MediaStream([source]); await v.play();
  const c = document.createElement("canvas"); c.width = c.height = 720; const g = c.getContext("2d");
  let goal, now, n = 0;
  const timer = setInterval(() => {
    const W = v.videoWidth, H = v.videoHeight, side = Math.min(W, H); if (!side) return;
    const middle = { x: W / 2, y: H / 2, s: side }; goal ||= middle; now ||= { ...middle };
    if (++n % 4 === 0) {
      const f = detector.detectForVideo(v, performance.now()).detections.map((d) => d.boundingBox).sort((a, b) => b.width - a.width)[0];
      const next = f ? { x: f.originX + f.width / 2, y: f.originY + f.height / 2, s: Math.min(side, Math.max(f.width * 2.6, side * 0.55)) } : middle;
      // zonă moartă: mișcările mici nu deplasează cadrul
      if (Math.hypot(next.x - goal.x, next.y - goal.y) > side * 0.04 || Math.abs(next.s - goal.s) > side * 0.08) goal = next;
    }
    for (const k of ["x", "y", "s"]) now[k] += (goal[k] - now[k]) * 0.09;
    const clamp = (p, max) => Math.min(Math.max(p - now.s / 2, 0), max - now.s);
    g.drawImage(v, clamp(now.x, W), clamp(now.y, H), now.s, now.s, 0, 0, 720, 720);
  }, 42);
  const track = c.captureStream(24).getVideoTracks()[0];
  return { track, stop: () => { clearInterval(timer); track.stop(); v.srcObject = null; } };
}
