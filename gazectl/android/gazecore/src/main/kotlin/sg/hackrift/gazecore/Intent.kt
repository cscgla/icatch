package sg.hackrift.gazecore

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

// Port of desktop/gazectl/intent.py, safety.py and profile.derive. The Python files
// carry the full reasoning; comments here only note where Android differs.

/** Abramowitz-Stegun 7.1.26 (|error| < 1.5e-7): kotlin.math has no erf. */
fun erf(x: Double): Double {
    val s = if (x < 0) -1.0 else 1.0
    val a = abs(x)
    val t = 1.0 / (1.0 + 0.3275911 * a)
    val y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a)
    return s * y
}

private val SUBMIT = Regex("\\b(send|submit|search|next|continue|done|ok|go|reply|save|post|pay|confirm)\\b", RegexOption.IGNORE_CASE)
private val KEYPAD = Regex("^\\s*([0-9]|\\.|00|backspace|del|⌫)\\s*$", RegexOption.IGNORE_CASE)
val AMOUNT_FIELD = Regex("(amount|\\$|sgd|s\\$|how much)", RegexOption.IGNORE_CASE)

data class IntentContext(val site: String = "", val prevLabel: String = "",
                         val typedRecently: Boolean = false, val amountScreen: Boolean = false)

data class Ranked(val target: Target, val p: Double)

class IntentModel(var sigmaPx: Double = 70.0, window: Int = 18) {
    var usePrior = true
    val freq = HashMap<String, HashMap<String, Int>>()
    val trans = HashMap<String, HashMap<String, Int>>()
    private val pts = ArrayDeque<Pt>()
    private val cap = window

    fun learn(ctx: IntentContext, label: String) {
        if (label.isBlank()) return
        val lab = label.lowercase().take(40)
        freq.getOrPut(ctx.site) { HashMap() }.merge(lab, 1, Int::plus)
        trans.getOrPut("${ctx.site}|${ctx.prevLabel.lowercase().take(40)}") { HashMap() }.merge(lab, 1, Int::plus)
    }

    fun prior(t: Target, ctx: IntentContext): Double {
        if (!usePrior || t.source == "overlay") return 1.0
        val lab = t.label.lowercase().take(40)
        var p = 1.0
        p += 0.3 * min(10, freq[ctx.site]?.get(lab) ?: 0)
        p += 1.5 * min(6, trans["${ctx.site}|${ctx.prevLabel.lowercase().take(40)}"]?.get(lab) ?: 0)
        if (ctx.typedRecently && SUBMIT.containsMatchIn(t.label) && t.label.split(" ").size <= 4) p *= 3.0
        if (ctx.amountScreen && KEYPAD.matches(t.label)) p *= 2.0
        if (t.risky) p = min(p, 1.0)
        return min(p, 12.0)
    }

    fun push(x: Double?, y: Double?) {
        if (x == null || y == null) { pts.clear(); return }
        if (pts.size == cap) pts.removeFirst()
        pts.addLast(Pt(x, y))
    }

    fun rank(targets: List<Target>, ctx: IntentContext, radius: Double): List<Ranked> {
        val last = pts.lastOrNull() ?: return emptyList()
        val cand = targets.filter { it.distance(last.x, last.y) <= radius }
        if (cand.isEmpty()) return emptyList()
        val sig = sigmaPx * sqrt(2.0)
        val n = pts.size
        val scores = cand.map { t ->
            var num = 0.0; var den = 0.0
            val area = max(t.w, 4.0) * max(t.h, 4.0)
            pts.forEachIndexed { i, p ->
                val w = 0.5 + i.toDouble() / n
                val mx = 0.5 * (erf((t.x + t.w - p.x) / sig) - erf((t.x - p.x) / sig))
                val my = 0.5 * (erf((t.y + t.h - p.y) / sig) - erf((t.y - p.y) / sig))
                num += w * mx * my / area; den += w
            }
            num / den * prior(t, ctx)
        }
        val z = scores.sum().takeIf { it > 0 } ?: 1.0
        return cand.zip(scores).map { (t, s) -> Ranked(t, s / z) }.sortedByDescending { it.p }
    }
}

fun pickRanked(ranked: List<Ranked>, current: Target?, switchMargin: Double = 0.12): Ranked? {
    if (ranked.isEmpty()) return null
    if (current != null) {
        val cur = ranked.firstOrNull { it.target.id == current.id }
        if (cur != null && ranked[0].p - cur.p < switchMargin) return cur
    }
    return ranked[0]
}

