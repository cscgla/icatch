// The eye model in the browser: WebEyeTrack's BlazeGaze (MIT, see BLAZEGAZE_LICENSE.txt),
// the same ONNX file and pre-processing as the desktop app (desktop/gazectl/appearance.py)
// so the per-user calibration sees the same numbers. It looks at the PIXELS of both eyes,
// not just a few landmark points, which carries vertical gaze our landmark features miss.
// Measured offline on MPIIFaceGaze with tools/mpii_eval.mjs (docs/IMPROVEMENTS.md).
// Runs on WebGPU when the browser has it, else WebAssembly (onnxruntime-web falls back).

const S = 512, STRIP_H = 128;

/** 3x3 homography mapping 4 src points onto 4 dst points (8x8 linear solve). */
export function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let c = 0; c < 8; c++) {   // Gaussian elimination with partial pivoting
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const k = A[r][c] / A[c][c];
      for (let j = c; j < 8; j++) A[r][j] -= k * A[c][j];
      b[r] -= k * b[c];
    }
  }
  const h = b.map((v, i) => v / A[i][i]);
  return [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
}

function invert3(m) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
}

const apply = (H, x, y) => { const w = H[2][0] * x + H[2][1] * y + H[2][2]; return [(H[0][0] * x + H[0][1] * y + H[0][2]) / w, (H[1][0] * x + H[1][1] * y + H[1][2]) / w]; };

/** img: {data (RGBA), width, height}; lm: 478 landmarks in pixels.
 *  -> Float32Array 128x512x3 in 0..1 (the strip across both eyes), or null.
 *  One resampling straight from the camera image instead of the desktop's warp + resize:
 *  same geometry, half the work. */
export function eyeStrip(img, lm) {
  const c = lm[4], src = [103, 150, 379, 332].map((i) => [lm[i].x + 0.4 * (lm[i].x - c.x), lm[i].y + 0.2 * (lm[i].y - c.y)]);
  const H = homography(src, [[0, 0], [0, S], [S, S], [S, 0]]);
  const top = Math.min(Math.max(Math.trunc(apply(H, lm[151].x, lm[151].y)[1]), 0), S - 1);
  const bottom = Math.min(Math.max(Math.trunc(apply(H, lm[195].x, lm[195].y)[1]), 1), S);
  if (bottom - top < 4) return null;
  const Hi = invert3(H), { data, width: W, height: Ht } = img, out = new Float32Array(STRIP_H * S * 3), sy = (bottom - top) / STRIP_H;
  for (let y = 0; y < STRIP_H; y++) {
    const fy = top + (y + 0.5) * sy - 0.5;
    for (let x = 0; x < S; x++) {
      const [px, py] = apply(Hi, x, fy), x0 = Math.floor(px), y0 = Math.floor(py), ax = px - x0, ay = py - y0, o = (y * S + x) * 3;
      if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= Ht) continue;   // outside the frame: black, as warpPerspective
      const i00 = (y0 * W + x0) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4;
      for (let k = 0; k < 3; k++)
        out[o + k] = ((data[i00 + k] * (1 - ax) + data[i10 + k] * ax) * (1 - ay) + (data[i01 + k] * (1 - ax) + data[i11 + k] * ax) * ay) / 255;
    }
  }
  return out;
}

/** MediaPipe's column-major 4x4 -> WebEyeTrack's head direction vector (appearance.head_vector). */
export function headVector(m) {
  const R = (r, c) => m[c * 4 + r], deg = 180 / Math.PI;
  const pitch = Math.asin(Math.min(1, Math.max(-1, -R(2, 0)))) * deg, yaw = Math.atan2(R(2, 1), R(2, 2)) * deg, roll = Math.atan2(R(1, 0), R(0, 0)) * deg;
  const hp = -yaw / deg, hy = pitch / deg, hr = roll / deg;
  const v = [Math.cos(hp) * Math.sin(hy), Math.sin(hp), -Math.cos(hp) * Math.cos(hy)], c = Math.cos(hr), s = Math.sin(hr);
  return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]];
}

export class BlazeGaze {
  /** base: URL of the folder copy-assets.mjs filled (blazegaze.onnx, ort/). */
  static async create(base) {
    const ort = await import("onnxruntime-web");
    ort.env.wasm.wasmPaths = base.replace(/\/?$/, "/") + "ort/";
    ort.env.wasm.numThreads = 1;   // a page has other work; one thread measured enough (~10 Hz)
    let session = null; const errors = [];
    for (const ep of ["webgpu", "wasm"]) {
      try { session = await ort.InferenceSession.create(base.replace(/\/?$/, "/") + "blazegaze.onnx", { executionProviders: [ep] }); break; } catch (e) { errors.push(`${ep}: ${e.message}`); }
    }
    if (!session) throw new Error("eye model could not start: " + errors.join("; "));
    const g = new BlazeGaze(); g.ort = ort; g.session = session; return g;
  }

  /** -> {out: [2], hid: [16]} or null. matrix: MediaPipe column-major 4x4. */
  async run(img, lm, matrix) {
    const strip = eyeStrip(img, lm);
    if (!strip || !matrix) return null;
    const T = this.ort.Tensor;
    const r = await this.session.run({
      image: new T("float32", strip, [1, STRIP_H, S, 3]),
      head_vector: new T("float32", Float32Array.from(headVector(matrix)), [1, 3]),
      face_origin_3d: new T("float32", Float32Array.from([-matrix[12], -matrix[13], -matrix[14]]), [1, 3]),
    }, ["gaze_output", "dense_1"]);
    return { out: Array.from(r.gaze_output.data), hid: Array.from(r.dense_1.data) };
  }
}
