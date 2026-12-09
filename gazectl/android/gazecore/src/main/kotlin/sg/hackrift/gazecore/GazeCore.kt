// Platform-free gaze logic, ported 1:1 from the desktop Python (filters.py,
// calibration.py, gestures.py, snapping.py). Kept in a plain Kotlin/JVM module with
// no Android imports so it can be unit-tested on any machine and so a fix in the
// rules is made once, not separately for camera code and UI code.
package sg.hackrift.gazecore

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sign
import kotlin.math.sqrt

data class Pt(val x: Double, val y: Double)

data class GazeFeatures(
    val t: Double, val h: Double, val v: Double, val yaw: Double, val pitch: Double,
    val tx: Double, val ty: Double, val ear: Double,
    val nFaces: Int = 1,   // >1 locks control (FaceGuard)
    val clipped: Boolean = false,   // face runs off the edge of the camera picture (see Landmarks.isClipped)
    val jawOpen: Double = 0.0,   // MediaPipe blendshape scores 0..1 for FaceClick; not in vector()
    val browUp: Double = 0.0,
    val cnnH: DoubleArray? = null,   // BlazeGaze's 16-d last hidden layer (PersonalHead); not in vector()
) {
    fun vector() = doubleArrayOf(h, v, yaw, pitch, tx, ty)
}

object Landmarks {
    // Same indices as desktop/gazectl/tracker.py; see there for why corners are ordered left->right.
    val R_CORNERS = 33 to 133
    val L_CORNERS = 362 to 263
    const val R_IRIS = 468
    const val L_IRIS = 473
    val R_EAR = intArrayOf(33, 160, 158, 133, 153, 144)
    val L_EAR = intArrayOf(362, 385, 387, 263, 373, 380)
    const val NOSE = 1

    private fun ear(p: List<Pt>, i: IntArray): Double {
        fun d(a: Pt, b: Pt) = hypot(a.x - b.x, a.y - b.y)
        return (d(p[i[1]], p[i[5]]) + d(p[i[2]], p[i[4]])) / (2 * d(p[i[0]], p[i[3]]) + 1e-6)
    }

    private fun ratio(p: List<Pt>, c: Pair<Int, Int>, iris: Int): Pair<Double, Double> {
        val a = p[c.first]; val b = p[c.second]
        val ax = b.x - a.x; val ay = b.y - a.y
        val w = hypot(ax, ay) + 1e-6
        val ux = ax / w; val uy = ay / w
        val rx = p[iris].x - (a.x + b.x) / 2; val ry = p[iris].y - (a.y + b.y) / 2
        return (rx * ux + ry * uy) / w to (rx * -uy + ry * ux) / w
    }

    /** Landmarks the gaze features are built from: eye outlines + both irises. */
    val EYE_POINTS: IntArray = (R_EAR + L_EAR + (468..477).toList()).distinct().toIntArray()

    /** True when an EYE is cut off by the camera picture: one of EYE_POINTS lies within
     *  `margin` of an edge (normalised 0..1; MediaPipe extrapolates hidden points past
     *  0..1). Calibration holds its dot only then (or with no face), not merely because
     *  the face is off-centre: the emulator crops the webcam off-centre, a usable face
     *  sat with its nose at x ~0.9, and the old "nose within 25-75%" gate held dot 1
     *  forever (round 2 live test). Eyes only, not the whole face: there the cheek was
     *  cut off but both eyes were in the picture, and the eyes are all we measure. */
    fun isClipped(xs: List<Double>, ys: List<Double>, margin: Double = 0.01): Boolean =
        EYE_POINTS.any { i -> xs[i] < margin || xs[i] > 1 - margin || ys[i] < margin || ys[i] > 1 - margin }

    /** pts in pixels; matrix = MediaPipe facial transformation (column-major 4x4) or null. */
    fun features(pts: List<Pt>, noseNorm: Pt, matrix: FloatArray?, t: Double): GazeFeatures {
        val (rh, rv) = ratio(pts, R_CORNERS, R_IRIS)
        val (lh, lv) = ratio(pts, L_CORNERS, L_IRIS)
        var yaw = 0.0; var pitch = 0.0
        if (matrix != null && matrix.size == 16) {
            fun r(row: Int, col: Int) = matrix[col * 4 + row].toDouble()
            yaw = atan2(-r(2, 0), hypot(r(0, 0), r(1, 0)))
            pitch = atan2(r(2, 1), r(2, 2))
        }
        return GazeFeatures(t, (rh + lh) / 2, (rv + lv) / 2, yaw, pitch, noseNorm.x, noseNorm.y,
            (ear(pts, R_EAR) + ear(pts, L_EAR)) / 2)
    }
}

// ---------------------------------------------------------------- One Euro filter
class OneEuro(private val minCutoff: Double = 0.5, private val beta: Double = 0.003, private val dCutoff: Double = 1.0) {
    private var x: Double? = null; private var dx = 0.0; private var tPrev: Double? = null; private var xPrev = 0.0
    private fun alpha(c: Double, dt: Double) = 1.0 / (1.0 + 1.0 / (2 * PI * c) / dt)
    fun reset() { x = null; tPrev = null; dx = 0.0 }
    fun filter(v: Double, t: Double): Double {
        val tp = tPrev
        if (tp == null || t <= tp) { tPrev = t; xPrev = v; x = x ?: v; return x!! }
        val dt = t - tp
        val d = (v - xPrev) / dt
        dx += alpha(dCutoff, dt) * (d - dx)
        val a = alpha(minCutoff + beta * abs(dx), dt)
        x = x!! + a * (v - x!!)
        tPrev = t; xPrev = v
        return x!!
    }
}

