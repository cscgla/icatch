package sg.hackrift.gazecore

import kotlin.math.hypot
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

// Same synthetic timelines as desktop/tests/test_core.py, so both platforms obey the same rules.
class GazeCoreTest {
    private val W = 1080.0
    private val H = 2340.0
    private val fps = 30

    private fun look(t0: Double, secs: Double, x: Double, y: Double, closed: Boolean = false, face: Boolean = true) =
        (0 until (secs * fps).toInt()).map {
            Frame(t0 + it.toDouble() / fps, face, closed, if (closed || !face) null else x, if (closed || !face) null else y)
        }

    private fun run(g: Gestures, fs: List<Frame>) = fs.flatMap { g.update(it) }

    private fun awake() = Gestures(Timings(), W, H).also { assertEquals(listOf("wake"), run(it, look(0.0, 2.2, 500.0, 900.0))) }

    @Test fun longBlinkConfirmsShortBlinkIgnored() {
        val g = awake()
        assertEquals(emptyList(), run(g, look(3.0, 0.2, 0.0, 0.0, closed = true) + look(3.2, 0.5, 500.0, 900.0)))
        assertEquals(listOf("long_blink"), run(g, look(4.0, 0.8, 0.0, 0.0, closed = true) + look(4.8, 0.3, 500.0, 900.0)))
    }

    @Test fun pauseAndEmergencyWhilePaused() {
        val g = awake()
        assertEquals(listOf("pause"), run(g, look(3.0, 3.3, 0.0, 0.0, closed = true)))
        val ev = run(g, look(7.0, 2.2, W + 100, 900.0) + look(9.2, 6.0, 500.0, 900.0))
        assertTrue("emergency_fire" in ev)
    }

    @Test fun backOnce() {
        assertEquals(listOf("back"), run(awake(), look(3.0, 3.0, -80.0, 900.0)))
    }

    @Test fun dwellSelects() {
        val d = Dwell(1.0, 0.8)
        val t = Target("x", 0.0, 0.0, 10.0, 10.0)
        val evs = (0 until 40).mapNotNull { d.update(it.toDouble() / fps, if (it in 10..13) null else t, false) }
        assertEquals(listOf("select"), evs.map { it.first })
    }

    @Test fun calibrationRecoversMapping() {
        val rnd = Random(0)
        val feats = mutableListOf<DoubleArray>(); val tg = mutableListOf<Pt>()
        for (p in Calibration.ninePoints(W.toInt(), H.toInt())) repeat(30) {
            feats += doubleArrayOf((p.x / W - 0.5) * 0.3 + rnd.nextDouble(-0.004, 0.004),
                (p.y / H - 0.5) * 0.15 + rnd.nextDouble(-0.003, 0.003), 0.0, 0.0, 0.5, 0.5)
            tg += p
        }
        val cal = Calibration.fit(feats, tg, List(feats.size) { 0.3 })
        val c = cal.predict(doubleArrayOf(0.0, 0.0, 0.0, 0.0, 0.5, 0.5))
        assertTrue(cal.rmsePx < 80, "rmse ${cal.rmsePx}")
        assertTrue(kotlin.math.abs(c.x - W / 2) < 80 && kotlin.math.abs(c.y - H / 2) < 120, "center $c")
    }

    /** User who aims with eyes AND head on both axes (h/yaw for x, v/pitch for y). */
    private fun poseCal(seed: Int): Calibration {
        val rnd = Random(seed)
        val feats = mutableListOf<DoubleArray>(); val tg = mutableListOf<Pt>()
        for (p in Calibration.ninePoints(W.toInt(), H.toInt())) repeat(30) {
            val ax = p.x / W - 0.5; val ay = p.y / H - 0.5
            feats += doubleArrayOf(0.2 * ax + rnd.nextDouble(-0.004, 0.004), 0.1 * ay + rnd.nextDouble(-0.003, 0.003),
                0.3 * ax + rnd.nextDouble(-0.01, 0.01), 0.3 * ay + rnd.nextDouble(-0.01, 0.01), 0.5, 0.5)
            tg += p
        }
        return Calibration.fit(feats, tg, List(feats.size) { 0.3 })
    }

