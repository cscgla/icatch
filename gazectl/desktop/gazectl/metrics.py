"""Impact logging: looks (selections) and seconds per task, with vs without AI tiles.

This is the hackathon's evidence. "Fewer looks per task" is only a claim until it's
in a CSV. A task is bracketed by the user/tester choosing "Start task" and "Task done"
in the menu, so the numbers are per real goal ("reply to Mum on WhatsApp") rather
than per arbitrary click. Logging is local-only and contains no screen content.

Summarise with:  python -m gazectl.metrics
"""
from __future__ import annotations

import csv
import time
from pathlib import Path

from .config import data_dir

FIELDS = ["ts", "event", "task", "mode", "detail"]


class Metrics:
    def __init__(self, enabled: bool = True) -> None:
        self.enabled = enabled
        self.path: Path = data_dir() / "metrics.csv"
        self.task: str = ""
        self.used_ai = False
        self.prediction = True   # target prediction on (AI) or off (baseline); set by the controller
        if enabled and not self.path.exists():
            with self.path.open("w", newline="") as f:
                csv.writer(f).writerow(FIELDS)

    def log(self, event: str, detail: str = "") -> None:
        if not self.enabled:
            return
        if event == "ai_tiles_opened":
            self.used_ai = True
        with self.path.open("a", newline="", encoding="utf-8") as f:
            csv.writer(f).writerow([f"{time.time():.3f}", event, self.task,
                                    "ai" if self.used_ai else "manual", detail[:120]])

    def start_task(self, name: str) -> None:
        self.task, self.used_ai = name, False
        self.log("task_start", name)
        self.log("prediction", "on" if self.prediction else "off")

    def end_task(self) -> None:
        self.log("task_end")
        self.task = ""


# What counts as one "look": every completed dwell or blink-confirm (logged as
# "select" once, in Controller._select), plus deliberate gestures. Keyboard keys and
# AI tiles are selections too, so they are already in "select"; counting their own
# events as well (as an earlier version did) double-counted them.
LOOK_GESTURES = {"back", "scroll_up", "scroll_down"}


def summarise(path: Path | None = None) -> list[dict]:
    path = path or data_dir() / "metrics.csv"
    rows = list(csv.DictReader(path.open(encoding="utf-8")))
    out, cur = [], None
    for r in rows:
        ev = r["event"]
        if ev == "task_start":
            cur = {"task": r["detail"], "t0": float(r["ts"]), "looks": 0, "ai": False, "prediction": True,
                   "letters": 0, "saved": 0, "wrong": 0}
        elif cur is None:
            continue
        elif ev == "select" and r["detail"] != "Task done":   # ending the task isn't part of it
            cur["looks"] += 1
        elif ev == "gesture" and r["detail"] in LOOK_GESTURES:
            cur["looks"] += 1
            if r["detail"] == "back":
                cur["wrong"] += 1   # a Back mid-task is mostly undoing a wrong click
        elif ev == "ai_tiles_opened":
            cur["ai"] = True
        elif ev == "prediction":
            cur["prediction"] = r["detail"] == "on"
        elif ev == "kb_letter":
            cur["letters"] += 1
        elif ev == "kb_saved":
            cur["saved"] += int(r["detail"] or 0)
        elif ev == "task_end":
            cur["seconds"] = round(float(r["ts"]) - cur.pop("t0"), 1)
            out.append(cur)
            cur = None
    return out


def compare(res: list[dict], key: str = "ai") -> list[dict]:
    """Per task name: mean looks/seconds with the feature off vs on, and the saving.
    key="ai" compares AI tiles; key="prediction" compares target prediction on/off.
    Only tasks run both ways are compared - a one-sided number proves nothing."""
    out = []
    for name in sorted({r["task"] for r in res}):
        m = [r for r in res if r["task"] == name and not r[key]]
        a = [r for r in res if r["task"] == name and r[key]]
        if not m or not a:
            continue
        mean = lambda rs, f: sum(r[f] for r in rs) / len(rs)
        ml, al = mean(m, "looks"), mean(a, "looks")
        out.append({"task": name, "manual_looks": ml, "ai_looks": al, "manual_s": mean(m, "seconds"),
                    "ai_s": mean(a, "seconds"), "manual_wrong": mean(m, "wrong"), "ai_wrong": mean(a, "wrong"),
                    "looks_saved_pct": round(100 * (ml - al) / ml) if ml else 0,
                    "n_manual": len(m), "n_ai": len(a)})
    return out


def keystroke_saving(res: list[dict]) -> float | None:
    """Share of characters the user didn't have to dwell on (predictions, AI replies,
    dictation). The standard 'keystroke savings' measure from AAC research."""
    typed, saved = sum(r["letters"] for r in res), sum(r["saved"] for r in res)
    return round(100 * saved / (typed + saved)) if typed + saved else None


if __name__ == "__main__":
    res = summarise()
    for r in res:
        print(f"{r['task'][:30]:30s}  tiles={'on ' if r['ai'] else 'off'}  prediction={'on ' if r['prediction'] else 'off'}"
              f"  looks={r['looks']:3d}  wrong={r['wrong']}  seconds={r['seconds']}")
    for key, name in (("prediction", "Target prediction"), ("ai", "AI tiles")):
        rows = compare(res, key)
        if rows:
            print(f"\n{name}: off -> on")
        for c in rows:
            print(f"  {c['task'][:30]:30s}  looks {c['manual_looks']:.1f} -> {c['ai_looks']:.1f} "
                  f"({c['looks_saved_pct']}% fewer)  wrong clicks {c['manual_wrong']:.1f} -> {c['ai_wrong']:.1f}  "
                  f"seconds {c['manual_s']:.0f} -> {c['ai_s']:.0f}  (runs: {c['n_manual']} off, {c['n_ai']} on)")
    ks = keystroke_saving(res)
    if ks is not None:
        print(f"\nKeystroke saving from prediction/AI/dictation: {ks}% of characters")
