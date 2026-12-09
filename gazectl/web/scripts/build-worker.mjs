// Bundles src/worker.js with everything it imports (MediaPipe tasks-vision, the eye model
// and onnxruntime-web) into ONE file, assets/gazectl-worker.js, which copy-assets.mjs puts
// next to the other self-hosted assets. Why a prebuilt file: bundlers treat a worker inside
// a package differently (Next's Turbopack copied it unbundled, so its imports failed);
// a plain URL works everywhere. Run after changing src/worker.js, core.js or blazegaze.js.
import { build } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
await build({
  root, logLevel: "warn", configFile: false,
  // ort.min.mjs, not the default "bundle" build: the bundle inlines the 29 MB wasm as
  // base64; this one fetches it from the self-hosted ort/ folder (wasmPaths).
  resolve: { alias: { "onnxruntime-web": fileURLToPath(new URL("../node_modules/onnxruntime-web/dist/ort.min.mjs", import.meta.url)) } },
  build: {
    outDir: "assets", emptyOutDir: false, minify: true, target: "es2022",
    lib: { entry: "src/worker.js", formats: ["es"], fileName: () => "gazectl-worker.js" },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
console.log("built assets/gazectl-worker.js");