// ---------------------------------------------------------------- median prefilter
/** Rolling per-axis median of the last n samples, run before One Euro. Same as desktop
 *  filters.Median2D (see there): single-frame outliers would otherwise read as speed and
 *  break the fixation; bench stares: frame-to-frame shake halved for +0.07 s to settle. */
class Median2D(private val n: Int = 5, private val gapS: Double = 0.3) {
    private val xs = ArrayDeque<Double>(); private val ys = ArrayDeque<Double>(); private var tPrev: Double? = null
    fun reset() { xs.clear(); ys.clear(); tPrev = null }
    fun filter(x: Double, y: Double, t: Double): Pair<Double, Double> {
        if (n <= 1) return x to y
        val tp = tPrev
        if (tp != null && t - tp > gapS) { xs.clear(); ys.clear() }   // a new look after a tracking gap
        tPrev = t
        xs.addLast(x); ys.addLast(y)
        while (xs.size > n) { xs.removeFirst(); ys.removeFirst() }
        return med(xs) to med(ys)
    }
    private fun med(q: ArrayDeque<Double>): Double {
        val s = q.sorted(); val k = s.size / 2
        return if (s.size % 2 == 1) s[k] else (s[k - 1] + s[k]) / 2
    }
}

// ---------------------------------------------------------------- fixation filter
/** The cursor moves only when the eyes settle somewhere new. Same algorithm and tests
 *  as desktop fixation.py (see there for why: round 2 live test, cursor "moving
 *  everywhere"). Online dispersion-threshold (I-DT) detector with a short glide. */
class FixationFilter(var radius: Double = 60.0, private val minDur: Double = 0.15, private val glideS: Double = 0.15,
                     private val maxOutliers: Int = 2, private val window: Int = 45) {
    private val pts = ArrayDeque<Triple<Double, Double, Double>>()
    private val outliers = mutableListOf<Triple<Double, Double, Double>>()
    var fixating = false; private set
    var centre: Pt? = null; private set
    private var shown: Pt? = null; private var glideFrom: Pt? = null; private var glideT0 = 0.0

    fun reset() { pts.clear(); outliers.clear(); fixating = false; centre = null; shown = null; glideFrom = null }

    private fun centroid(): Pt = Pt(pts.sumOf { it.second } / pts.size, pts.sumOf { it.third } / pts.size)

    fun update(x: Double, y: Double, t: Double): Pt {
        val c = if (pts.isEmpty()) null else centroid()
        if (c == null || hypot(x - c.x, y - c.y) <= radius) { pts.addLast(Triple(t, x, y)); outliers.clear() }
        else {
            outliers += Triple(t, x, y)
            if (outliers.size > maxOutliers) { pts.clear(); pts.addLast(outliers.last()); outliers.clear(); fixating = false }
        }
        while (pts.size > window) pts.removeFirst()
        if (!fixating && pts.last().first - pts.first().first >= minDur) { fixating = true; glideFrom = shown; glideT0 = t }
        if (fixating) centre = centroid()
        val target = centre ?: return Pt(x, y)
        val from = glideFrom
        shown = if (from != null && t - glideT0 < glideS) {
            val k0 = (t - glideT0) / glideS; val k = k0 * k0 * (3 - 2 * k0)
            Pt(from.x + (target.x - from.x) * k, from.y + (target.y - from.y) * k)
        } else target
        return shown!!
    }
}

// ---------------------------------------------------------------- head pointer
/** Steer with small head movements, like a joystick. Same as desktop headpointer.py
 *  (see there for why). Nose offset from neutral -> cursor velocity, with dead zone and
 *  response curve. The camera image is not mirrored, so x is flipped. */
class HeadPointer(val w: Double, val h: Double, var deadZone: Double = 0.015, var maxPxS: Double = 500.0,
                  var speed: Double = 1.0, private val curve: Double = 1.6, private val mirror: Boolean = true) {
    var neutral: Pt? = null; private set
    var pos = Pt(w / 2, h / 2); private set
    private var tLast = Double.NaN

    fun recentre(nx: Double, ny: Double) { neutral = Pt(nx, ny); tLast = Double.NaN }
    fun clearNeutral() { neutral = null }
    fun jump(x: Double, y: Double) { pos = Pt(x.coerceIn(0.0, w), y.coerceIn(0.0, h)) }

    fun velocity(dx: Double, dy: Double): Pt {
        fun axis(d: Double): Double {
            val m = abs(d) - deadZone
            if (m <= 0) return 0.0
            val k = min(1.0, m / (FULL_OFFSET - deadZone)).pow(curve)
            return k * maxPxS * speed * sign(d)
        }
        return Pt(axis(if (mirror) -dx else dx), axis(dy))
    }

    fun update(nx: Double, ny: Double, t: Double): Pt {
        val n = neutral ?: Pt(nx, ny).also { recentre(nx, ny) }
        val dt = if (tLast.isNaN()) 0.0 else (t - tLast).coerceIn(0.0, 0.1)   // a dropped second must not fling it
        tLast = t
        val v = velocity(nx - n.x, ny - n.y)
        jump(pos.x + v.x * dt, pos.y + v.y * dt)
        return pos
    }

    companion object { const val FULL_OFFSET = 0.06 }
}