    // Round 2: x only from h/yaw, y only from v/pitch - a nod cannot slide the cursor sideways.
    @Test fun calibrationAxesAreIndependent() {
        val cal = poseCal(3)
        val base = doubleArrayOf(0.0, 0.0, 0.0, 0.0, 0.5, 0.5)
        val nod = base.copyOf().also { it[3] = 0.15 }
        val turn = base.copyOf().also { it[2] = 0.15 }
        assertEquals(cal.predict(base).x, cal.predict(nod).x, 1e-6)
        assertEquals(cal.predict(base).y, cal.predict(turn).y, 1e-6)
        assertTrue(cal.predict(nod).y > cal.predict(base).y + 50)
    }

    @Test fun holdOffsetRecentresAndIsClamped() {
        val cal = poseCal(4)
        val centre = doubleArrayOf(0.0, 0.0, 0.0, 0.0, 0.5, 0.5)
        val p = cal.predict(centre)
        val o = Calibration.holdOffset(cal, List(30) { centre }, Pt(p.x, p.y + 120))
        assertEquals(0.0, o.x, 1.0); assertEquals(120.0, o.y, 1.0)
        assertEquals(200.0, Calibration.holdOffset(cal, List(30) { centre }, Pt(p.x + 900, p.y)).x, 1e-9)
        assertEquals(Pt(0.0, 0.0), Calibration.holdOffset(cal, List(5) { centre }, Pt(p.x + 100, p.y)))
    }

    // Round 2 live test: off-centre but fully visible eyes must not hold calibration;
    // an eye cut off by the picture edge must.
    @Test fun clippedOnlyWhenAnEyeLeavesThePicture() {
        val xs = MutableList(478) { 0.5 }; val ys = MutableList(478) { 0.5 }
        assertTrue(!Landmarks.isClipped(xs, ys))
        for (i in xs.indices) xs[i] = 0.9                      // whole face far right...
        xs[10] = 1.05                                           // ...cheek/forehead outside the picture
        assertTrue(!Landmarks.isClipped(xs, ys))
        xs[263] = 0.995                                         // outer eye corner at the edge
        assertTrue(Landmarks.isClipped(xs, ys))
    }

    // ---- calm cursor / head pointer / safe edges (same rules as desktop tests/test_pointer.py)
    @Test fun fixationHoldsThroughSaccadeThenGlides() {
        val f = FixationFilter(60.0, 0.15, 0.15)
        repeat(20) { f.update(300.0, 300.0, it / 30.0) }
        val during = (0 until 3).map { f.update(900.0, 600.0, 1.0 + it / 30.0) }
        assertTrue(during.all { it == Pt(300.0, 300.0) } && !f.fixating, "holds still while the eyes travel")
        val after = (0 until 20).map { f.update(900.0, 600.0, 1.1 + it / 30.0) }
        assertTrue(after.any { it.x > 300 && it.x < 900 }, "glides, never teleports")
        assertEquals(Pt(900.0, 600.0), after.last()); assertTrue(f.fixating)
    }

    @Test fun fixationIgnoresSingleSpikes() {
        val f = FixationFilter(60.0)
        repeat(20) { f.update(500.0, 500.0, it / 30.0) }
        listOf(800.0, 500.0, 790.0, 500.0).forEachIndexed { i, x -> f.update(x, 500.0, 1.0 + i / 30.0) }
        assertTrue(f.fixating)
    }

    @Test fun dwellPausesWhileTravelling() {
        val d = Dwell(1.0, 0.5); val tg = Target("a", 0.0, 0.0, 100.0, 100.0)
        repeat(15) { d.update(it / 30.0, tg, false) }
        val p = d.progress
        for (i in 15 until 45) assertEquals(null, d.update(i / 30.0, tg, false, paused = true))
        assertEquals(p, d.progress, 1e-9)
        assertTrue((45 until 80).any { d.update(it / 30.0, tg, false) != null })
    }

    @Test fun headPointerDeadZoneCurveAndMirror() {
        val hp = HeadPointer(1080.0, 2340.0)
        hp.recentre(0.5, 0.5)
        val start = hp.pos
        repeat(60) { hp.update(0.5 + 0.01 * kotlin.math.sin(it.toDouble()), 0.5, it / 30.0) }
        assertEquals(start, hp.pos)
        val small = hp.velocity(-0.025, 0.0).x; val big = hp.velocity(-0.06, 0.0).x
        assertTrue(small > 0 && small < 0.2 * big, "slow near neutral, $small vs $big")
        assertEquals(500.0, big, 1e-9)
    }