// ---------------------------------------------------------------- safety
class FaceGuard(var enabled: Boolean = true) {
    private var multi = false
    private var singleSince = 0.0
    private var lastBlink: Double? = null
    private var closed = false
    private val hist = ArrayDeque<Triple<Double, Double, Double>>()

    /** Returns "ok", "multi_face", "not_live" or "away". yaw/pitch in degrees. */
    fun update(t: Double, nFaces: Int, ear: Double?, earClosed: Double, h: Double? = null, v: Double? = null,
               yaw: Double = 0.0, pitch: Double = 0.0): String {
        if (!enabled) return "ok"
        if (nFaces > 1) { multi = true; singleSince = t; return "multi_face" }
        if (multi) { if (t - singleSince < 1.0) return "multi_face"; multi = false }
        if (nFaces == 0 || ear == null) return "ok"
        if (lastBlink == null) lastBlink = t
        if (ear < earClosed) closed = true else if (closed) { closed = false; lastBlink = t }
        if (h != null && v != null) { hist.addLast(Triple(t, h, v)); if (hist.size > 400) hist.removeFirst() }
        if (abs(yaw) > 35 || abs(pitch) > 30) return "away"
        if (t - lastBlink!! > 30.0) {
            val recent = hist.filter { t - it.first <= 10.0 }
            if (recent.size > 20 && std(recent.map { it.second }) < 0.0015 && std(recent.map { it.third }) < 0.0015) return "not_live"
        }
        return "ok"
    }

    private fun std(xs: List<Double>): Double {
        val m = xs.average()
        return sqrt(xs.sumOf { (it - m) * (it - m) } / xs.size)
    }
}

private val PAYMENT = Regex("\\b(pay|paynow|transfer|send money|checkout|check out|place order|buy|purchase|top ?up|withdraw|donate)\\b",
    RegexOption.IGNORE_CASE)
private val AMOUNT = Regex("(?:S\\$|SGD|\\$|USD|RM)\\s?([0-9][0-9,]*(?:\\.[0-9]{1,2})?)", RegexOption.IGNORE_CASE)
private val RECIPIENT = Regex("\\b(?:[Tt]o|[Rr]ecipient|[Pp]ayee)\\s*[:\\-]?\\s*([A-Z][\\w'-]*(?:[ \\t]+[A-Z][\\w'-]*){0,3})")
private val SCAM = Regex("\\b(urgent|immediately|gift ?cards?|crypto|bitcoin|usdt|investment|guaranteed returns?|police|" +
    "bank officer|safety account|verify your account|lottery|prize|customs|parcel fee|tax refund)\\b", RegexOption.IGNORE_CASE)

data class Risk(val level: String, val reasons: List<String>, val amount: Double?, val recipient: String)
data class Payment(val site: String, val amount: Double?, val recipient: String)

class RiskScorer(private val bigAmount: Double = 500.0) {
    val history = mutableListOf<Payment>()

    fun isPayment(label: String) = PAYMENT.containsMatchIn(label)

    fun score(label: String, context: String, site: String): Risk {
        if (!isPayment(label)) return Risk("none", emptyList(), null, "")
        val amount = (AMOUNT.findAll(context) + AMOUNT.findAll(label))
            .mapNotNull { it.groupValues[1].replace(",", "").toDoubleOrNull() }.maxOrNull()
        val recipient = RECIPIENT.find(context)?.groupValues?.get(1)?.trim() ?: ""
        val reasons = mutableListOf<String>()
        val past = history.filter { it.site == site }.mapNotNull { it.amount }.sorted()
        if (amount != null) {
            if (past.size >= 3) {
                val med = past[past.size / 2]
                if (amount > max(3 * med, med + 200)) reasons += "$${"%,.0f".format(amount)} is much more than usual"
            } else if (amount >= bigAmount) reasons += "$${"%,.0f".format(amount)} is a large amount"
        }
        if (recipient.isNotEmpty() && history.none { it.recipient.equals(recipient, ignoreCase = true) })
            reasons += "first payment to $recipient"
        val scam = SCAM.findAll(context).map { it.value.lowercase() }.toSortedSet()
        if (scam.isNotEmpty()) reasons += "scam warning words: " + scam.take(3).joinToString()
        return Risk(if (reasons.isEmpty()) "normal" else "high", reasons, amount, recipient)
    }

    fun record(r: Risk, site: String) { history += Payment(site, r.amount, r.recipient); while (history.size > 200) history.removeAt(0) }
}
