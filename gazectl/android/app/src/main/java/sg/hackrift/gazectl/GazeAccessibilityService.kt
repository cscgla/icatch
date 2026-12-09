package sg.hackrift.gazectl

import android.util.Log

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.Rect
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.util.Base64
import android.view.Display
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo
import org.json.JSONObject
import sg.hackrift.gazecore.AiClient
import sg.hackrift.gazecore.Calibration
import sg.hackrift.gazecore.Dwell
import sg.hackrift.gazecore.Frame
import sg.hackrift.gazecore.GazeFeatures
import sg.hackrift.gazecore.IntentModel
import sg.hackrift.gazecore.IntentContext
import sg.hackrift.gazecore.FaceGuard
import sg.hackrift.gazecore.FixationFilter
import sg.hackrift.gazecore.RiskScorer
import sg.hackrift.gazecore.pickRanked
import sg.hackrift.gazecore.Gestures
import sg.hackrift.gazecore.Mode
import sg.hackrift.gazecore.Median2D
import sg.hackrift.gazecore.OneEuro
import sg.hackrift.gazecore.PersonalHead
import sg.hackrift.gazecore.Pt
import sg.hackrift.gazecore.Target
import sg.hackrift.gazecore.Timings
import sg.hackrift.gazecore.snap
import sg.hackrift.gazecore.OnlineCorrection
import sg.hackrift.gazecore.headTurned
import sg.hackrift.gazecore.FaceClick
import sg.hackrift.gazecore.pickerRows
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import kotlin.concurrent.thread

/**
 * The controller on Android: the counterpart of desktop/gazectl/app.py.
 *
 * Why an AccessibilityService: it is the only API that lets a third-party app read
 * other apps' buttons (for snapping and AI) and press them, go Back/Home, and draw
 * over everything including the keyboard. This is the same mechanism TalkBack and
 * Switch Access use. (iOS has no equivalent for third parties, hence no iPhone port.)
 */
class GazeAccessibilityService : AccessibilityService() {
    private val main = Handler(Looper.getMainLooper())
    private lateinit var overlay: OverlayView
    private var W = 1080.0
    private var H = 2340.0
    private var cal: Calibration? = null
    // Heavier smoothing than the 0.5 / 0.003 default (same as desktop Settings.smooth_*):
    // with the fixation filter, cursor travel while staring dropped 425 -> 73 px/s on the bench.
    private val fx = OneEuro(0.25, 0.001); private val fy = OneEuro(0.25, 0.001)
    private val med = Median2D(5)   // outlier-rejecting median before One Euro (see gazecore Median2D)
    private lateinit var gest: Gestures
    // 1.6 s: round 2 live test, faster dwells fired before the user could react.
    // spreadPx = 1.5 x the 60 px fixation radius, as desktop dwell_spread_k.
    private val dwell = Dwell(1.6, 0.8).apply { spreadPx = 90.0 }
    // Calm cursor (see FixationFilter): moves only when the gaze settles; dwell runs only then.
    private val fix = FixationFilter(radius = 60.0)
    private var snapped: Target? = null
    private val nodes = mutableMapOf<String, AccessibilityNodeInfo>()
    private var appTargets = listOf<Target>()
    private var lastScan = 0L
    private var tts: TextToSpeech? = null
    private var stt: SpeechRecognizer? = null
    private var captionsOn = false
    private val captionLog = ArrayDeque<String>()
    private val bg = Executors.newSingleThreadExecutor()
    private var toastUntil = 0L

    // calibration state
    private var calibrating = false
    private var calI = 0
    private var calT0 = 0.0
    private val calBuf = mutableListOf<DoubleArray>()
    private val calFeats = mutableListOf<DoubleArray>(); private val calTargets = mutableListOf<Pt>(); private val calEars = mutableListOf<Double>()
    private lateinit var calPts: List<Pt>

    private val onSample: (GazeFeatures?) -> Unit = { f -> onSample(f) }
    private val intent = IntentModel()
    private val guard = FaceGuard()
    private val risk = RiskScorer()
    private var guardState = "ok"
    private var prevLabel = ""
    private var typedAt = -1e9
    private val warned = HashSet<String>()

    /** Visible text of the active window, for the payment risk check (stays on the phone). */
    private fun screenText(): String {
        val sb = StringBuilder()
        fun walkText(n: AccessibilityNodeInfo?, depth: Int) {
            if (n == null || depth > 30 || sb.length > 600) return
            n.text?.let { sb.append(it).append(' ') }
            for (i in 0 until n.childCount) walkText(n.getChild(i), depth + 1)
        }
        walkText(rootInActiveWindow, 0)
        return sb.toString()
    }

