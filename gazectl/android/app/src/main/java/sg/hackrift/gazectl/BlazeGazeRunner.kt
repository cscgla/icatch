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
class BlazeGazeRunner(ctx: Context) {
    private val env = OrtEnvironment.getEnvironment()
    private val session: OrtSession = env.createSession(
        ctx.assets.open("blazegaze.onnx").use { it.readBytes() },
        OrtSession.SessionOptions().apply { setIntraOpNumThreads(1) })
    private val square = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888)
    private val canvas = Canvas(square)
    private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
    private val px = IntArray(512 * 128)
    private val buf = FloatBuffer.allocate(128 * 512 * 3)
    var lastMs = 0.0; private set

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
        canvas.drawColor(android.graphics.Color.BLACK)
        canvas.drawBitmap(bmp, m, paint)
        val ends = floatArrayOf(lmPx[BlazeGazeGeom.STRIP[0]].x.toFloat(), lmPx[BlazeGazeGeom.STRIP[0]].y.toFloat(),
            lmPx[BlazeGazeGeom.STRIP[1]].x.toFloat(), lmPx[BlazeGazeGeom.STRIP[1]].y.toFloat())
        m.mapPoints(ends)
        val top = ends[1].toInt().coerceIn(0, 511); val bottom = ends[3].toInt().coerceIn(1, 512)
        if (bottom - top < 4) return null
        val strip = Bitmap.createScaledBitmap(Bitmap.createBitmap(square, 0, top, 512, bottom - top), 512, 128, true)
        strip.getPixels(px, 0, 512, 0, 0, 512, 128)
        buf.rewind()
        for (c in px) { buf.put(((c shr 16) and 255) / 255f); buf.put(((c shr 8) and 255) / 255f); buf.put((c and 255) / 255f) }
        buf.rewind()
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
