"""Target prediction, per-user profile and safety rules (pure logic, no Qt)."""
import numpy as np

from gazectl.intent import Context, IntentModel, pick
from gazectl.profile import derive, measure
from gazectl.safety import FaceGuard, RiskScorer, parse_amount, parse_recipient
from gazectl.snapping import Target


def links(n=4, pitch=22, h=18):
    return [Target(f"c{i}", 600, 400 + i * pitch, 120, h, label=f"link {i}", source="chrome") for i in range(n)]


def feed(m, x, y, n=18, sd=0.0, seed=0):
    rng = np.random.default_rng(seed)
    for _ in range(n):
        m.push(x + rng.normal(0, sd), y + rng.normal(0, sd))


# ---------------------------------------------------------------- target prediction
def test_steady_look_wins_even_on_dense_links():
    m = IntentModel(sigma_px=12)
    feed(m, 660, 409 + 22 * 2)           # dead centre of link 2, a well-calibrated user
    r = m.rank(links(), Context(), 160)
    assert r[0].target.id == "c2" and r[0].p > 0.6


def test_shaky_user_gets_low_confidence_not_a_wrong_click():
    m = IntentModel(sigma_px=90)          # same look, but this user's gaze is shaky
    feed(m, 660, 409 + 22 * 2)
    r = m.rank(links(), Context(), 160)
    assert r[0].p < 0.6                    # -> the controller shows the "Which one?" picker


def test_flow_prior_prefers_send_after_typing():
    send = Target("s", 600, 400, 80, 30, label="Send", source="chrome")
    attach = Target("a", 600, 440, 80, 30, label="Attach", source="chrome")
    m = IntentModel(sigma_px=40)
    feed(m, 640, 435)                      # right between the two
    no_ctx = m.rank([send, attach], Context(), 200)
    typed = m.rank([send, attach], Context(typed_recently=True), 200)
    p_send = lambda r: next(x.p for x in r if x.target.id == "s")
    assert p_send(typed) > p_send(no_ctx) + 0.2


def test_prior_never_pulls_toward_a_payment_button():
    pay = Target("p", 600, 400, 80, 30, label="Pay", source="chrome", risky=True)
    other = Target("o", 600, 440, 80, 30, label="Back", source="chrome")
    m = IntentModel(sigma_px=40)
    for _ in range(10):
        m.learn(Context(site="bank"), "Pay")   # even a strong routine
    feed(m, 640, 435)
    r = {x.target.id: x.p for x in m.rank([pay, other], Context(site="bank", typed_recently=True), 200)}
    assert r["o"] >= r["p"]


def test_learned_routine_and_ai_off_baseline(tmp_path):
    a = Target("a", 0, 0, 100, 20, label="Mum", source="chrome")
    b = Target("b", 0, 24, 100, 20, label="Work group", source="chrome")
    m = IntentModel.load(tmp_path / "i.json", sigma_px=40)
    for _ in range(5):
        m.learn(Context(site="web.whatsapp.com", prev_label="Search"), "Mum")
    m2 = IntentModel.load(tmp_path / "i.json", sigma_px=40)       # persisted
    feed(m2, 50, 22)
    ctx = Context(site="web.whatsapp.com", prev_label="Search")
    assert m2.rank([a, b], ctx, 200)[0].target.id == "a"
    m2.use_prior = False                                           # AI off: pure geometry, a toss-up
    r = m2.rank([a, b], ctx, 200)
    assert abs(r[0].p - r[1].p) < 0.2


def test_pick_hysteresis():
    m = IntentModel(sigma_px=40)
    t = links(2, pitch=30)
    feed(m, 660, 409)
    first = pick(m.rank(t, Context(), 200), None).target
    feed(m, 660, 425, n=3)                 # brief nudge toward the neighbour
    assert pick(m.rank(t, Context(), 200), first).target.id == first.id