// ---------------------------------------------------------------- calibration
class Calibration(val wx: DoubleArray, val wy: DoubleArray, val mean: DoubleArray, val std: DoubleArray,
                  val earOpen: Double, val rmsePx: Double, val cvPx: Double = rmsePx, val lam: Double = RIDGE) {
    fun predict(f: DoubleArray): Pt {
        val z = DoubleArray(6) { (f[it] - mean[it]) / std[it] }
        return Pt(dot(phiX(z), wx), dot(phiY(z), wy))
    }

    /** Snap radius that matches this user's real (held-out) error, in screen px. */
    fun snapRadius(minPx: Double = 160.0, maxPx: Double = 420.0): Double =
        (2.0 * (if (cvPx.isFinite()) cvPx else 150.0)).coerceIn(minPx, maxPx)

    companion object {
        /** Weights per axis: x from [1, h, yaw], y from [1, v, pitch]. */
        const val N_X = 3
        const val N_Y = 3
        /** Clamp for the post-calibration hold offset; same as the desktop drift clamp. */
        const val HOLD_BIAS_LIM = 200.0
        const val RIDGE = 0.1
        /** Ridge strengths tried per user by leave-one-dot-out; wider grids overfit 9 dots. */
        val RIDGE_GRID = doubleArrayOf(0.03, 0.1, 0.3)

        /** Linear and per axis: x from horizontal iris ratio + yaw, y from vertical iris
         *  ratio + pitch. Cross terms (x from pitch, y from yaw) only fitted noise with 9
         *  dots: held-out 238 -> 227 px on 4 bench recordings (see calibration.py). */
        fun phiX(z: DoubleArray): DoubleArray = doubleArrayOf(1.0, z[0], z[2])
        fun phiY(z: DoubleArray): DoubleArray = doubleArrayOf(1.0, z[1], z[3])

        /** Offset that puts the median gaze of the post-calibration centre hold on the
         *  centre dot; seeds the drift bias. WHY: on most bench sessions the whole map sat
         *  150-300 px too low after calibration (users pitch their head for the extreme
         *  dots, then aim more with the eyes), and the hold residual measures exactly that
         *  offset. With it, held-out error went 227 -> 164 px. Clamped so a glance away
         *  during the hold cannot shift everything; too few frames -> no correction. */
        fun holdOffset(cal: Calibration, feats: List<DoubleArray>, target: Pt, lim: Double = HOLD_BIAS_LIM): Pt {
            if (feats.size < 10) return Pt(0.0, 0.0)
            val ps = feats.map { cal.predict(it) }
            val mx = ps.map { it.x }.sorted()[ps.size / 2]; val my = ps.map { it.y }.sorted()[ps.size / 2]
            return Pt((target.x - mx).coerceIn(-lim, lim), (target.y - my).coerceIn(-lim, lim))
        }
        private fun dot(a: DoubleArray, b: DoubleArray) = a.indices.sumOf { a[it] * b[it] }

        fun ninePoints(w: Int, h: Int, m: Double = 0.08): List<Pt> =
            listOf(m, 0.5, 1 - m).flatMap { y -> listOf(m, 0.5, 1 - m).map { x -> Pt(x * w, y * h) } }

        private class Solved(val wx: DoubleArray, val wy: DoubleArray, val mean: DoubleArray, val std: DoubleArray,
                             val Xx: List<DoubleArray>, val Xy: List<DoubleArray>)

        private fun ridge(X: List<DoubleArray>, y: List<Double>, pen: Double): DoubleArray {
            val k = X[0].size
            val A = Array(k) { i -> DoubleArray(k) { j -> X.sumOf { it[i] * it[j] } + if (i == j && i > 0) pen else 0.0 } }
            val b = DoubleArray(k) { i -> X.indices.sumOf { X[it][i] * y[it] } }
            return solve(A, b)
        }

        private fun solveRidge(feats: List<DoubleArray>, targets: List<Pt>, lam: Double): Solved {
            val n = feats.size
            val mean = DoubleArray(6) { j -> feats.sumOf { it[j] } / n }
            val std = DoubleArray(6) { j -> sqrt(feats.sumOf { (it[j] - mean[j]).let { d -> d * d } } / n) + 1e-6 }
            val Z = feats.map { f -> DoubleArray(6) { (f[it] - mean[it]) / std[it] } }
            val Xx = Z.map { phiX(it) }; val Xy = Z.map { phiY(it) }
            val pen = lam * n   // scales with sample count, so it does not depend on frame rate
            return Solved(ridge(Xx, targets.map { it.x }, pen), ridge(Xy, targets.map { it.y }, pen), mean, std, Xx, Xy)
        }

        /** Leave-one-dot-out errors: for each dot, fit without it, measure its median gaze. */
        fun heldOut(feats: List<DoubleArray>, targets: List<Pt>, lam: Double): List<Double> {
            val dots = targets.distinct()
            if (dots.size < 4) return emptyList()
            return dots.mapNotNull { d ->
                val tr = feats.indices.filter { targets[it] != d }
                val te = feats.indices.filter { targets[it] == d }
                if (tr.size < 10 || te.isEmpty()) return@mapNotNull null
                val s = solveRidge(tr.map { feats[it] }, tr.map { targets[it] }, lam)
                val zs = te.map { i -> DoubleArray(6) { (feats[i][it] - s.mean[it]) / s.std[it] } }
                val px = zs.map { dot(phiX(it), s.wx) }.sorted()[zs.size / 2]
                val py = zs.map { dot(phiY(it), s.wy) }.sorted()[zs.size / 2]
                hypot(px - d.x, py - d.y)
            }
        }

        /** Ridge regression with the penalty chosen per user by leave-one-dot-out error. */
        fun fit(feats: List<DoubleArray>, targets: List<Pt>, ears: List<Double>, lam: Double? = null): Calibration {
            require(feats.size >= 20) { "Too few calibration samples - was the face visible?" }
            var useLam = lam ?: RIDGE
            var cv = Double.NaN
            if (lam == null) {
                var best = Double.MAX_VALUE
                for (c in RIDGE_GRID) {
                    val e = heldOut(feats, targets, c)
                    if (e.isEmpty()) continue
                    val m = e.average()
                    if (m < best) { best = m; useLam = c; cv = e.sorted()[e.size / 2] }
                }
            }
            val s = solveRidge(feats, targets, useLam)
            val n = feats.size
            val rmse = sqrt(s.Xx.indices.sumOf { i ->
                val dx = dot(s.Xx[i], s.wx) - targets[i].x; val dy = dot(s.Xy[i], s.wy) - targets[i].y; dx * dx + dy * dy } / n)
            if (cv.isNaN()) cv = heldOut(feats, targets, useLam).let { e -> if (e.isEmpty()) rmse else e.sorted()[e.size / 2] }
            return Calibration(s.wx, s.wy, s.mean, s.std, ears.sorted()[ears.size / 2], rmse, cv, useLam)
        }

        private fun solve(a0: Array<DoubleArray>, b0: DoubleArray): DoubleArray {
            // Gaussian elimination with partial pivoting: 3x3, no need for a linear-algebra library on Android.
            val n = b0.size
            val a = Array(n) { a0[it].copyOf() }; val b = b0.copyOf()
            for (c in 0 until n) {
                val p = (c until n).maxBy { abs(a[it][c]) }
                a[c] = a[p].also { a[p] = a[c] }; b[c] = b[p].also { b[p] = b[c] }
                for (r in c + 1 until n) {
                    val f = a[r][c] / a[c][c]
                    for (j in c until n) a[r][j] -= f * a[c][j]
                    b[r] -= f * b[c]
                }
            }
            val x = DoubleArray(n)
            for (r in n - 1 downTo 0) x[r] = (b[r] - (r + 1 until n).sumOf { a[r][it] * x[it] }) / a[r][r]
            return x
        }

        /** Keep the 70% of samples closest to the median: drops glances and late arrivals. */
        fun robust(s: List<DoubleArray>): List<DoubleArray> {
            if (s.size < 5) return s
            val mh = s.map { it[0] }.sorted()[s.size / 2]; val mv = s.map { it[1] }.sorted()[s.size / 2]
            return s.sortedBy { hypot(it[0] - mh, it[1] - mv) }.take(max(3, (s.size * 0.7).toInt()))
        }
    }
}

