package sg.hackrift.gazectl

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import sg.hackrift.gazecore.BlazeGazeGeom
import sg.hackrift.gazecore.Pt
import java.nio.FloatBuffer

/**
 * BlazeGaze (WebEyeTrack, MIT) on ONNX Runtime: the same model and pre-processing as the
 * desktop (gazectl/appearance.py). Only its 16-number last hidden layer is used here, as
 * the input of the per-user PersonalHead (gazecore). The warp is a perspective map of
 * the face quad onto a 512x512 square (Matrix.setPolyToPoly with 4 points = the same
 * homography as cv2.findHomography on 4 points), then the eye strip is cut out and
 * scaled to 512x128.
 */
// NNAPI (the phone's NPU/GPU/DSP driver) with a CPU fallback: emulator selftest 137 ->
// 113 ms a run, same outputs. fp16 / int8 were not used: int8 (dynamic) ran 3.8x slower
// on the CPU (5.2 -> 19.6 ms on the desktop), and the fp16 converter could not produce a
// loadable graph for this model.
class BlazeGazeRunner(ctx: Context, nnapi: Boolean = true) {
    private val env = OrtEnvironment.getEnvironment()
    private val model = ctx.assets.open("blazegaze.onnx").use { it.readBytes() }
    /** NNAPI was tried and fell back to the CPU (or was not asked for). */
    var usingNnapi = false; private set
    private val session: OrtSession = run {
        if (nnapi) runCatching {
            env.createSession(model, OrtSession.SessionOptions().apply { addNnapi() }).also { usingNnapi = true }
        }.getOrNull() else null
    } ?: env.createSession(model, OrtSession.SessionOptions().apply {
        setIntraOpNumThreads(1)
        setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT)
    })
    private val square = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    private val canvas = Canvas(square)
    private val strip = Bitmap.createBitmap(512, 128, Bitmap.Config.ARGB_8888)
    private val stripCanvas = Canvas(strip)
    private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
    private val px = IntArray(512 * 128)
    private val fl = FloatArray(128 * 512 * 3)
    private val buf = FloatBuffer.wrap(fl)
    var lastMs = 0.0; private set
    var prepMs = 0.0; private set
    /** true: warp straight into the 512x128 strip (one resample); false (default): the
     *  desktop's two-step square + crop. Emulator selftest: direct saves 4.4 ms of ~140 ms
     *  but moves the output by 0.004 (beyond the 0.1 deg budget), so it stays off. */
    var direct = false

    /** lmPx: the 478 landmarks in pixels of `bmp`; mat: MediaPipe's column-major 4x4.
     *  Returns (gaze_output[2], hidden[16]) or null when the strip can't be cut out. */
    fun run(bmp: Bitmap, lmPx: List<Pt>, mat: FloatArray): Pair<DoubleArray, DoubleArray>? {
        val t0 = System.nanoTime()
        val q = BlazeGazeGeom.quad(lmPx)
        val src = floatArrayOf(q[0].x.toFloat(), q[0].y.toFloat(), q[1].x.toFloat(), q[1].y.toFloat(),
            q[2].x.toFloat(), q[2].y.toFloat(), q[3].x.toFloat(), q[3].y.toFloat())
        val dst = floatArrayOf(0f, 0f, 0f, 512f, 512f, 512f, 512f, 0f)
        val m = Matrix()
        if (!m.setPolyToPoly(src, 0, dst, 0, 4)) return null
        val ends = floatArrayOf(lmPx[BlazeGazeGeom.STRIP[0]].x.toFloat(), lmPx[BlazeGazeGeom.STRIP[0]].y.toFloat(),
            lmPx[BlazeGazeGeom.STRIP[1]].x.toFloat(), lmPx[BlazeGazeGeom.STRIP[1]].y.toFloat())
        m.mapPoints(ends)
        val top = ends[1].toInt().coerceIn(0, 511); val bottom = ends[3].toInt().coerceIn(1, 512)
        if (bottom - top < 4) return null
        if (direct) {
            m.postTranslate(0f, -top.toFloat())
            m.postScale(1f, 128f / (bottom - top))
            stripCanvas.drawColor(android.graphics.Color.BLACK)
            stripCanvas.drawBitmap(bmp, m, paint)
            strip.getPixels(px, 0, 512, 0, 0, 512, 128)
        } else {
            canvas.drawColor(android.graphics.Color.BLACK)
            canvas.drawBitmap(bmp, m, paint)
            Bitmap.createScaledBitmap(Bitmap.createBitmap(square, 0, top, 512, bottom - top), 512, 128, true)
                .getPixels(px, 0, 512, 0, 0, 512, 128)
        }
        var k = 0
        for (c in px) {
            fl[k++] = ((c shr 16) and 255) / 255f; fl[k++] = ((c shr 8) and 255) / 255f; fl[k++] = (c and 255) / 255f
        }
        buf.rewind()
        prepMs = (System.nanoTime() - t0) / 1e6
        val hv = BlazeGazeGeom.headVector(mat).map { it.toFloat() }.toFloatArray()
        val fo = BlazeGazeGeom.faceOrigin(mat).map { it.toFloat() }.toFloatArray()
        OnnxTensor.createTensor(env, buf, longArrayOf(1, 128, 512, 3)).use { img ->
            OnnxTensor.createTensor(env, FloatBuffer.wrap(hv), longArrayOf(1, 3)).use { h ->
                OnnxTensor.createTensor(env, FloatBuffer.wrap(fo), longArrayOf(1, 3)).use { f ->
                    session.run(mapOf("image" to img, "head_vector" to h, "face_origin_3d" to f),
                        setOf("gaze_output", "dense_1")).use { r ->
                        @Suppress("UNCHECKED_CAST")
                        val out = (r.get("gaze_output").get().value as Array<FloatArray>)[0]
                        @Suppress("UNCHECKED_CAST")
                        val hid = (r.get("dense_1").get().value as Array<FloatArray>)[0]
                        lastMs = (System.nanoTime() - t0) / 1e6
                        return out.map { it.toDouble() }.toDoubleArray() to hid.map { it.toDouble() }.toDoubleArray()
                    }
                }
            }
        }
    }

    fun close() { session.close() }
}
