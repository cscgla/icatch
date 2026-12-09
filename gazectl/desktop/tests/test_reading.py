from gazectl.reading import ReadingScroller


def test_scrolls_after_hold_in_bottom_third_and_pauses():
    r = ReadingScroller(900)
    assert r.update(0.0, 800) == 0          # off by default
    r.on = True
    assert r.update(0.0, 300) == 0          # reading high on the page: nothing
    assert r.update(0.1, 800) == 0          # a glance at the bottom: not yet
    assert r.update(1.0, 800) == 300        # held 0.9 s: one third of the screen
    assert r.update(1.5, 800) == 0          # cooldown
    r.toggle_pause()
    assert r.update(5.0, 800) == 0 and r.update(6.0, 800) == 0


def test_lowlight_tip_after_10s_dim_once():
    from gazectl.lowlight import LowLight
    ll = LowLight()
    assert not ll.update(0.0, 40) and not ll.update(9.0, 40)
    assert ll.update(10.5, 40)              # dim for 10 s: tell once
    assert not ll.update(20.0, 40)          # not again for 5 minutes
    assert not ll.update(30.0, 120)         # bright resets
