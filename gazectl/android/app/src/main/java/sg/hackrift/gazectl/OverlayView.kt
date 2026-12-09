package sg.hackrift.gazectl

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.view.View
import sg.hackrift.gazecore.Pt
import sg.hackrift.gazecore.Target

class PItem(val label: String, val risky: Boolean = false, val color: Int = 0xFF2B3A55.toInt(),
            val repeat: Boolean = false, val action: () -> Unit)

/** side > 0: a strip that wide at the right edge, so the page stays visible (scroll strip). */
class Panel(val title: String, val rows: List<List<PItem>>, val side: Int = 0) {
    val targets = mutableListOf<Target>()
    val items = mutableMapOf<String, PItem>()

    /** Big uniform tiles: on a 1080x2340 phone a 3-wide grid gives ~350 px tiles, above gaze error. */
    fun layout(w: Int, h: Int, top: Int = 200) {
        targets.clear(); items.clear()
        val gap = 16.0
        val rh = (h - top - gap) / rows.size
        val x0 = if (side > 0) (w - side).toDouble() else 0.0
        rows.forEachIndexed { r, row ->
            val cw = ((if (side > 0) side else w) - gap) / row.size
            row.forEachIndexed { c, it ->
                val id = "panel:$r:$c"
                targets += Target(id, x0 + c * cw + gap, top + r * rh + gap, cw - gap, rh - gap, it.label, "overlay", it.risky,
                    repeat = it.repeat)
                items[id] = it
            }
        }
    }
}

/** Drawn on a TYPE_ACCESSIBILITY_OVERLAY window that is NOT touchable: touches pass
 *  through to apps (a caregiver can still use the phone normally), and gaze selects. */