// ---------------------------------------------------------------- snapping + dwell
data class Target(val id: String, val x: Double, val y: Double, val w: Double, val h: Double,
                  val label: String = "", val source: String = "overlay", val risky: Boolean = false,
                  val editable: Boolean = false, val repeat: Boolean = false) {
    val center get() = Pt(x + w / 2, y + h / 2)
    fun distance(px: Double, py: Double): Double =
        hypot(max(max(x - px, 0.0), px - (x + w)), max(max(y - py, 0.0), py - (y + h)))
}

fun snap(px: Double, py: Double, targets: List<Target>, radius: Double, current: Target?, hysteresis: Double = 40.0): Target? {
    val best = targets.minByOrNull { it.distance(px, py) } ?: return null
    val bd = best.distance(px, py)
    if (bd > radius) return null
    if (current != null && best.id != current.id) {
        val cd = current.distance(px, py)
        if (cd <= radius && cd - bd < hysteresis) return targets.firstOrNull { it.id == current.id } ?: best
    }
    return best
}

class Dwell(var dwellS: Double = 1.0, private val cooldownS: Double = 0.8, private val confirmWindowS: Double = 4.0) {
    var current: Target? = null; private set
    var progress = 0.0; private set
    var armed: Target? = null; private set
    /** Arm a risky target from a non-dwell click (FaceClick); confirmed by a long blink. */
    fun arm(target: Target, t: Double) { armed = target; armedAt = t }
    private var since = 0.0; private var lastSeen = 0.0; private var cooldownUntil = 0.0; private var armedAt = 0.0
    // Midas-touch guard (same as desktop snapping.py): until the gaze moves REFIX_PX
    // from where the last selection happened, dwell is doubled, so a screen that
    // changes under a still gaze does not chain-fire whatever appears there.
    private var selX = Double.NaN; private var selY = Double.NaN; private var fresh = true
    /** Smart cancel (desktop docs/IMPROVEMENTS.md #1): on our own tiles, the ring restarts
     *  when the gaze strays more than spreadPx from where it rested during this dwell.
     *  Typing sim: false selections 1.70 -> 1.06 /min. null = off. */
    var spreadPx: Double? = null
    private var sx = 0.0; private var sy = 0.0; private var sn = 0
    private var lastId = ""

    fun reset() { current = null; progress = 0.0; armed = null; sn = 0 }

    /** No selection before [until] (e.g. right after calibration ends). */
    fun holdOff(until: Double) { cooldownUntil = max(cooldownUntil, until); reset() }

    /** Returns "select" or "armed" paired with the target, or null. */
    private var tLast = Double.NaN