    @Test fun edgeGesturesCanBeOff() {
        val g = Gestures(Timings(), W, H, edgeBack = false, edgeScroll = false, edgeEmergency = false)
        assertEquals(listOf("wake"), run(g, look(0.0, 2.2, 500.0, 900.0)))
        val ev = run(g, look(2.2, 4.0, -150.0, 900.0)) + run(g, look(6.2, 4.0, W + 150, 900.0)) +
            run(g, look(10.2, 4.0, 500.0, 5.0))
        assertTrue(ev.isEmpty(), "$ev")
        g.armEmergency(15.0)
        assertTrue(run(g, look(15.0, 5.5, 500.0, 900.0)).contains("emergency_fire"))
    }

    @Test fun aiRequestBuilds() {
        val p = AiClient.buildParams("AAAA", "n1 | button | \"Send\"", "App: WhatsApp")
        assertEquals("claude-opus-5-5", p.model().asString())
        assertTrue(p.outputConfig().isPresent)
    }

    @Test
    fun dwellDoesNotChainFireUnderAStillGaze() {
        val d = Dwell(1.0, 0.5)
        val a = Target("a", 0.0, 0.0, 100.0, 100.0); val b = Target("b", 0.0, 0.0, 100.0, 100.0)
        var t = 0.0; var ev: Pair<String, Target>? = null
        while (ev == null) { t += 0.05; ev = d.update(t, a, false, 50.0, 50.0) }
        assertEquals("select", ev.first)
        val t0 = t + 0.5; t = t0; ev = null
        while (ev == null && t < t0 + 3) { t += 0.05; ev = d.update(t, b, false, 52.0, 49.0) }
        assertTrue(ev != null && t - t0 > 1.9, "a still gaze must need ~2x dwell")
    }

    @Test
    fun dwellHoldOffBlocksSelection() {
        val d = Dwell(0.5, 0.2); d.holdOff(2.0)
        val a = Target("a", 0.0, 0.0, 10.0, 10.0)
        assertTrue((1 until 40).all { d.update(it * 0.05, a, false, 5.0, 5.0) == null })
        assertTrue((1 until 15).any { d.update(2.0 + it * 0.05, a, false, 5.0, 5.0) != null })
    }
}

class OnlineCorrectionTest {
    @Test
    fun learnsGainAndOffsetFromConfirmedPicks() {
        val k = OnlineCorrection(1000.0, 800.0)
        var t = 0.0
        // raw gaze moves only half as far as the eyes, and sits 50 px low
        for (tx in listOf(200.0, 800.0, 500.0, 300.0, 700.0)) for (ty in listOf(150.0, 650.0)) {
            val raw = Pt(500 + (tx - 500) * 0.5, 450 + (ty - 400) * 0.5)
            k.add(List(10) { raw }, Pt(tx, ty), Pt(80.0, 40.0), t); t += 4.0; k.tick(t)
        }
        val p = k.apply(Pt(500 + (900 - 500) * 0.5, 450 + (100 - 400) * 0.5))
        // same numbers as desktop recal.py on this input (raw alone would say 700, 300)
        assertEquals(776.73, p.x, absoluteTolerance = 0.01)
        assertEquals(191.81, p.y, absoluteTolerance = 0.01)
    }

    @Test
    fun undoDropsTheWrongPick() {
        val k = OnlineCorrection(1000.0, 800.0)
        k.add(List(10) { Pt(900.0, 400.0) }, Pt(500.0, 400.0), Pt(80.0, 40.0), 0.0)
        k.cancel(1.0); k.tick(10.0)
        assertTrue(k.pairs.isEmpty())
    }

    @Test
    fun headTurnGuard() {
        kotlin.test.assertFalse(headTurned(0.1, 0.0, 0.0, 0.0))
        assertTrue(headTurned(0.4, 0.0, 0.0, 0.0))
        kotlin.test.assertFalse(headTurned(0.4, 0.0, Double.NaN, Double.NaN))
    }
}