class OverlayView(ctx: Context) : View(ctx) {
    var gaze: Pt? = null
    var snapped: Target? = null
    var progress = 0.0
    var armed: Target? = null
    var panel: Panel? = null
    var mode = "sleep"
    var zone: Pair<String?, Double> = null to 0.0
    var toast = ""
    var captions = ""
    var emergencyLeft: Double? = null
    var calibPoint: Pt? = null
    var calibPhase = 0.0
    var menuDot = Target("menu", 0.0, 160.0, 170.0, 170.0, "Menu")

    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val text = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; isFakeBoldText = true }

    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
        menuDot = Target("menu", w - 190.0, 160.0, 190.0, 190.0, "Menu")  // below the status bar, top-right
    }

    private fun label(c: Canvas, s: String, r: RectF, size: Float) {
        text.textSize = size
        val l = StaticLayout.Builder.obtain(s, 0, s.length, text, r.width().toInt().coerceAtLeast(1))
            .setAlignment(Layout.Alignment.ALIGN_CENTER).build()
        c.save(); c.translate(r.left, r.centerY() - l.height / 2f); l.draw(c); c.restore()
    }

    private fun banner(c: Canvas, s: String, bg: Int, y: Float, h: Float = 160f) {
        fill.color = bg
        val r = RectF(width * 0.05f, y, width * 0.95f, y + h)
        c.drawRoundRect(r, 24f, 24f, fill)
        label(c, s, r, 48f)
    }

    override fun onDraw(c: Canvas) {
        val W = width.toFloat(); val H = height.toFloat()
        calibPoint?.let { p ->
            c.drawColor(Color.argb(235, 10, 10, 20))
            val r = (40 - 26 * calibPhase).toFloat()
            fill.color = Color.rgb(255, 204, 0); c.drawCircle(p.x.toFloat(), p.y.toFloat(), r, fill)
            fill.color = Color.BLACK; c.drawCircle(p.x.toFloat(), p.y.toFloat(), 5f, fill)
            label(c, "Look at the yellow dot", RectF(0f, H * 0.45f, W, H * 0.5f), 56f)
            return
        }
        panel?.let { pnl ->
            if (pnl.side > 0) {
                fill.color = Color.argb(240, 8, 12, 24); c.drawRect(W - pnl.side, 0f, W, H, fill)
            } else {
                c.drawColor(Color.argb(240, 8, 12, 24))
                label(c, pnl.title, RectF(20f, 80f, W - 20f, 190f), 60f)
            }
            for (t in pnl.targets) {
                val it = pnl.items[t.id]!!
                val hot = snapped?.id == t.id
                fill.color = if (it.risky) 0xFFB3261E.toInt() else it.color
                if (hot) fill.alpha = 255
                val r = RectF(t.x.toFloat(), t.y.toFloat(), (t.x + t.w).toFloat(), (t.y + t.h).toFloat())
                c.drawRoundRect(r, 28f, 28f, fill)
                if (hot) { stroke.color = Color.WHITE; stroke.strokeWidth = 8f; c.drawRoundRect(r, 28f, 28f, stroke) }
                label(c, it.label, RectF(r.left + 12, r.top, r.right - 12, r.bottom), 52f)
                if (hot && progress > 0) {   // progress bar under the label so the label stays readable
                    fill.color = Color.rgb(0, 230, 118)
                    c.drawRoundRect(RectF(r.left + 16, r.bottom - 34, r.left + 16 + (r.width() - 32) * progress.toFloat(), r.bottom - 16), 9f, 9f, fill)
                }
            }
        }
        if (panel == null && mode != "sleep") {
            val d = menuDot
            fill.color = Color.argb(if (snapped?.id == "menu") 240 else 150, 60, 130, 255)
            c.drawCircle(d.center.x.toFloat(), d.center.y.toFloat(), 60f, fill)
            label(c, "☰", RectF(d.x.toFloat(), d.y.toFloat(), (d.x + d.w).toFloat(), (d.y + d.h).toFloat()), 60f)
        }
        val s = snapped
        if (s != null && s.source != "overlay" && s.id != "menu") {
            stroke.color = if (s.risky) Color.rgb(255, 82, 82) else Color.rgb(0, 229, 255); stroke.strokeWidth = 6f
            c.drawRoundRect(RectF(s.x.toFloat() - 6, s.y.toFloat() - 6, (s.x + s.w).toFloat() + 6, (s.y + s.h).toFloat() + 6), 14f, 14f, stroke)
            if (progress > 0) {
                stroke.color = Color.rgb(0, 230, 118); stroke.strokeWidth = 14f
                val cx = s.center.x.toFloat(); val cy = s.center.y.toFloat()
                c.drawArc(RectF(cx - 60, cy - 60, cx + 60, cy + 60), -90f, (360 * progress).toFloat(), false, stroke)
            }
        }
        armed?.let { banner(c, "Blink long to confirm: ${it.label}", Color.argb(230, 180, 20, 30), 260f) }
        val g = gaze
        if (g != null && mode == "awake") { fill.color = Color.argb(90, 255, 255, 255); c.drawCircle(g.x.toFloat(), g.y.toFloat(), 22f, fill) }
        val (z, p) = zone
        if (z != null && p > 0) {
            fill.color = if (z == "right") Color.argb(200, 255, 40, 40) else Color.argb(180, 255, 200, 0)
            val pp = p.toFloat()
            when (z) {
                "left" -> c.drawRect(0f, H * (1 - pp) / 2, 18f, H * (1 + pp) / 2, fill)
                "right" -> c.drawRect(W - 18f, H * (1 - pp) / 2, W, H * (1 + pp) / 2, fill)
                "top" -> c.drawRect(W * (1 - pp) / 2, 0f, W * (1 + pp) / 2, 16f, fill)
                "bottom" -> c.drawRect(W * (1 - pp) / 2, H - 16f, W * (1 + pp) / 2, H, fill)
            }
        }
        if (mode == "sleep" || mode == "paused") {
            banner(c, if (mode == "paused") "Paused - close eyes 3 s to resume" else "Asleep - look at screen 2 s to wake",
                Color.argb(150, 0, 0, 0), H - 260f, 120f)
        }
        emergencyLeft?.let { banner(c, "EMERGENCY ALERT in ${it.toInt() + 1} s\nlong blink to cancel", Color.argb(240, 200, 0, 0), H / 2 - 150, 300f) }
        if (captions.isNotEmpty()) banner(c, "🗨 $captions", Color.argb(200, 0, 0, 0), H - 480f, 200f)
        if (toast.isNotEmpty()) banner(c, toast, Color.argb(220, 20, 20, 20), H - 700f)
    }
}