    /** paused = the eyes are travelling, not resting (FixationFilter): the ring neither
     *  advances nor resets, so it only fills while the user is actually looking. */
    fun update(t: Double, target: Target?, needsConfirm: Boolean, gx: Double? = null, gy: Double? = null,
               paused: Boolean = false): Pair<String, Target>? {
        val prevT = tLast; tLast = t
        if (gx != null && gy != null && !fresh && !selX.isNaN() && hypot(gx - selX, gy - selY) > REFIX_PX) fresh = true
        if (armed != null && t - armedAt > confirmWindowS) armed = null
        if (t < cooldownUntil) { progress = 0.0; return null }
        val cur = current
        if (spreadPx != null && gx != null && gy != null && cur != null && cur.source == "overlay" &&
            !cur.id.startsWith("zoom:")) {
            sx += gx; sy += gy; sn++
            if (hypot(gx - sx / sn, gy - sy / sn) > spreadPx!!) { since = t; progress = 0.0; sx = gx; sy = gy; sn = 1 }
        }
        if (paused) {
            if (current != null && !prevT.isNaN()) { since += t - prevT; lastSeen = t }
            return null
        }
        if (target == null) {
            if (current != null && t - lastSeen > 0.2) { current = null; progress = 0.0 }
            return null
        }
        lastSeen = t
        if (current?.id != target.id) { current = target; since = t; sn = 0 }
        // Auto-repeat tiles (scroll strip): still on the tile that just fired = "more".
        val need = if (target.repeat && !fresh && lastId == target.id) REPEAT_S else dwellS * if (fresh) 1.0 else 2.0
        progress = min(1.0, (t - since) / need)
        if (progress < 1.0) return null
        cooldownUntil = t + cooldownS; current = null; progress = 0.0; lastId = target.id
        if (gx != null && gy != null) { selX = gx; selY = gy; fresh = false }
        if (needsConfirm) { armed = target; armedAt = t; return "armed" to target }
        return "select" to target
    }

    fun confirm(t: Double): Target? {
        val a = armed ?: return null
        if (t - armedAt > confirmWindowS) return null
        armed = null; cooldownUntil = t + cooldownS
        return a
    }

    companion object { const val REFIX_PX = 60.0; const val REPEAT_S = 0.4 }
}

// ---------------------------------------------------------------- gestures
data class Timings(
    // dwellS 1.6, not 1.0: in the round 2 live test the user could not react before things fired.
    val wakeS: Double = 2.0, val dwellS: Double = 1.6, val longBlinkMinS: Double = 0.5, val longBlinkMaxS: Double = 1.5,
    val backS: Double = 1.0, val scrollS: Double = 0.6, val scrollRepeatS: Double = 0.6, val pauseS: Double = 3.0,
    val emergencyS: Double = 2.0, val emergencyCancelS: Double = 5.0, val sleepAfterS: Double = 30.0,
)

enum class Mode { SLEEP, AWAKE, PAUSED }

data class Frame(val t: Double, val face: Boolean, val eyesClosed: Boolean, val x: Double?, val y: Double?, val onTarget: Boolean = false)

/** Same rules and same tests as desktop gestures.py. */
class Gestures(private val T: Timings, private val w: Double, private val h: Double, private val band: Double = 0.05,
               edgeBack: Boolean = true, edgeScroll: Boolean = true, edgeEmergency: Boolean = true) {
    /** Which edge gestures exist; the app turns them off (see desktop Settings.edge_back):
     *  at webcam accuracy the gaze lands on the edges by accident (round 2 live test). */
    private val edges = mapOf("left" to edgeBack, "right" to edgeEmergency, "top" to edgeScroll, "bottom" to edgeScroll)
    var mode = Mode.SLEEP
    var emergencyDeadline: Double? = null; private set
    private var wakeSince: Double? = null; private var lastFace = 0.0
    private var closedSince: Double? = null; private var closureConsumed = false
    private var zone: String? = null; private var zoneSince = 0.0; private var zoneFired = false; private var nextScroll = 0.0

    fun zoneProgress(t: Double): Pair<String?, Double> {
        val z = zone ?: return null to 0.0
        val need = mapOf("left" to T.backS, "right" to T.emergencyS, "top" to T.scrollS, "bottom" to T.scrollS)[z] ?: 1.0
        return z to min(1.0, (t - zoneSince) / need)
    }

    private fun zoneOf(f: Frame): String? = rawZone(f)?.takeIf { edges[it] == true }

    /** Start the emergency countdown from a menu tile (after its long-blink confirm). */
    fun armEmergency(t: Double) { if (emergencyDeadline == null) emergencyDeadline = t + T.emergencyCancelS }

    private fun rawZone(f: Frame): String? {
        if (!f.face || f.x == null || f.y == null) return null
        if (f.x < 0) return "left"
        if (f.x > w) return "right"
        if (f.onTarget) return null
        if (f.y < h * band) return "top"
        if (f.y > h * (1 - band)) return "bottom"
        return null
    }

    fun cancelEmergency() { emergencyDeadline = null }

    fun update(f: Frame): List<String> {
        val ev = mutableListOf<String>()
        if (f.face) lastFace = f.t
        emergencyDeadline?.let { if (f.t >= it) { emergencyDeadline = null; ev += "emergency_fire" } }
        if (mode == Mode.SLEEP) {
            val looking = f.face && !f.eyesClosed && f.x != null && f.y != null && f.x in 0.0..w && f.y in 0.0..h
            if (looking) {
                val s = wakeSince ?: f.t.also { wakeSince = it }
                if (f.t - s >= T.wakeS) { mode = Mode.AWAKE; wakeSince = null; ev += "wake" }
            } else wakeSince = null
            return ev
        }
        if (f.t - lastFace >= T.sleepAfterS) {
            mode = Mode.SLEEP; closedSince = null; zone = null; emergencyDeadline = null
            return ev + "sleep"
        }
        if (f.face && f.eyesClosed) {
            val cs = closedSince
            if (cs == null) { closedSince = f.t; closureConsumed = false }
            else if (!closureConsumed && f.t - cs >= T.pauseS) {
                closureConsumed = true
                mode = if (mode == Mode.PAUSED) Mode.AWAKE else Mode.PAUSED
                ev += if (mode == Mode.AWAKE) "resume" else "pause"
            }
            zone = null
            return ev
        }
        closedSince?.let { cs ->
            val dur = f.t - cs
            closedSince = null
            if (!closureConsumed && dur in T.longBlinkMinS..T.longBlinkMaxS) {
                if (emergencyDeadline != null) { emergencyDeadline = null; ev += "emergency_cancel" }
                else if (mode == Mode.AWAKE) ev += "long_blink"
            }
        }
        var z = zoneOf(f)
        if (mode == Mode.PAUSED && z != "right") z = null  // emergency must work even while paused
        if (z != zone) {
            zone = z; zoneSince = f.t; zoneFired = false; nextScroll = f.t + T.scrollS
        } else if (z == "left" && !zoneFired && f.t - zoneSince >= T.backS) {
            zoneFired = true; ev += "back"
        } else if (z == "right" && !zoneFired && f.t - zoneSince >= T.emergencyS) {
            zoneFired = true
            if (emergencyDeadline == null) { emergencyDeadline = f.t + T.emergencyCancelS; ev += "emergency_armed" }
        } else if ((z == "top" || z == "bottom") && f.t >= nextScroll) {
            nextScroll = f.t + T.scrollRepeatS
            ev += if (z == "top") "scroll_up" else "scroll_down"
        }
        return ev
    }
}