    override fun onServiceConnected() {
        val wm = getSystemService(WindowManager::class.java)
        val b = wm.currentWindowMetrics.bounds
        W = b.width().toDouble(); H = b.height().toDouble()
        // Edge gestures off: at webcam accuracy the gaze lands on edges by accident (round 2
        // live test: ~20 scrolls, 3 Backs, 2 emergency alerts). Back/Scroll/Emergency are menu tiles.
        gest = Gestures(Timings(), W, H, 0.04, edgeBack = false, edgeScroll = false, edgeEmergency = false)
        calPts = Calibration.ninePoints(W.toInt(), H.toInt())
        overlay = OverlayView(this)
        wm.addView(overlay, WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            // NOT_TOUCHABLE: touches go through to apps, so a caregiver can still use the phone normally.
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT))
        tts = TextToSpeech(this) {}
        GazeBus.speak = { say(it) }
        GazeBus.imeAction = { if (it == "ai") openAiTiles() }
        GazeBus.calibrate = { startCalibration() }
        cal = GazeBus.loadCalibration(this)
        GazeBus.subscribe(onSample)
        startForegroundService(Intent(this, GazeCameraService::class.java))
        if (cal == null) main.postDelayed({ startCalibration() }, 2000)
        tick()
    }

    private fun tick() {
        if (SystemClock.uptimeMillis() > toastUntil) overlay.toast = ""
        overlay.emergencyLeft = gest.emergencyDeadline?.let { (it - now()).coerceAtLeast(0.0) }
        overlay.invalidate()
        main.postDelayed(::tick, 33)
    }

    private fun now() = SystemClock.uptimeMillis() / 1000.0
    private fun say(s: String) { tts?.speak(s, TextToSpeech.QUEUE_FLUSH, null, "gz") }
    private fun toast(s: String, secs: Int = 3) { overlay.toast = s; toastUntil = SystemClock.uptimeMillis() + secs * 1000L }

    // ------------------------------------------------------------- per frame
    private fun onSample(f: GazeFeatures?) {
        val t = now()
        if (calibrating) { calibStep(f, t); return }
        val c = cal ?: return
        // The intent model's expected error must match this user's real (held-out) error:
        // a fixed 70 px against a measured ~230 px made it over-confident in the nearest
        // target. Same 0.7 x cv rule as the desktop profile, clamped the same way.
        intent.sigmaPx = (0.7 * (if (c.cvPx.isFinite()) c.cvPx else 100.0)).coerceIn(35.0, 200.0)
        val closed = f != null && f.ear < c.earOpen * 0.65
        var x: Double? = null; var y: Double? = null
        var resting = true
        if (f != null && !closed) {
            val p = c.predict(f.vector())
            lastRaw = p; lastHidden = f.cnnH
            // corr starts at the centre-hold offset (Calibration.holdOffset) and then learns
            // gain + offset from confirmed selections.
            val k = corr ?: OnlineCorrection(W, H, bias).also { corr = it }
            val q0 = k.apply(p)
            val d = personal.apply(f.cnnH)   // per-user eye-model correction (0 until fitted)
            val q = Pt(q0.x + d.x, q0.y + d.y)
            val (mx, my) = med.filter(q.x, q.y, t)
            val shown = fix.update(fx.filter(mx, t), fy.filter(my, t), t)
            x = shown.x; y = shown.y; resting = fix.fixating
            // Head turned far from the calibration pose: cursor shown, nothing selected.
            if (headTurned(f.yaw, f.pitch, refYaw, refPitch)) resting = false
        }
        val changed = corr?.tick(t) == true
        if (personal.tick(t) || changed) personal.refit(corr)
        val state = guard.update(t, f?.nFaces ?: 0, f?.ear, c.earOpen * 0.65, f?.h, f?.v,
            Math.toDegrees(f?.yaw ?: 0.0), Math.toDegrees(f?.pitch ?: 0.0))
        if (state != guardState) {
            guardState = state
            when (state) {
                "multi_face" -> { dwell.reset(); say("Locked. Someone else is in view.") }
                "not_live" -> { dwell.reset(); say("Paused. Please blink.") }
            }
            toast(when (state) { "multi_face" -> "Locked: more than one face"; "not_live" -> "Paused: blink to continue"; else -> "" }, 5)
        }
        if (state != "ok") { x = null; y = null }   // locked / not live / away: nothing can click
        intent.push(x, y)
        val targets = targets()
        // Snap radius follows the measured (held-out) calibration error, not a fixed 200 px.
        val radius = c.snapRadius()
        val s = if (x != null && y != null && x in 0.0..W && y in 0.0..H) {
            if (overlay.panel != null) snap(x, y, targets, radius, snapped)
            else pickRanked(intent.rank(targets, ctx(), radius), snapped)?.target
        } else null
        if (s == null || s.id != snapped?.id) { fixRaw.clear(); fixHidden.clear() }
        if (s != null) { lastRaw?.let { fixRaw += it }; lastHidden?.let { fixHidden += it } }
        snapped = s
        val events = gest.update(Frame(t, f != null, closed, x, y, s != null))
        GazeBus.lowPower = gest.mode == Mode.SLEEP
        events.forEach { onGesture(it, t) }
        if (gest.mode == Mode.AWAKE) {
            dwell.update(t, s, s != null && (s.risky || risk.isPayment(s.label)), x, y, paused = !resting)?.let { (kind, tgt) ->
                if (kind == "select") { if (!maybePick(tgt, radius)) { learn(tgt, t); select(tgt) } } else say("Blink long to confirm ${tgt.label}")
            }
            // Optional facial-gesture click (pref click_method = gesture | both; default dwell).
            val cm = clickMethod
            if (cm != "dwell" && f != null && faceClick.update(t, f.jawOpen, f.browUp) && s != null && resting) {
                dwell.reset()
                if (s.risky || risk.isPayment(s.label)) { dwell.arm(s, t); say("Blink long to confirm ${s.label}") }
                else if (!maybePick(s, radius)) { learn(s, t); select(s) }
            }
        } else dwell.reset()
        overlay.gaze = if (x != null && y != null) Pt(x, y) else null
        overlay.snapped = s; overlay.progress = dwell.progress; overlay.armed = dwell.armed
        overlay.mode = gest.mode.name.lowercase(); overlay.zone = gest.zoneProgress(t)
    }

    private fun targets(): List<Target> {
        overlay.panel?.let { return it.targets }
        if (SystemClock.uptimeMillis() - lastScan > 500) scanNodes()  // node walks cost ms; 2 Hz is plenty
        return listOf(overlay.menuDot) + appTargets
    }

    private fun scanNodes() {
        lastScan = SystemClock.uptimeMillis()
        nodes.clear()
        val out = mutableListOf<Target>()
        // All interactive windows, not just the active one: the keyboard (our GazeIme)
        // lives in its own window and its keys must be gaze-pressable.
        for (w in windows) {
            if (w.type == AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY) continue
            val root = w.root ?: continue
            walk(root, out, 0)
        }
        appTargets = out
    }

    private fun walk(n: AccessibilityNodeInfo, out: MutableList<Target>, depth: Int) {
        if (depth > 40 || out.size > 300 || !n.isVisibleToUser) return
        if (n.isClickable || n.isEditable || n.isCheckable || n.isLongClickable) {
            val r = Rect(); n.getBoundsInScreen(r)
            if (r.width() > 8 && r.height() > 8) {
                val label = (n.text ?: n.contentDescription ?: n.hintText ?: "").toString().take(80)
                val id = "n${out.size}"
                nodes[id] = n
                out += Target(id, r.left.toDouble(), r.top.toDouble(), r.width().toDouble(), r.height().toDouble(), label,
                    "a11y", RISKY.containsMatchIn(label), n.isEditable)
            }
        }
        for (i in 0 until n.childCount) n.getChild(i)?.let { walk(it, out, depth + 1) }
    }

    private fun onGesture(e: String, t: Double) {
        when (e) {
            "wake" -> say("Ready")
            "pause" -> { overlay.panel = null; say("Paused") }
            "resume" -> say("Resumed")
            "long_blink" -> dwell.confirm(t)?.let { select(it) }
            "back" -> if (overlay.panel != null) closePanel() else performGlobalAction(GLOBAL_ACTION_BACK)
            "scroll_up", "scroll_down" -> if (overlay.panel == null) scroll(e == "scroll_down")
            "emergency_armed" -> say("Emergency alert in 5 seconds. Blink long to cancel.")
            "emergency_cancel" -> say("Emergency cancelled")
            "emergency_fire" -> fireEmergency()
        }
    }

    // ------------------------------------------------------------- actions
    private fun ctx() = IntentContext(site = rootInActiveWindow?.packageName?.toString() ?: "", prevLabel = prevLabel,
        typedRecently = now() - typedAt < 20)

    private fun select(t: Target) {
        Log.i("gazectl", "select '${t.label.take(40)}' (${t.source}) at ${t.center.x.toInt()},${t.center.y.toInt()}")
        if (t.id == "menu") { openMenu(); return }
        overlay.panel?.let { p -> p.items[t.id]?.action?.invoke(); return }
        intent.learn(ctx(), t.label); prevLabel = t.label
        if (risk.isPayment(t.label)) {
            // Android PoC: payments already need a long blink (risky -> armed). Unusual
            // ones get the spoken scam warning first; the desktop has the full gaze slider.
            val r = risk.score(t.label, screenText(), ctx().site)
            if (r.level == "high" && !warned.contains(t.id)) {
                warned += t.id
                say("Check before you pay. " + r.reasons.joinToString(". ") + ". Look at it again and blink long only if you are sure.")
                return
            }
            risk.record(r, ctx().site)
        }
        val n = nodes[t.id]
        // Prefer the semantic click (exact element, works even if our bounds are stale);
        // fall back to a synthetic tap for views that aren't marked clickable themselves.
        if (n == null || !n.performAction(AccessibilityNodeInfo.ACTION_CLICK)) tap(t.center)
        lastScan = 0
    }

    private var lastRaw: Pt? = null
    private var lastHidden: DoubleArray? = null
    private val fixHidden = mutableListOf<DoubleArray>()
    private val personal = PersonalHead()                                  // see gazecore PersonalHead
    private val calFrames = mutableListOf<Triple<DoubleArray, DoubleArray?, Pt>>()   // (features, hidden, dot)
    private val faceClick = FaceClick()
    private val clickMethod get() = getSharedPreferences("gazectl", MODE_PRIVATE).getString("click_method", "dwell") ?: "dwell"

    /** Big targets: a dwell on an app element with others near it opens big tiles of
     *  those candidates (in their on-screen order) instead of tapping a guess - the
     *  Android counterpart of the desktop zoom view. True if the picker opened. */
    private fun maybePick(tgt: Target, radius: Double): Boolean {
        if (overlay.panel != null || tgt.id == "menu" || tgt.source == "overlay") return false
        val rows = pickerRows(targets().filter { it.id != "menu" && it.source != "overlay" }, tgt.center, radius * 0.6)
        if (rows.sumOf { it.size } < 2) return false
        val grey = 0xFF444444.toInt()
        show(Panel("Which one?", rows.map { r -> r.map { c -> PItem(c.label.ifBlank { "unlabelled" }.take(40), risky = c.risky) { closePanel(); select(c) } } } +
            listOf(listOf(PItem("Close", color = grey) { closePanel() }))))
        say("Which one?")
        return true
    }

    /** Feed a dwell-confirmed selection to the silent recalibration. An undo key takes
     *  back the previous pick (it was probably the wrong target) and is itself learned. */
    private fun learn(tgt: Target, t: Double) {
        val k = corr ?: return
        if (tgt.label in setOf("Close", "Back", "Cancel", "⌫")) { k.cancel(t); personal.cancel(t) }
        k.add(fixRaw.toList(), tgt.center, Pt(tgt.w, tgt.h), t)
        if (fixRaw.isNotEmpty() && fixHidden.isNotEmpty()) {
            val h = DoubleArray(fixHidden[0].size) { j -> fixHidden.sumOf { it[j] } / fixHidden.size }
            personal.add(h, Pt(fixRaw.sumOf { it.x } / fixRaw.size, fixRaw.sumOf { it.y } / fixRaw.size), tgt.center, t)
        }
    }

    private fun tap(p: Pt) {
        val path = Path().apply { moveTo(p.x.toFloat(), p.y.toFloat()) }
        dispatchGesture(GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(path, 0, 60)).build(), null, null)
    }

    private fun scroll(forward: Boolean) {
        val scrollable = findScrollable(rootInActiveWindow)
        val ok = scrollable?.performAction(if (forward) AccessibilityNodeInfo.ACTION_SCROLL_FORWARD else AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD) ?: false
        if (!ok) {  // e.g. YouTube's custom lists: swipe instead
            val path = Path().apply {
                moveTo((W / 2).toFloat(), (H * if (forward) 0.7 else 0.3).toFloat())
                lineTo((W / 2).toFloat(), (H * if (forward) 0.3 else 0.7).toFloat())
            }
            dispatchGesture(GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(path, 0, 300)).build(), null, null)
        }
        lastScan = 0
    }

    private fun findScrollable(n: AccessibilityNodeInfo?): AccessibilityNodeInfo? {
        if (n == null) return null
        if (n.isScrollable && n.isVisibleToUser) return n
        for (i in 0 until n.childCount) findScrollable(n.getChild(i))?.let { return it }
        return null
    }

    private fun setText(text: String): Boolean {
        typedAt = now()
        val f = rootInActiveWindow?.findFocus(AccessibilityNodeInfo.FOCUS_INPUT) ?: return false
        val args = Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text) }
        return f.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }

    // ------------------------------------------------------------- panels
    /** Scroll strip (desktop docs/IMPROVEMENTS.md #10): arrows repeat while looked at,
     *  the app stays visible. Sim: 2500 px in 31.7 s instead of 66.6 s via the menu. */
    private fun openScroll() = show(Panel("Scroll", listOf(
        listOf(PItem("▲", repeat = true) { scroll(false) }), listOf(PItem("▼", repeat = true) { scroll(true) }),
        listOf(PItem("Done", color = 0xFF444444.toInt()) { closePanel() })), side = (W * 0.3).toInt()))

    private fun show(p: Panel) { p.layout(W.toInt(), H.toInt()); overlay.panel = p; snapped = null; dwell.reset() }
    private fun closePanel() { overlay.panel = null; dwell.reset() }
    private fun global(a: Int): () -> Unit = { closePanel(); main.postDelayed({ performGlobalAction(a) }, 250) }

    private fun openMenu() {
        val purple = 0xFF4A2B7A.toInt(); val grey = 0xFF444444.toInt()
        // First page: 6 big tiles (the full menu's 15 small ones were easy to miss).
        show(Panel("Menu", listOf(
            listOf(PItem("AI: what next?", color = purple) { openAiTiles() }, PItem("Speak phrases") { openPhrases() }),
            listOf(PItem("Back", action = global(GLOBAL_ACTION_BACK)), PItem("Scroll…") { openScroll() }),
            listOf(PItem("More…", color = 0xFF2B5A5A.toInt()) { openFullMenu() }, PItem("Close", color = grey) { closePanel() }),
        )))
    }

    private fun openFullMenu() {
        val purple = 0xFF4A2B7A.toInt(); val grey = 0xFF444444.toInt()
        show(Panel("Menu", listOf(
            listOf(PItem("AI: what next?", color = purple) { openAiTiles() }, PItem("Speak phrases") { openPhrases() }, PItem("Close", color = grey) { closePanel() }),
            listOf(PItem("Home", action = global(GLOBAL_ACTION_HOME)), PItem("Recent apps", action = global(GLOBAL_ACTION_RECENTS)), PItem("Notifications", action = global(GLOBAL_ACTION_NOTIFICATIONS))),
            listOf(PItem("Mic: dictate") { dictate() }, PItem(if (captionsOn) "Captions off" else "Captions on") { toggleCaptions() }, PItem("Call carer", color = 0xFF7A5A2B.toInt()) { callCarer() }),
            listOf(PItem("Read screen") { readScreen() }, PItem("Recalibrate") { startCalibration() }, PItem("Pause") { closePanel(); gest.mode = Mode.PAUSED; say("Paused") }),
            listOf(PItem("Back", action = global(GLOBAL_ACTION_BACK)), PItem("Scroll up") { closePanel(); scroll(false) },
                PItem("Scroll down") { closePanel(); scroll(true) },
                // Tile -> long-blink confirm (risky) -> 5 s countdown that a long blink cancels.
                PItem("EMERGENCY", risky = true) { closePanel(); gest.armEmergency(now()); say("Emergency alert in 5 seconds. Blink long to cancel.") }),
        )))
    }

    private fun openPhrases() {
        val ph = listOf("I'm in pain", "Water please", "Call the nurse", "Yes", "No", "Thank you",
            "I need the toilet", "Please turn me", "I'm too hot", "I'm too cold", "Wait a moment", "I love you")
        val items = ph.map { p -> PItem(p, color = 0xFF1F4D5C.toInt()) { say(p) } }
        show(Panel("Speak", items.chunked(3) + listOf(listOf(PItem("Menu") { openMenu() }, PItem("Close") { closePanel() }))))
    }

    // ------------------------------------------------------------- AI tiles
    private fun openAiTiles() {
        closePanel()
        val key = GazeBus.apiKey(this)
        if (key.isEmpty()) { toast("No API key set in the gazectl app"); return }
        toast("Looking at your screen…", 20)
        scanNodes()
        val snapshot = appTargets.toList()
        val lines = snapshot.joinToString("\n") { "${it.id} | ${if (it.editable) "editable" else "button"} | \"${it.label}\"" }
        val ctx = "App: ${rootInActiveWindow?.packageName ?: ""}" +
            if (captionLog.isNotEmpty()) "\nPeople in the room just said: " + captionLog.joinToString(" | ") else ""
        // 400 ms: let our panel disappear before the screenshot so the AI sees the app, not our menu.
        main.postDelayed({
            takeScreenshot(Display.DEFAULT_DISPLAY, bg, object : TakeScreenshotCallback {
                override fun onSuccess(s: ScreenshotResult) {
                    val hw = Bitmap.wrapHardwareBuffer(s.hardwareBuffer, s.colorSpace) ?: return
                    val sw = hw.copy(Bitmap.Config.ARGB_8888, false)
                    s.hardwareBuffer.close()
                    val small = Bitmap.createScaledBitmap(sw, 720, (720.0 * sw.height / sw.width).toInt(), true)
                    val bos = ByteArrayOutputStream(); small.compress(Bitmap.CompressFormat.JPEG, 70, bos)
                    val b64 = Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP)
                    try {
                        val json = AiClient(key).suggestTiles(b64, lines, ctx)
                        main.post { showTiles(JSONObject(json), snapshot) }
                    } catch (e: Exception) { main.post { toast("AI failed: ${e.message}", 6) } }
                }
                override fun onFailure(code: Int) { main.post { toast("Screenshot failed ($code)") } }
            })
        }, 400)
    }

    private fun showTiles(o: JSONObject, snap: List<Target>) {
        toast("", 0)
        val byId = snap.associateBy { it.id }
        val arr = o.getJSONArray("tiles")
        val items = (0 until minOf(arr.length(), 6)).mapNotNull { i ->
            val t = arr.getJSONObject(i)
            val action = t.getString("action"); val el = byId[t.getString("element_id")]
            if (action in setOf("click", "type") && el == null) return@mapNotNull null  // never act on a made-up id
            PItem(t.getString("label"), t.getBoolean("risky"), 0xFF4A2B7A.toInt()) {
                closePanel()
                main.postDelayed({
                    when (action) {
                        "click" -> select(el!!)
                        "type" -> { select(el!!); main.postDelayed({ setText(t.getString("text")) }, 400) }
                        "scroll_down" -> scroll(true)
                        "scroll_up" -> scroll(false)
                        "back" -> performGlobalAction(GLOBAL_ACTION_BACK)
                        "speak" -> say(t.getString("text"))
                    }
                }, 250)
            }
        }
        if (items.isEmpty()) { say("No suggestions"); return }
        show(Panel("Suggested", items.chunked(2) + listOf(listOf(PItem("Menu") { openMenu() }, PItem("Close") { closePanel() }))))
        say(items.take(4).joinToString(", ") { it.label })
    }

    // ------------------------------------------------------------- speech
    private fun recognizer(onText: (String) -> Unit, onEnd: () -> Unit): SpeechRecognizer {
        val r = SpeechRecognizer.createSpeechRecognizer(this)
        r.setRecognitionListener(object : RecognitionListener {
            override fun onResults(b: Bundle) { b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.let(onText); onEnd() }
            override fun onError(e: Int) { onEnd() }
            override fun onReadyForSpeech(p: Bundle?) {}
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(v: Float) {}
            override fun onBufferReceived(b: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onPartialResults(b: Bundle?) {}
            override fun onEvent(t: Int, b: Bundle?) {}
        })
        return r
    }

    private fun listenIntent() = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)  // on-device where the phone supports it
    }

    private fun dictate() {
        closePanel()
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { toast("Speech recognition not available"); return }
        stt?.destroy()
        stt = recognizer({ txt -> if (!setText(txt)) toast("Heard: $txt", 6) }, {}).also { it.startListening(listenIntent()) }
        say("Listening")
    }

    private fun toggleCaptions() {
        closePanel()
        captionsOn = !captionsOn
        if (!captionsOn) { stt?.destroy(); overlay.captions = ""; say("Captions off"); return }
        say("Captions on")
        fun loop() {
            if (!captionsOn) return
            stt?.destroy()
            // Android's recognizer stops after each utterance, so restart it until the user turns captions off.
            stt = recognizer({ txt -> overlay.captions = txt; captionLog.addLast(txt); if (captionLog.size > 5) captionLog.removeFirst() },
                { main.postDelayed({ loop() }, 300) }).also { it.startListening(listenIntent()) }
        }
        main.postDelayed({ loop() }, 1500)  // wait for "Captions on" to finish so we don't caption ourselves
    }

    private fun readScreen() {
        closePanel()
        val texts = mutableListOf<String>()
        fun walk(n: AccessibilityNodeInfo?) {
            if (n == null || texts.size > 30) return
            n.text?.toString()?.takeIf { it.isNotBlank() && n.isVisibleToUser }?.let { texts += it }
            for (i in 0 until n.childCount) walk(n.getChild(i))
        }
        walk(rootInActiveWindow)
        say(texts.joinToString(". ").take(600).ifEmpty { "Nothing to read" })
    }

    // ------------------------------------------------------------- emergency
    private fun post(msg: String, urgent: Boolean) {
        val hook = GazeBus.webhook(this)
        if (hook.isEmpty()) { toast("No carer alert set up in the gazectl app", 6); return }
        thread {
            val res = try {
                (URL(hook).openConnection() as HttpURLConnection).run {
                    requestMethod = "POST"; doOutput = true; connectTimeout = 8000
                    if (urgent && "ntfy" in hook) { setRequestProperty("Priority", "urgent"); setRequestProperty("Tags", "rotating_light") }
                    outputStream.use { it.write(msg.toByteArray()) }
                    if (responseCode in 200..299) "Carer alerted" else "Alert failed: HTTP $responseCode"
                }
            } catch (e: Exception) { "Alert FAILED: ${e.message}" }
            main.post { toast(res, 10) }
        }
    }

    private fun fireEmergency() {
        closePanel(); gest.cancelEmergency()
        say("Emergency. I need help now. Emergency. I need help now.")
        toast("EMERGENCY ALERT SENT", 15)
        post("EMERGENCY: eye-control user needs help now.", true)
    }

    private fun callCarer() { closePanel(); say("Calling my carer"); post("Your eye-control user is asking for you (not an emergency).", false) }

    // ------------------------------------------------------------- calibration
    fun startCalibration() {
        closePanel(); calibrating = true; GazeBus.lowPower = false
        calI = 0; calT0 = now() + 3.0
        calBuf.clear(); calFeats.clear(); calTargets.clear(); calEars.clear(); calFrames.clear()
        holding = false; holdFeats.clear(); calBadSince = -1.0
        overlay.calibPoint = calPts[0]
        say("Calibration. Follow the yellow dot with your eyes. Keep your head still.")
    }

    private val EDGE = 0.25
    /** Final "keep looking at the centre" stare after the 9 dots. Its residual seeds the
     *  bias: on the desktop bench the fit alone sat 150-300 px too low (see holdOffset). */
    private val HOLD_S = 2.5
    private val BAD_GRACE_S = 0.5
    private val MIN_DOT_SAMPLES = 12   // 70% kept by robust() -> 8, the quality gate's minimum
    private val MAX_COLLECT_S = 4.0

    // The analysis image is NOT mirrored: a face on the image's right means the user
    // must move to THEIR right.
    private fun moveHint(f: GazeFeatures) =
        if (f.tx > 0.5) "Move a little to your right, into the middle of the camera"
        else "Move a little to your left, into the middle of the camera"
    private var calBadSince = -1.0
    private var holding = false
    private val holdFeats = mutableListOf<DoubleArray>()
    private var bias = Pt(0.0, 0.0)
    // Silent recalibration (gazecore OnlineCorrection), seeded with the hold offset.
    private var corr: OnlineCorrection? = null
    private val fixRaw = mutableListOf<Pt>()   // raw estimates while on the current target
    private var refYaw = Double.NaN; private var refPitch = Double.NaN   // head pose during calibration

    private fun calibStep(f: GazeFeatures?, t: Double) {
        val settle = 0.7; val collect = 1.3
        val dt = t - calT0
        // Shrinking-dot progress; on a slow camera it may sit at 1.0 while samples finish.
        overlay.calibPhase = (dt / (settle + collect)).coerceIn(0.0, 1.0)
        if (dt < 0) return
        // No face, or a face cut off by the edge of the camera picture (its landmarks are
        // guesses): hold this dot and say what to do, instead of letting the clock run
        // through all nine points with no samples. A face that is merely OFF-CENTRE but
        // fully visible is used: the emulator crops the webcam off-centre, and holding on
        // "nose outside 25-75%" kept dot 1 stuck forever (round 2 live test). The cv
        // quality gate at the end still rejects a calibration that came out bad.
        // Only after BAD_GRACE_S of continuous trouble: on the emulator the face was found
        // in just 9 of 14 frames, and restarting the dot on every dropped frame also left
        // calibration stuck on dot 1.
        if (f == null || f.clipped) {
            if (calBadSince < 0) calBadSince = t
            if (t - calBadSince < BAD_GRACE_S) return   // skip the frame; the dot's clock keeps running
            calT0 = t; calBuf.clear()
            toast(if (f == null) "I can't see your face. Face the camera, with light on your face."
                  else "Your face is cut off at the edge of the camera. ${moveHint(f)}", 2)
            return
        }
        calBadSince = -1.0
        // Off-centre but usable: advice only, never blocks.
        if (f.tx < EDGE || f.tx > 1 - EDGE) toast(moveHint(f), 2)
        if (holding) {
            overlay.calibPhase = (dt / (settle + HOLD_S)).coerceIn(0.0, 1.0)
            if (dt >= settle && f.ear > 0.12) holdFeats += f.vector()
            if (dt >= settle + HOLD_S) finishCalibration(t)
            return
        }
        if (dt >= settle && f.ear > 0.12) { calBuf += f.vector(); calEars += f.ear; calFrames += Triple(f.vector(), f.cnnH, calPts[calI]) }
        // Collect for `collect` s AND until MIN_DOT_SAMPLES frames, up to MAX_COLLECT_S.
        // WHY: the emulator analyses only ~5.5 frames/s, so a fixed 1.3 s gave every dot
        // ~7 samples (5 after the 70% outlier trim), below the 8 the quality gate needs:
        // calibration was rejected with goodDots=0 every time (round 2 live test).
        if (dt < settle + collect || (calBuf.size < MIN_DOT_SAMPLES && dt < settle + MAX_COLLECT_S)) return
        Calibration.robust(calBuf).forEach { calFeats += it; calTargets += calPts[calI] }
        calBuf.clear(); calI++; calT0 = t
        if (calI < calPts.size) { overlay.calibPoint = calPts[calI]; return }
        // Last dot done: centre hold (same as the desktop's hold test).
        holding = true; overlay.calibPoint = Pt(W / 2, H / 2)
        say("Now keep looking at the dot")
    }

    private fun finishCalibration(t: Double) {
        holding = false
        overlay.calibPoint = null; calibrating = false
        try {
            val c = Calibration.fit(calFeats, calTargets, calEars)
            // Quality gate: a calibration that cannot place the gaze within ~half the
            // screen would make the phone tap at random. Keep the old one and retry.
            val goodDots = calTargets.groupingBy { it }.eachCount().count { it.value >= 8 }
            if (c.cvPx > 0.6 * minOf(W, H) || goodDots < 6) {
                Log.w("gazectl", "calibration rejected cv=%.0f goodDots=%d".format(c.cvPx, goodDots))
                toast("Calibration too rough (~${c.cvPx.toInt()} px). Again: face the camera, light on your face.", 6)
                say("Let's try that again")
                main.postDelayed({ startCalibration() }, 4000)
                return
            }
            cal = c; GazeBus.saveCalibration(this, c); fx.reset(); fy.reset(); med.reset(); fix.reset()
            bias = Calibration.holdOffset(c, holdFeats, Pt(W / 2, H / 2))
            corr = OnlineCorrection(W, H, bias)
            // Personal head from this calibration's frames, 8 per dot spread over the dot
            // (its ridge strength was measured with 8 per dot).
            personal.setCalibration(calFrames.filter { it.second != null }.groupBy { it.third }.flatMap { (dot, fr) ->
                val k = minOf(8, fr.size)
                (0 until k).map { i -> fr[if (k == 1) 0 else i * (fr.size - 1) / (k - 1)] }
                    .map { Triple(it.second!!, c.predict(it.first), dot) }
            })
            personal.refit(corr)
            refYaw = calFeats.map { it[2] }.average(); refPitch = calFeats.map { it[3] }.average()
            gest.mode = Mode.AWAKE
            dwell.holdOff(t + 2.5)   // let the eyes leave the last dot before anything can fire
            Log.i("gazectl", "calibrated cv=%.0f rmse=%.0f lam=%.2f snapRadius=%.0f samples=%d holdBias=%+.0f,%+.0f holdFrames=%d".format(
                c.cvPx, c.rmsePx, c.lam, c.snapRadius(), calFeats.size, bias.x, bias.y, holdFeats.size))
            val q = if (c.cvPx < 150) "good" else if (c.cvPx < 300) "usable - buttons will be snapped" else "rough - add light and recalibrate"
            toast("Calibrated: ~${c.cvPx.toInt()} px ($q)", 6); say("Calibration done")
        } catch (e: IllegalArgumentException) {
            toast("Calibration failed: ${e.message}", 6); main.postDelayed({ startCalibration() }, 3000)
        }
    }

    // ------------------------------------------------------------- events
    override fun onAccessibilityEvent(e: AccessibilityEvent) {
        when (e.eventType) {
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED, AccessibilityEvent.TYPE_VIEW_SCROLLED -> lastScan = 0
            // Read incoming notifications aloud (WhatsApp messages etc.) while awake: the
            // user may not be able to pull down the shade to look.
            AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED ->
                if (gest.mode == Mode.AWAKE && e.text.isNotEmpty()) say("Notification. " + e.text.joinToString(" ").take(200))
        }
    }

    override fun onInterrupt() {}

    override fun onDestroy() {
        GazeBus.unsubscribe(onSample)
        stopService(Intent(this, GazeCameraService::class.java))
        tts?.shutdown(); stt?.destroy()
        super.onDestroy()
    }

    companion object {
        val RISKY = Regex("\\b(send|pay|buy|purchase|checkout|delete|remove|transfer|confirm|post|call|book)\\b", RegexOption.IGNORE_CASE)
    }
}
