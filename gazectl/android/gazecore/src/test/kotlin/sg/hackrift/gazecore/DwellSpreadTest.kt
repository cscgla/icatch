package sg.hackrift.gazecore

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class DwellSpreadTest {
    private val tile = Target("panel:0:0", 0.0, 0.0, 400.0, 400.0, "A")

    @Test fun strayRestartsRing() {
        val d = Dwell(1.0, 0.8).apply { spreadPx = 90.0 }
        var t = 0.0
        repeat(6) { assertNull(d.update(t, tile, false, 100.0, 100.0)); t += 0.1 }
        assertNull(d.update(t, tile, false, 300.0, 300.0))   // strays 280 px: ring restarts
        assert(d.progress < 0.05)
    }

    @Test fun repeatTileFiresFaster() {
        val up = Target("panel:0:0", 0.0, 0.0, 400.0, 400.0, "▲", repeat = true)
        val d = Dwell(1.0, 0.0)
        var t = 0.0; var fired = mutableListOf<Double>()
        while (t < 2.5) { d.update(t, up, false, 100.0, 100.0)?.let { fired += t }; t += 0.05 }
        assertEquals(true, fired.size >= 3)   // 1.0 s first, then every ~0.4 s
    }
}