/** Silent recalibration, ported from desktop/gazectl/recal.py (see there for the
 *  measurements). WHY: after calibration the cursor moves the right way but not far
 *  enough (vertical slope 0.43-0.56 on the bench) plus an offset, and one offset can't fix
 *  a slope. Every confirmed selection is a free sample: the user looked at the target's
 *  centre. Per axis: screen = c + a + b * (raw - c), recency-weighted, pulled toward the
 *  hold offset / gain 1 so a few picks can't swing it; committed only after COMMIT_S
 *  without an undo, gain and offset clamped. */
class OnlineCorrection(val w: Double, val h: Double, var prior: Pt = Pt(0.0, 0.0)) {
    val a = doubleArrayOf(prior.x, prior.y)
    val b = doubleArrayOf(1.0, 1.0)
    val pairs = ArrayList<DoubleArray>()     // raw x, raw y, true x, true y
    private val pending = ArrayList<DoubleArray>()   // + t
    private var lastCommit = Double.NaN

    fun apply(p: Pt): Pt = Pt(w / 2 + a[0] + b[0] * (p.x - w / 2), h / 2 + a[1] + b[1] * (p.y - h / 2))

    fun reset(prior: Pt) {
        this.prior = prior; pairs.clear(); pending.clear(); refit()
    }

    /** raw: the uncorrected estimates while the user dwelt on the target. */
    fun add(raw: List<Pt>, center: Pt, size: Pt, t: Double): Boolean {
        if (raw.size < 5 || maxOf(size.x, size.y) > MAX_TARGET_PX) return false
        pending.add(doubleArrayOf(median(raw.map { it.x }), median(raw.map { it.y }), center.x, center.y, t))
        return true
    }

    /** An undo (Back / Close / backspace): the last pick was probably the wrong target. */
    fun cancel(t: Double) {
        if (pending.isNotEmpty()) { pending.removeAt(pending.size - 1); return }
        if (pairs.isNotEmpty() && t - lastCommit < UNDO_S) { pairs.removeAt(pairs.size - 1); lastCommit = Double.NaN; refit() }
    }

    fun tick(t: Double): Boolean {
        val done = pending.filter { t - it[4] >= COMMIT_S }
        if (done.isEmpty()) return false
        pending.removeAll(done.toSet())
        done.forEach { pairs.add(it.copyOf(4)) }
        while (pairs.size > MAX_PAIRS) pairs.removeAt(0)
        lastCommit = t
        refit()
        return true
    }

    fun refit() {
        val pr = doubleArrayOf(prior.x, prior.y)
        if (pairs.isEmpty()) { a[0] = pr[0]; a[1] = pr[1]; b[0] = 1.0; b[1] = 1.0; return }
        val n = pairs.size
        val wt = DoubleArray(n) { Math.pow(0.5, (n - 1 - it) / HALF_LIFE) }
        for (ax in 0..1) {
            val c = if (ax == 0) w / 2 else h / 2
            val u = DoubleArray(n) { pairs[it][ax] - c }
            val z = DoubleArray(n) { pairs[it][2 + ax] - c }
            val la = PRIOR_OFFSET_N; val lb = PRIOR_GAIN_N * PRIOR_SPREAD * PRIOR_SPREAD
            var sw = 0.0; var su = 0.0; var suu = 0.0; var sz = 0.0; var suz = 0.0
            for (i in 0 until n) { sw += wt[i]; su += wt[i] * u[i]; suu += wt[i] * u[i] * u[i]; sz += wt[i] * z[i]; suz += wt[i] * u[i] * z[i] }
            val a11 = sw + la; val a12 = su; val a22 = suu + lb
            val r1 = sz + la * pr[ax]; val r2 = suz + lb
            val det = a11 * a22 - a12 * a12
            val bb = ((a11 * r2 - a12 * r1) / det).coerceIn(GAIN_MIN, GAIN_MAX)
            b[ax] = bb
            var num = la * pr[ax]
            for (i in 0 until n) num += wt[i] * (z[i] - bb * u[i])
            a[ax] = (num / (sw + la)).coerceIn(-OFFSET_LIM, OFFSET_LIM)
        }
    }

