package sg.hackrift.gazectl

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.Matrix
import android.os.SystemClock
import android.util.Log
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleService
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.facelandmarker.FaceLandmarker
import com.google.mediapipe.tasks.vision.facelandmarker.FaceLandmarkerResult
import sg.hackrift.gazecore.Landmarks
import sg.hackrift.gazecore.Pt
import java.util.concurrent.Executors

/**
 * Front camera -> MediaPipe Face Landmarker -> GazeFeatures on GazeBus.
 *
 * A LifecycleService so CameraX can bind to it like to an Activity. Runs as a
 * foreground service of type "camera": the persistent notification is the price
 * Android charges for using the camera when no activity is visible, and it doubles
 * as an honest "camera is on" indicator for the user.
 */
class GazeCameraService : LifecycleService() {
    private var landmarker: FaceLandmarker? = null
    private val exec = Executors.newSingleThreadExecutor()
    private var frameNo = 0L
    private val debuggable by lazy { (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0 }
    // Health counters, logged every 2 s: "is the camera delivering, and is a face found?"
    // is the first question when eye control seems dead on a new phone.
    @Volatile private var faceFrames = 0
    @Volatile private var noFaceFrames = 0
    private var statT0 = 0L
    private var statFrames = 0L

    // Eye model for the per-user personal head; optional: without it tracking runs as before.
    private var blaze: BlazeGazeRunner? = null
    @Volatile private var blazeOk = 0; @Volatile private var blazeMsSum = 0.0; @Volatile private var lastHidden: DoubleArray? = null
    private var blazeLastT = 0L
    @Volatile private var blazeBusy = false
    private val eyeExec = java.util.concurrent.Executors.newSingleThreadExecutor()

    override fun onCreate() {
        super.onCreate()
        blaze = runCatching { BlazeGazeRunner(this) }.onFailure { Log.w(TAG, "eye model unavailable: $it") }.getOrNull()
        if (debuggable) eyeModelSelftest()
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("gaze", "Eye tracking", NotificationManager.IMPORTANCE_LOW))
        val n = Notification.Builder(this, "gaze").setContentTitle("Eye control is on")
            .setContentText("Camera frames stay on this phone").setSmallIcon(android.R.drawable.ic_menu_view).build()
        startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA)

        landmarker = try { FaceLandmarker.createFromOptions(this, FaceLandmarker.FaceLandmarkerOptions.builder()
            .setBaseOptions(BaseOptions.builder().setModelAssetPath("face_landmarker.task").build())
            .setRunningMode(RunningMode.LIVE_STREAM)   // async: never blocks the camera pipeline
            .setNumFaces(2)   // must SEE a second face to lock (FaceGuard); ~3 ms extra
            .setOutputFacialTransformationMatrixes(true)
            .setOutputFaceBlendshapes(true)   // jawOpen / browInnerUp for the optional FaceClick
            .setResultListener(this::onResult)
            .setErrorListener { e -> Log.w(TAG, "landmarker error", e); GazeBus.publish(null) }
            .build())
        } catch (e: Throwable) {
            // No MediaPipe native library for this CPU (or a broken model asset): keep the
            // app alive and say so, instead of crash-looping the accessibility service.
            Log.e(TAG, "face tracking unavailable on this device", e)
            nm.notify(1, Notification.Builder(this, "gaze").setContentTitle("Eye tracking unavailable")
                .setContentText("This phone's processor is not supported").setSmallIcon(android.R.drawable.ic_menu_view).build())
            stopSelf()
            return
        }

