// Copies what the in-browser tracker loads into a folder your site serves (default
// public/gazectl): the MediaPipe WebAssembly runtime and the face landmark model.
// Self-hosted on purpose: no request to a CDN, so nothing about the user leaves the site.
//   node node_modules/@gazectl/web/scripts/copy-assets.mjs public/gazectl
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const out = resolve(process.argv[2] || "public/gazectl");
const req = createRequire(import.meta.url);
const vision = dirname(req.resolve("@mediapipe/tasks-vision"));   // package root (it exports no package.json)
mkdirSync(out, { recursive: true });
cpSync(join(vision, "wasm"), join(out, "wasm"), { recursive: true });
const model = join(out, "face_landmarker.task");
if (!existsSync(model)) {
  // Google's official MediaPipe model (Apache-2.0), the same file the Android app ships.
  const url = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
  const r = await fetch(url);
  if (!r.ok) throw new Error(`model download failed: ${r.status}`);
  writeFileSync(model, Buffer.from(await r.arrayBuffer()));
}
// The eye model (WebEyeTrack's BlazeGaze, MIT) and onnxruntime-web's WebAssembly runtime:
// the one build (jsep: WebGPU + WebAssembly) the onnxruntime-web bundle loads.
const here = dirname(fileURLToPath(import.meta.url));
for (const f of ["blazegaze.onnx", "BLAZEGAZE_LICENSE.txt", "gazectl-worker.js"]) cpSync(join(here, "..", "assets", f), join(out, f));
const ort = join(dirname(req.resolve("onnxruntime-web")), "");
mkdirSync(join(out, "ort"), { recursive: true });
for (const f of ["ort-wasm-simd-threaded.jsep.mjs", "ort-wasm-simd-threaded.jsep.wasm"])
  cpSync(join(ort, f), join(out, "ort", f));
console.log("gazectl assets in", out);