    companion object {
        const val MAX_PAIRS = 40; const val HALF_LIFE = 20.0; const val COMMIT_S = 3.0; const val UNDO_S = 8.0
        const val MAX_TARGET_PX = 400.0; const val GAIN_MIN = 0.7; const val GAIN_MAX = 2.5; const val OFFSET_LIM = 250.0
        const val PRIOR_OFFSET_N = 0.5; const val PRIOR_GAIN_N = 2.0; const val PRIOR_SPREAD = 300.0
        private fun median(v: List<Double>): Double { val s = v.sorted(); val m = s.size / 2; return if (s.size % 2 == 1) s[m] else (s[m - 1] + s[m]) / 2 }
    }
}

/** True when the head is turned more than HEAD_TURN_DEG from where it was during
 *  calibration. WHY (desktop, MPIIFaceGaze): error doubles beyond ~15 deg of yaw, so the
 *  dwell pauses there instead of clicking a guess; the cursor is still shown. */
fun headTurned(yaw: Double, pitch: Double, refYaw: Double, refPitch: Double, limitDeg: Double = 15.0): Boolean {
    if (refYaw.isNaN() || refPitch.isNaN()) return false
    return Math.toDegrees(Math.hypot(yaw - refYaw, pitch - refPitch)) > limitDeg
}


/** Facial-gesture click, same rule as desktop gestures.FaceClick (Project Gameface idea,
 *  own code): open the mouth or raise the eyebrows THRESH above the user's own resting
 *  face, held HOLD_S, clicks once; must relax before the next click. */
class FaceClick {
    private var restJaw = 0.05; private var restBrow = 0.1
    private var since = Double.NaN; private var armed = true

    fun update(t: Double, jaw: Double, brow: Double): Boolean {
        val lift = maxOf(jaw - restJaw, brow - restBrow)
        if (lift < THRESH / 2) {
            restJaw += 0.02 * (jaw - restJaw); restBrow += 0.02 * (brow - restBrow)
            armed = true; since = Double.NaN; return false
        }
        if (lift < THRESH || !armed) { since = Double.NaN; return false }
        if (since.isNaN()) since = t
        if (t - since >= HOLD_S) { armed = false; since = Double.NaN; return true }
        return false
    }

    companion object { const val THRESH = 0.35; const val HOLD_S = 0.3 }
}

/** Two-step keyboard groups (most frequent English letters first), as on the desktop:
 *  in simulation two big looks beat one small one (wrong letters 4.5 -> 0.6/min). */
val KEY_GROUPS = listOf("etaoi", "nshrd", "lcumw", "fgypb", "vkjxq", "z'?")

/** One-step group typing (desktop predict.decode): the words whose first seq.size
 *  letters fall in the chosen groups, in `words` order (most likely first), whole-length
 *  matches before longer completions. One look per letter instead of two; desktop
 *  simulation on held-out sentences: 3.28 -> 4.30 words/min. */
fun decodeGroups(seq: List<String>, words: List<String>, n: Int = 4): List<String> {
    val k = seq.size
    val fit = words.distinct().filter { w -> w.length >= k && (0 until k).all { w[it] in seq[it] } }
    return (fit.filter { it.length == k } + fit.filter { it.length > k }).take(n)
}

/** Picker for a look that lands among several small targets: the candidates within
 *  `radius` of the look, as rows of up to 3 in their on-screen reading order, so each
 *  becomes a big tile where the user expects it (top-left stays top-left). */
fun pickerRows(targets: List<Target>, look: Pt, radius: Double, max: Int = 6): List<List<Target>> {
    val near = targets.filter { it.distance(look.x, look.y) <= radius }
        .sortedBy { it.distance(look.x, look.y) }.take(max)
        .sortedWith(compareBy({ it.center.y }, { it.center.x }))
    return near.chunked(3)
}

// ---------------------------------------------------------------- BlazeGaze geometry
/** Pre-processing for the BlazeGaze eye model (desktop gazectl/appearance.py, a port of
 *  WebEyeTrack's MIT code). Pure math here so it is unit-tested; the image warp itself
 *  is in the app (Android Matrix / Canvas). */
object BlazeGazeGeom {
    /** The 4 face points whose quad is warped to a 512x512 square (desktop eye_patch):
     *  landmarks 103, 150, 379, 332, pushed out from the nose (4) by 40% / 20%. */
    fun quad(lm: List<Pt>): List<Pt> {
        val c = lm[4]
        return listOf(103, 150, 379, 332).map { i ->
            val p = lm[i]; Pt(p.x + 0.4 * (p.x - c.x), p.y + 0.2 * (p.y - c.y))
        }
    }
    /** Landmarks marking the top and bottom of the eye strip inside the warped square. */
    val STRIP = intArrayOf(151, 195)

    /** Head direction (desktop head_vector) from MediaPipe's column-major 4x4 matrix. */
    fun headVector(m: FloatArray): DoubleArray {
        fun r(row: Int, col: Int) = m[col * 4 + row].toDouble()
        val pitch = Math.toDegrees(kotlin.math.asin((-r(2, 0)).coerceIn(-1.0, 1.0)))
        val yaw = Math.toDegrees(atan2(r(2, 1), r(2, 2)))
        val roll = Math.toDegrees(atan2(r(1, 0), r(0, 0)))
        val hp = Math.toRadians(-yaw); val hy = Math.toRadians(pitch); val hr = Math.toRadians(roll)
        val v = doubleArrayOf(kotlin.math.cos(hp) * kotlin.math.sin(hy), kotlin.math.sin(hp), -kotlin.math.cos(hp) * kotlin.math.cos(hy))
        val c = kotlin.math.cos(hr); val s = kotlin.math.sin(hr)
        return doubleArrayOf(c * v[0] - s * v[1], s * v[0] + c * v[1], v[2])
    }

