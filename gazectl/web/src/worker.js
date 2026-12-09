// The tracker off the page's main thread: MediaPipe FaceLandmarker and the BlazeGaze eye
// model run here, on frames the page sends as ImageBitmaps. The page gets back only the
// gaze features (a few numbers per frame), so scrolling and clicks stay smooth.
// tools/perf.mjs measures the main thread's cost per frame with and without it.
import { features } from "./core.js";

// tasks-vision loads its WebAssembly glue with importScripts(), which a module worker
// does not allow. A synchronous fetch + global eval does the same job (workers may use
// synchronous XHR); the URL is the page's own self-hosted wasm folder.
self.importScripts = (...urls) => {
  for (const u of urls) {
    const x = new XMLHttpRequest(); x.open("GET", u, false); x.send();
    if (x.status !== 200) throw new Error(`load ${u}: ${x.status}`);
    (0, eval)(x.responseText);
  }
};

const EYE_HZ = 10;
let lm = null, eye = null, canvas = null, eyeT = -1, eyeBusy = false, eyeOut = null;

async function init(o) {
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const fs = await FilesetResolver.forVisionTasks(new URL(o.wasmPath, o.origin).href);
  lm = await FaceLandmarker.createFromOptions(fs, {
    baseOptions: { modelAssetPath: new URL(o.modelPath, o.origin).href, delegate: o.delegate || "GPU" },
    runningMode: "VIDEO", numFaces: 1, outputFacialTransformationMatrixes: true,
  });
  if (o.eyeModel) {
    try {
      const { BlazeGaze } = await import("./blazegaze.js");
      eye = await BlazeGaze.create(new URL(o.eyeModelPath, o.origin).href);
    } catch (e) { eye = null; postMessage({ type: "warn", message: "eye model off: " + e.message }); }
  }
}

function frame({ bitmap, t }) {
  const W = bitmap.width, H = bitmap.height, r = lm.detectForVideo(bitmap, t * 1000);
  const lms = r.faceLandmarks?.[0];
  if (!lms) { bitmap.close(); return postMessage({ type: "frame", t, f: null }); }
  const px = lms.map((p) => ({ x: p.x * W, y: p.y * H })), mat = r.facialTransformationMatrixes?.[0]?.data;
  const f = features(px, mat);
  if (eye && !eyeBusy && t - eyeT >= 1 / EYE_HZ && mat) {
    eyeBusy = true; eyeT = t;
    canvas ||= new OffscreenCanvas(W, H);
    if (canvas.width !== W) { canvas.width = W; canvas.height = H; }
    const x = canvas.getContext("2d", { willReadFrequently: true });
    x.drawImage(bitmap, 0, 0);
    const img = x.getImageData(0, 0, W, H);
    eye.run(img, px, Array.from(mat)).then((o) => { if (o) eyeOut = { ...o, t }; }).catch(() => {}).finally(() => { eyeBusy = false; });
  }
  bitmap.close();
  const fresh = eyeOut && t - eyeOut.t < 0.35;
  f.cnn = fresh ? eyeOut.out : [NaN, NaN]; f.hid = fresh ? eyeOut.hid : null;
  postMessage({ type: "frame", t, f, eye: !!eye });
}

onmessage = async (m) => {
  const d = m.data;
  try {
    if (d.type === "init") { await init(d); postMessage({ type: "ready", eye: !!eye }); }
    else if (d.type === "frame") frame(d);
    else if (d.type === "close") { lm?.close(); lm = null; close(); }
  } catch (e) { d.bitmap?.close?.(); postMessage({ type: "error", message: e.message || String(e) }); }
};