        val providerF = ProcessCameraProvider.getInstance(this)
        providerF.addListener({
            val analysis = ImageAnalysis.Builder()
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)  // drop frames rather than lag
                .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_RGBA_8888)
                .build()
            analysis.setAnalyzer(exec, ::analyze)
            providerF.get().unbindAll()
            // No front camera (an emulator without a webcam, a camera held by another app):
            // say so and stay alive instead of crash-looping the accessibility service.
            try {
                providerF.get().bindToLifecycle(this, CameraSelector.DEFAULT_FRONT_CAMERA, analysis)
            } catch (e: IllegalArgumentException) {
                Log.e(TAG, "no front camera", e)
                getSystemService(NotificationManager::class.java).notify(1, Notification.Builder(this, "gaze")
                    .setContentTitle("No front camera found").setContentText("Eye control needs the front camera")
                    .setSmallIcon(android.R.drawable.ic_menu_view).build())
            }
        }, ContextCompat.getMainExecutor(this))
    }

    private var lastW = 1; private var lastH = 1

    private fun analyze(img: ImageProxy) {
        img.use {
            frameNo++
            logStats()
            // Tiered tracking: asleep we only need a presence check, so analyse 1 in 6
            // frames (~5 fps). Camera stays open because reopening takes ~1 s.
            if (GazeBus.lowPower && frameNo % 6 != 0L) return
            var bmp: Bitmap = it.toBitmap()
            val rot = it.imageInfo.rotationDegrees
            if (rot != 0) bmp = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, Matrix().apply { postRotate(rot.toFloat()) }, true)
            lastW = bmp.width; lastH = bmp.height
            // Debug builds only: keep the latest analysed frame so `adb exec-out run-as
            // sg.hackrift.gazectl cat cache/last_frame.jpg` shows exactly what the model sees.
            if (debuggable && frameNo % 60 == 0L) runCatching {
                java.io.File(cacheDir, "last_frame.jpg").outputStream().use { o -> bmp.compress(Bitmap.CompressFormat.JPEG, 80, o) }
            }
            landmarker?.detectAsync(BitmapImageBuilder(bmp).build(), SystemClock.uptimeMillis())
        }
    }

    private fun onResult(r: FaceLandmarkerResult, input: com.google.mediapipe.framework.image.MPImage) {
        val faces = r.faceLandmarks()
        if (faces.isEmpty()) { noFaceFrames++; GazeBus.publish(null); return }
        faceFrames++
        // Follow the biggest (closest) face: the user, not someone walking past.
        val i = faces.indices.maxByOrNull { k -> faces[k].maxOf { it.x() } - faces[k].minOf { it.x() } } ?: 0
        val lms = faces[i]
        val pts = lms.map { Pt(it.x() * lastW.toDouble(), it.y() * lastH.toDouble()) }
        val m = r.facialTransformationMatrixes().orElse(null)?.getOrNull(i)
        val t = SystemClock.uptimeMillis() / 1000.0
        val f = Landmarks.features(pts, Pt(lms[Landmarks.NOSE].x().toDouble(), lms[Landmarks.NOSE].y().toDouble()), m, t)
        val clipped = Landmarks.isClipped(lms.map { it.x().toDouble() }, lms.map { it.y().toDouble() })
        val bs = r.faceBlendshapes().orElse(null)?.getOrNull(i)
        val score = { name: String -> bs?.firstOrNull { it.categoryName() == name }?.score()?.toDouble() ?: 0.0 }
        val bz = blaze
        // The eye model runs on its own thread at most EYE_HZ times a second (113 ms a run
        // on the x86 emulator, ARM code translated); every frame uses its latest output.
        // The landmark pipeline therefore never waits for it, and a slow phone just gets
        // a slightly older hidden layer for the personal correction.
        val now = SystemClock.uptimeMillis()
        if (bz != null && m != null && !GazeBus.lowPower && !blazeBusy && now - blazeLastT >= 1000 / EYE_HZ) {
            blazeLastT = now; blazeBusy = true
            val bmp = runCatching { com.google.mediapipe.framework.image.BitmapExtractor.extract(input) }.getOrNull()
            if (bmp == null) blazeBusy = false else eyeExec.execute {
                val h = runCatching { bz.run(bmp, pts, m)?.second }
                    .onFailure { Log.w(TAG, "eye model frame failed: $it") }.getOrNull()
                if (h != null) { blazeOk++; blazeMsSum += bz.lastMs; lastHidden = h }
                blazeBusy = false
            }
        }
        val hidden = if (GazeBus.lowPower) null else lastHidden
        GazeBus.publish(f.copy(nFaces = faces.size, clipped = clipped, jawOpen = score("jawOpen"), browUp = score("browInnerUp"),
            cnnH = hidden))
    }

    /** Debug builds only: if cache/selftest_face.jpg exists (pushed with adb), run the face
     *  landmarker (still-image mode) and the eye model on it and log the outputs and the
     *  time per run, so the Android port can be checked against the desktop's numbers for
     *  the same image without a live face in front of the camera. */
    private fun eyeModelSelftest() {
        val file = java.io.File(cacheDir, "selftest_face.jpg")
        val bz = blaze ?: return
        if (!file.exists()) return
        Thread {
            runCatching {
                val bmp = android.graphics.BitmapFactory.decodeFile(file.path).copy(Bitmap.Config.ARGB_8888, false)
                FaceLandmarker.createFromOptions(this, FaceLandmarker.FaceLandmarkerOptions.builder()
                    .setBaseOptions(BaseOptions.builder().setModelAssetPath("face_landmarker.task").build())
                    .setRunningMode(RunningMode.IMAGE).setOutputFacialTransformationMatrixes(true)
                    // blendshapes on as in the live setup: with matrices but no blendshapes,
                    // tasks-vision 0.10.20 crashes in convertToTaskResult (index 3 of 3)
                    .setOutputFaceBlendshapes(true).build()).use { lm ->
                    val r = lm.detect(BitmapImageBuilder(bmp).build())
                    val face = r.faceLandmarks().firstOrNull() ?: run { Log.i(TAG, "selftest: no face found"); return@Thread }
                    val pts = face.map { Pt(it.x() * bmp.width.toDouble(), it.y() * bmp.height.toDouble()) }
                    val m = r.facialTransformationMatrixes().get()[0]
                    // Each variant 20 runs after 3 warm-ups: total and pre-processing ms, and
                    // how far its outputs are from the desktop-identical two-step warp.
                    fun bench(r: BlazeGazeRunner, direct: Boolean): Pair<DoubleArray, DoubleArray>? {
                        r.direct = direct
                        repeat(3) { r.run(bmp, pts, m) }
                        var out: Pair<DoubleArray, DoubleArray>? = null; var ms = 0.0; var prep = 0.0
                        repeat(20) { out = r.run(bmp, pts, m); ms += r.lastMs; prep += r.prepMs }
                        Log.i(TAG, "selftest: %s%s %.1f ms/run (prep %.1f), gaze_output=%s hidden=%s".format(
                            if (direct) "direct warp" else "two-step warp", if (r.usingNnapi) " NNAPI" else " CPU",
                            ms / 20, prep / 20, out?.first?.joinToString { "%.4f".format(it) },
                            out?.second?.take(4)?.joinToString { "%.3f".format(it) }))
                        return out
                    }
                    // its own runner: the service may stop (no camera on an emulator) mid-test
                    val own = BlazeGazeRunner(this, nnapi = false)
                    val ref = bench(own, false)
                    val fast = bench(own, true)
                    own.close()
                    if (ref != null && fast != null) Log.i(TAG, "selftest: direct vs two-step: gaze diff %.4f, hidden max diff %.4f".format(
                        Math.hypot(ref.first[0] - fast.first[0], ref.first[1] - fast.first[1]),
                        ref.second.indices.maxOf { Math.abs(ref.second[it] - fast.second[it]) }))
                    runCatching { BlazeGazeRunner(this, nnapi = true) }.getOrNull()?.let { nn -> bench(nn, true); nn.close() }
                }
            }.onFailure { Log.w(TAG, "selftest failed", it) }
        }.start()
    }

    private fun logStats() {
        val now = SystemClock.uptimeMillis()
        if (statT0 == 0L) { statT0 = now; statFrames = frameNo; return }
        val dt = now - statT0
        if (dt < 2000) return
        Log.i(TAG, "camera %.1f fps, %dx%d, face in %d / %d analysed frames%s".format(
            (frameNo - statFrames) * 1000.0 / dt, lastW, lastH, faceFrames, faceFrames + noFaceFrames,
            if (GazeBus.lowPower) " (low power)" else ""))
        if (blazeOk > 0) Log.i(TAG, "eye model %d frames, %.1f ms each, hidden[0..3]=%s".format(
            blazeOk, blazeMsSum / blazeOk, lastHidden?.take(4)?.joinToString { "%.2f".format(it) }))
        blazeOk = 0; blazeMsSum = 0.0
        statT0 = now; statFrames = frameNo; faceFrames = 0; noFaceFrames = 0
    }

    companion object { private const val TAG = "gazectl"; private const val EYE_HZ = 10 }

    override fun onDestroy() {
        landmarker?.close()
        eyeExec.shutdown()
        eyeExec.awaitTermination(1, java.util.concurrent.TimeUnit.SECONDS)   // a run in flight uses the session
        blaze?.close()
        exec.shutdown()
        super.onDestroy()
    }
}