class BigTargetsTest {
    @Test
    fun faceClickNeedsHeldGesture() {
        val fc = FaceClick(); var t = 0.0
        repeat(60) { t += 1 / 30.0; kotlin.test.assertFalse(fc.update(t, 0.1, 0.15)) }
        kotlin.test.assertFalse((1..5).map { fc.update(t + it / 30.0, 0.7, 0.15) }.any { it })   // 0.17 s twitch
        repeat(10) { t += 1 / 30.0; fc.update(t, 0.1, 0.15) }
        assertEquals(1, (1..20).count { fc.update(t + it / 30.0, 0.7, 0.15) })                 // held: one click
    }

    @Test
    fun keyGroupsCoverTheAlphabet() {
        assertTrue(('a'..'z').all { c -> KEY_GROUPS.any { c in it } })
    }

    @Test
    fun pickerKeepsReadingOrderOfNearbyTargets() {
        val ts = listOf(Target("b", 300.0, 100.0, 80.0, 20.0), Target("a", 100.0, 100.0, 80.0, 20.0),
            Target("c", 100.0, 140.0, 80.0, 20.0), Target("far", 900.0, 900.0, 80.0, 20.0))
        val rows = pickerRows(ts, Pt(200.0, 120.0), 200.0)
        assertEquals(listOf(listOf("a", "b", "c")), rows.map { r -> r.map { it.id } })
    }

    @Test fun medianDropsSingleFrameSpikeAndResetsAfterGap() {
        val m = Median2D(5)
        for (i in 0 until 10) {
            val (x, _) = m.filter(500.0 + if (i == 6) 900.0 else 0.0, 300.0, i / 30.0)
            assertEquals(500.0, x, 1e-9)
        }
        assertEquals(100.0 to 100.0, m.filter(100.0, 100.0, 2.0))
    }

    @Test fun decodeGroupsFindsWordFromLetterGroups() {
        val g = { w: String -> w.map { c -> KEY_GROUPS.first { c in it } } }
        val words = listOf("i", "need", "head", "water", "later", "nurse")
        assertEquals(listOf("need", "head"), decodeGroups(g("need"), words))
        assertEquals("water", decodeGroups(g("wat"), words).first())   // completions when nothing is that short
        assertTrue(decodeGroups(g("zz"), words).isEmpty())
    }

    @Test fun blazeGazeHeadVectorFacesCameraForIdentityPose() {
        val m = FloatArray(16).also { it[0] = 1f; it[5] = 1f; it[10] = 1f; it[15] = 1f; it[14] = -50f }
        val v = BlazeGazeGeom.headVector(m)
        assertEquals(0.0, v[0], 1e-9); assertEquals(0.0, v[1], 1e-9); assertEquals(-1.0, v[2], 1e-9)
        assertEquals(50.0, BlazeGazeGeom.faceOrigin(m)[2], 1e-9)
    }

    @Test fun personalHeadLearnsAppearanceResidualAndForgetsUndonePicks() {
        val rnd = Random(1)
        val wgt = Array(16) { doubleArrayOf(rnd.nextDouble(-40.0, 40.0), rnd.nextDouble(-40.0, 40.0)) }
        fun sample(): Triple<DoubleArray, Pt, Pt> {
            val h = DoubleArray(16) { rnd.nextDouble(-1.7, 1.7) }
            val tgt = Pt(rnd.nextDouble(100.0, 900.0), rnd.nextDouble(100.0, 900.0))
            val ex = h.indices.sumOf { h[it] * wgt[it][0] }; val ey = h.indices.sumOf { h[it] * wgt[it][1] }
            return Triple(h, Pt(tgt.x - ex, tgt.y - ey), tgt)
        }
        val ph = PersonalHead()
        ph.setCalibration(List(96) { sample() })
        ph.refit(null)
        var before = 0.0; var after = 0.0
        repeat(50) {
            val (h, raw, tgt) = sample(); val d = ph.apply(h)
            before += hypot(raw.x - tgt.x, raw.y - tgt.y); after += hypot(raw.x + d.x - tgt.x, raw.y + d.y - tgt.y)
        }
        assertTrue(after < 0.65 * before, "after=$after before=$before")   // ridge 100 shrinks on purpose
        val (h, raw, tgt) = sample()
        ph.add(h, raw, tgt, 0.0); ph.add(h, raw, tgt, 1.0); ph.cancel(1.5)
        ph.tick(10.0)
        assertEquals(1, ph.nPicks)
    }
}
