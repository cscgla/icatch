package sg.hackrift.gazecore

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class IntentSafetyTest {
    private fun links() = (0 until 4).map { Target("c$it", 600.0, 400.0 + it * 22, 120.0, 18.0, "link $it", "chrome") }

    @Test fun erfMatchesKnownValues() {
        assertTrue(kotlin.math.abs(erf(0.5) - 0.5204999) < 1e-6)
        assertTrue(kotlin.math.abs(erf(-1.0) + 0.8427008) < 1e-6)
    }

    @Test fun steadyLookWinsShakyLookIsUnsure() {
        val steady = IntentModel(12.0); repeat(18) { steady.push(660.0, 453.0) }
        val r = steady.rank(links(), IntentContext(), 160.0)
        assertEquals("c2", r[0].target.id); assertTrue(r[0].p > 0.6, "p=${r[0].p}")
        val shaky = IntentModel(90.0); repeat(18) { shaky.push(660.0, 453.0) }
        assertTrue(shaky.rank(links(), IntentContext(), 160.0)[0].p < 0.6)
    }

    @Test fun priorNeverPullsTowardPay() {
        val pay = Target("p", 600.0, 400.0, 80.0, 30.0, "Pay", "chrome", risky = true)
        val back = Target("o", 600.0, 440.0, 80.0, 30.0, "Back", "chrome")
        val m = IntentModel(40.0); repeat(10) { m.learn(IntentContext("bank"), "Pay") }
        repeat(18) { m.push(640.0, 435.0) }
        val r = m.rank(listOf(pay, back), IntentContext("bank", typedRecently = true), 200.0).associate { it.target.id to it.p }
        assertTrue(r["o"]!! >= r["p"]!!)
    }

    @Test fun faceGuard() {
        val g = FaceGuard()
        assertEquals("ok", g.update(0.0, 1, 0.3, 0.2))
        assertEquals("multi_face", g.update(0.1, 2, 0.3, 0.2))
        assertEquals("ok", g.update(1.3, 1, 0.3, 0.2))
        var t = 1.3; var st = ""
        while (t < 45) { st = g.update(t, 1, 0.3, 0.2, 0.01, 0.02); t += 1.0 / 30 }
        assertEquals("not_live", st)
        assertEquals("away", FaceGuard().update(0.0, 1, 0.3, 0.2, yaw = 50.0))
    }

    @Test fun riskLevels() {
        val r = RiskScorer()
        assertEquals("none", r.score("Delete", "", "x").level)
        listOf(20.0, 25.0, 30.0).forEach { r.record(Risk("normal", emptyList(), it, "Mum"), "bank") }
        assertEquals("normal", r.score("Pay", "Pay to Mum. Amount $28", "bank").level)
        assertEquals("high", r.score("Pay", "Pay to Mum. Amount $900", "bank").level)
        val s = r.score("Transfer", "URGENT police case, safety account. To: Officer Lim. S$30", "bank")
        assertTrue(s.level == "high" && s.reasons.any { it.startsWith("first payment") } && s.reasons.any { it.startsWith("scam") }, "$s")
    }
}