# ---------------------------------------------------------------- profile
def test_profile_adapts_to_shaky_user():
    steady = derive(jitter=20, tremor=8, drift=5, hold=4, rmse=40)
    shaky = derive(jitter=110, tremor=45, drift=30, hold=1.4, rmse=90)
    assert shaky.snap_radius_px > steady.snap_radius_px
    assert shaky.max_cols < steady.max_cols
    # Dwell follows what they can hold, but never below DWELL_MIN: the round 2 live test
    # showed faster dwells fire before the user can react (the fixation filter keeps
    # the cursor still now, so the floor is holdable).
    from gazectl.profile import DWELL_MIN, DWELL_MAX
    assert shaky.dwell_s == DWELL_MIN
    assert DWELL_MIN < steady.dwell_s <= DWELL_MAX and shaky.smooth_min_cutoff < steady.smooth_min_cutoff


def test_measure_is_robust_to_a_glance_away():
    rng = np.random.default_rng(1)
    ts = np.arange(39) / 30
    pts = []
    for _ in range(9):
        xy = rng.normal(0, 20, (39, 2))
        xy[-2:] += 400                       # eyes left the dot early
        pts.append(((0, 0), ts, xy))
    p = measure(pts, (np.arange(120) / 30, rng.normal(0, 20, (120, 2))), 40)
    assert 12 < p.jitter_px < 30 and p.drift_px_s < 40 and p.hold_s > 3.5


# ---------------------------------------------------------------- safety
def test_second_face_locks_and_unlocks_after_a_second():
    g = FaceGuard()
    assert g.update(0.0, 1, 0.3, 0.2) == "ok"
    assert g.update(0.1, 2, 0.3, 0.2) == "multi_face"
    assert g.update(0.5, 1, 0.3, 0.2) == "multi_face"     # still within the unlock delay
    assert g.update(1.2, 1, 0.3, 0.2) == "ok"


def test_photo_is_not_live_until_a_blink():
    g = FaceGuard()
    t = 0.0
    while t < 40:                                          # perfectly still, never blinks
        st = g.update(t, 1, 0.3, 0.2, h=0.01, v=0.02)
        t += 1 / 30
    assert st == "not_live"
    g.update(t, 1, 0.1, 0.2, h=0.01, v=0.02)               # eyes close...
    assert g.update(t + 0.2, 1, 0.3, 0.2, h=0.01, v=0.02) == "ok"   # ...and open: a blink


def test_live_but_rarely_blinking_user_is_not_locked():
    g, rng, t = FaceGuard(), np.random.default_rng(0), 0.0
    while t < 40:
        st = g.update(t, 1, 0.3, 0.2, h=rng.normal(0, 0.01), v=rng.normal(0, 0.01))
        t += 1 / 30
    assert st == "ok"


def test_head_turned_away_drops_gaze():
    assert FaceGuard().update(0, 1, 0.3, 0.2, yaw=50) == "away"


def test_parsing_amount_and_recipient():
    txt = "Review transfer. To: Tan Ah Kow. Amount S$1,250.00. Fee $0.50"
    assert parse_amount(txt) == 1250.0
    assert parse_recipient(txt) == "Tan Ah Kow"


def test_risk_levels(tmp_path):
    r = RiskScorer(tmp_path / "p.json")
    assert r.score("Delete chat", "", "x").level == "none"
    for amt in (20, 25, 30):
        r.record(r.score("Pay", f"Pay to Mum. Amount $ {amt}", "bank"), "bank")
    usual = r.score("Pay", "Pay to Mum. Amount $28", "bank")
    assert usual.level == "normal", usual.reasons
    big = r.score("Pay", "Pay to Mum. Amount $900", "bank")
    assert big.level == "high" and "more than usual" in big.reasons[0]
    newbie = r.score("Pay", "Pay to Officer Lim. Amount $20", "bank")
    assert newbie.level == "high" and any("first payment" in x for x in newbie.reasons)
    scam = r.score("Transfer", "URGENT: police case. Move funds to a safety account. Amount $30 to Mum", "bank")
    assert scam.level == "high" and any("scam" in x for x in scam.reasons)
    assert RiskScorer(tmp_path / "p.json").history, "history persists"