    /** Face position in the model's frame (desktop face_origin): minus the translation. */
    fun faceOrigin(m: FloatArray): DoubleArray = doubleArrayOf(-m[12].toDouble(), -m[13].toDouble(), -m[14].toDouble())
}

// ---------------------------------------------------------------- personal head
/** Per-user correction from BlazeGaze's 16-number last hidden layer (desktop
 *  gazectl/personal.py): a ridge regression of the error left after calibration +
 *  OnlineCorrection, trained on this user's calibration frames and confirmed picks.
 *  Measured on MPIIFaceGaze on top of the iris-only model Android uses (desktop
 *  tools/head_experiments.py, Dec 2026, later days): mean 5.57 -> 5.26 deg with no
 *  picks yet, 5.66 -> 5.05 deg with 20 picks; RIDGE 100 was best (300: 5.10, 1000: 5.22).
 *  Trained only on the user's own data. */
class PersonalHead(private val ridge: Double = 100.0, private val minPicks: Int = 0) {
    private class S(val h: DoubleArray, val raw: Pt, val target: Pt)
    private val cal = mutableListOf<S>()
    private val picks = mutableListOf<S>()
    private val pending = mutableListOf<Pair<S, Double>>()
    private var lastCommit = Double.NaN
    private var mu = DoubleArray(0); private var sd = DoubleArray(0); private var w: Array<DoubleArray>? = null

    val nPicks get() = picks.size

    fun setCalibration(samples: List<Triple<DoubleArray, Pt, Pt>>) {
        cal.clear(); picks.clear(); pending.clear(); w = null
        samples.filter { s -> s.first.all { it.isFinite() } }.forEach { cal += S(it.first, it.second, it.third) }
    }

    fun add(h: DoubleArray?, raw: Pt, target: Pt, t: Double) {
        if (h != null && h.all { it.isFinite() }) pending += S(h, raw, target) to t
    }

    /** Same undo rule as OnlineCorrection: an undone pick is never learned. */
    fun cancel(t: Double) {
        if (pending.isNotEmpty()) { pending.removeAt(pending.size - 1); return }
        if (picks.isNotEmpty() && t - lastCommit < OnlineCorrection.UNDO_S) { picks.removeAt(picks.size - 1); lastCommit = Double.NaN }
    }

    fun tick(t: Double): Boolean {
        val done = pending.filter { t - it.second >= OnlineCorrection.COMMIT_S }
        if (done.isEmpty()) return false
        pending.removeAll(done); picks += done.map { it.first }; lastCommit = t
        while (picks.size > OnlineCorrection.MAX_PAIRS) picks.removeAt(0)
        return true
    }

    /** Fit on the residuals left by the CURRENT correction (it changes with picks). */
    fun refit(corr: OnlineCorrection?) {
        w = null
        val all = cal + picks
        if (all.size < 20 || picks.size < minPicks) return
        val d = all[0].h.size
        mu = DoubleArray(d) { j -> all.sumOf { it.h[j] } / all.size }
        sd = DoubleArray(d) { j -> sqrt(all.sumOf { (it.h[j] - mu[j]).pow(2) } / all.size) + 1e-6 }
        val n = d + 1
        val a = Array(n) { DoubleArray(n) }; val bx = DoubleArray(n); val by = DoubleArray(n)
        for (s in all) {
            val z = DoubleArray(n) { j -> if (j < d) (s.h[j] - mu[j]) / sd[j] else 1.0 }
            val q = corr?.apply(s.raw) ?: s.raw
            val rx = s.target.x - q.x; val ry = s.target.y - q.y
            for (i in 0 until n) { bx[i] += z[i] * rx; by[i] += z[i] * ry; for (j in 0 until n) a[i][j] += z[i] * z[j] }
        }
        for (i in 0 until d) a[i][i] += ridge   // the intercept (last) is not shrunk
        w = arrayOf(solve(a, bx), solve(a, by))
    }

    fun apply(h: DoubleArray?): Pt {
        val ww = w ?: return Pt(0.0, 0.0)
        if (h == null || h.size != mu.size || !h.all { it.isFinite() }) return Pt(0.0, 0.0)
        var dx = ww[0].last(); var dy = ww[1].last()
        for (j in h.indices) { val z = (h[j] - mu[j]) / sd[j]; dx += ww[0][j] * z; dy += ww[1][j] * z }
        return Pt(dx, dy)
    }

    private fun solve(a0: Array<DoubleArray>, b0: DoubleArray): DoubleArray {
        val n = b0.size; val a = Array(n) { a0[it].copyOf() }; val b = b0.copyOf()
        for (c in 0 until n) {
            val p = (c until n).maxByOrNull { abs(a[it][c]) }!!
            val tr = a[c]; a[c] = a[p]; a[p] = tr; val tb = b[c]; b[c] = b[p]; b[p] = tb
            for (r in c + 1 until n) {
                val f = a[r][c] / a[c][c]
                for (k in c until n) a[r][k] -= f * a[c][k]
                b[r] -= f * b[c]
            }
        }
        val x = DoubleArray(n)
        for (r in n - 1 downTo 0) x[r] = (b[r] - (r + 1 until n).sumOf { a[r][it] * x[it] }) / a[r][r]
        return x
    }
}
