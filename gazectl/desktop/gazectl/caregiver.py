"""Caregiver page (docs/IMPROVEMENTS.md #20): the settings a helper changes most, in a
normal window used with the mouse, plus a usage export.

Before this, changing the dwell time meant: tray -> Open settings folder -> open
settings.json in an editor -> find the key -> type valid JSON -> save -> restart; a
typo there could stop the app from starting. Here every field is a checkbox, list or
number box, so the file it writes is always valid.

The export is a per-day CSV from metrics.csv (local only, no screen content): looks,
letters, letters saved by predictions, Backs, emergencies, low-light warnings."""
from __future__ import annotations

import csv
import time
from collections import defaultdict
from pathlib import Path

from .config import Settings, data_dir

# (setting, label, kind, choices / (min, max, step))
FIELDS = [
    ("dwell_override_s", "Dwell time, seconds (0 = automatic)", "float", (0.0, 4.0, 0.1)),
    ("click_method", "Click by", "choice", ["dwell", "gesture", "both"]),
    ("kb_layout", "Keyboard", "choice", ["onestep", "groups", "grid"]),
    ("high_contrast", "High-contrast colours", "bool", None),
    ("large_text", "Large text", "bool", None),
    ("speak_selections", "Speak each selection", "bool", None),
    ("tts_enabled", "Speech on", "bool", None),
    ("auto_reaim", "Automatic re-aim after a posture change", "bool", None),
]


def usage_by_day(path: Path | None = None) -> list[dict]:
    path = path or data_dir() / "metrics.csv"
    days: dict[str, dict] = defaultdict(lambda: dict(looks=0, letters=0, saved=0, backs=0,
                                                     emergencies=0, lowlight=0))
    if not path.exists():
        return []
    for r in csv.DictReader(path.open(encoding="utf-8")):
        try:
            day = time.strftime("%Y-%m-%d", time.localtime(float(r["ts"])))
        except (TypeError, ValueError):
            continue
        d, ev = days[day], r.get("event", "")
        if ev == "select":
            d["looks"] += 1
        elif ev == "kb_letter":
            d["letters"] += 1
        elif ev == "kb_saved":
            d["saved"] += int(r.get("detail") or 0)
        elif ev == "gesture" and r.get("detail") == "back":
            d["backs"] += 1
        elif ev == "emergency":
            d["emergencies"] += 1
        elif ev == "lowlight":
            d["lowlight"] += 1
    return [{"day": k, **v} for k, v in sorted(days.items())]


def export_usage(out: Path, path: Path | None = None) -> int:
    rows = usage_by_day(path)
    cols = ["day", "looks", "letters", "saved", "backs", "emergencies", "lowlight"]
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, cols)
        w.writeheader()
        w.writerows(rows)
    return len(rows)


def make_dialog(settings: Settings, on_saved=None):
    from PyQt6.QtWidgets import (QCheckBox, QComboBox, QDialog, QDialogButtonBox, QDoubleSpinBox,
                                 QFileDialog, QFormLayout, QLabel, QPushButton)
    dlg = QDialog()
    dlg.setWindowTitle("gazectl - caregiver settings")
    form = QFormLayout(dlg)
    widgets = {}
    for key, label, kind, extra in FIELDS:
        v = getattr(settings, key)
        if kind == "bool":
            w = QCheckBox(); w.setChecked(bool(v))
        elif kind == "choice":
            w = QComboBox(); w.addItems(extra); w.setCurrentText(str(v))
        else:
            w = QDoubleSpinBox(); w.setRange(extra[0], extra[1]); w.setSingleStep(extra[2]); w.setValue(float(v))
        widgets[key] = (kind, w)
        form.addRow(label, w)
    form.addRow(QLabel("Changes apply the next time gazectl starts."))
    exp = QPushButton("Export usage by day (CSV)…")

    def do_export():
        fn, _ = QFileDialog.getSaveFileName(dlg, "Export usage", str(Path.home() / "gazectl-usage.csv"), "CSV (*.csv)")
        if fn:
            n = export_usage(Path(fn))
            exp.setText(f"Exported {n} days")
    exp.clicked.connect(do_export)
    form.addRow(exp)
    bb = QDialogButtonBox(QDialogButtonBox.StandardButton.Save | QDialogButtonBox.StandardButton.Cancel)

    def save():
        apply(settings, {k: (w.isChecked() if kind == "bool" else w.currentText() if kind == "choice" else w.value())
                         for k, (kind, w) in widgets.items()})
        if on_saved:
            on_saved()
        dlg.accept()
    bb.accepted.connect(save)
    bb.rejected.connect(dlg.reject)
    form.addRow(bb)
    dlg._widgets = widgets   # for tests
    return dlg


def apply(settings: Settings, values: dict) -> None:
    for k, v in values.items():
        setattr(settings, k, type(getattr(settings, k))(v))
    settings.save()
