package sg.hackrift.gazectl

import android.content.Context
import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject
import sg.hackrift.gazecore.Calibration
import sg.hackrift.gazecore.GazeFeatures

/**
 * In-process hub between the camera service, the accessibility service and the IME.
 * They all live in one process, so a plain singleton beats binders/broadcasts: no
 * serialisation per frame at 30 fps, and delivery is always on the main thread.
 */
object GazeBus {
    private val main = Handler(Looper.getMainLooper())
    private val listeners = mutableListOf<(GazeFeatures?) -> Unit>()

    /** Set by the accessibility service: true while asleep -> camera service drops to ~5 fps. */
    @Volatile var lowPower = true

    var speak: (String) -> Unit = {}
    var imeAction: (String) -> Unit = {}   // IME asks the controller for "ai" etc.
    var calibrate: (() -> Unit)? = null    // set while the accessibility service is running

    fun subscribe(l: (GazeFeatures?) -> Unit) { listeners += l }
    fun unsubscribe(l: (GazeFeatures?) -> Unit) { listeners -= l }

    fun publish(f: GazeFeatures?) = main.post { listeners.toList().forEach { it(f) } }

    // ---- persisted settings (app-private SharedPreferences) ----
    private fun prefs(c: Context) = c.getSharedPreferences("gazectl", Context.MODE_PRIVATE)
    fun apiKey(c: Context) = prefs(c).getString("api_key", "") ?: ""
    fun webhook(c: Context) = prefs(c).getString("webhook", "") ?: ""
    fun save(c: Context, key: String, v: String) = prefs(c).edit().putString(key, v).apply()

    fun saveCalibration(c: Context, cal: Calibration) {
        fun arr(a: DoubleArray) = JSONArray().apply { a.forEach { put(it) } }
        val o = JSONObject().put("wx", arr(cal.wx)).put("wy", arr(cal.wy)).put("mean", arr(cal.mean))
            .put("std", arr(cal.std)).put("ear", cal.earOpen).put("rmse", cal.rmsePx)
            .put("cv", cal.cvPx).put("lam", cal.lam)
        prefs(c).edit().putString("calibration", o.toString()).apply()
    }

    fun loadCalibration(c: Context): Calibration? {
        val s = prefs(c).getString("calibration", null) ?: return null
        return try {
            val o = JSONObject(s)
            fun arr(k: String) = o.getJSONArray(k).let { a -> DoubleArray(a.length()) { a.getDouble(it) } }
            val cal = Calibration(arr("wx"), arr("wy"), arr("mean"), arr("std"), o.getDouble("ear"), o.getDouble("rmse"),
                o.optDouble("cv", o.getDouble("rmse")), o.optDouble("lam", Calibration.RIDGE))
            // A calibration from an older model has a different number of weights:
            // force a fresh calibration rather than aim with weights that no longer fit.
            if (cal.wx.size != Calibration.N_X || cal.wy.size != Calibration.N_Y) null else cal
        } catch (e: org.json.JSONException) { null }
    }
}
