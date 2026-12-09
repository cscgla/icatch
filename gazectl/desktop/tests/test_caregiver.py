import csv
import time


def test_dialog_saves_valid_settings_and_export(tmp_path, monkeypatch):
    monkeypatch.setenv("GAZECTL_HOME", str(tmp_path))
    from PyQt6.QtWidgets import QApplication
    QApplication.instance() or QApplication([])
    from gazectl.caregiver import export_usage, make_dialog
    from gazectl.config import Settings, data_dir
    s = Settings.load()
    dlg = make_dialog(s)
    w = dlg._widgets
    w["dwell_override_s"][1].setValue(1.4)
    w["high_contrast"][1].setChecked(True)
    w["click_method"][1].setCurrentText("both")
    from PyQt6.QtWidgets import QDialogButtonBox
    dlg.findChild(QDialogButtonBox).accepted.emit()
    s2 = Settings.load()
    assert (s2.dwell_override_s, s2.high_contrast, s2.click_method) == (1.4, True, "both")
    m = data_dir() / "metrics.csv"
    now = time.time()
    with m.open("w", newline="", encoding="utf-8") as f:
        wr = csv.writer(f); wr.writerow(["ts", "event", "task", "mode", "detail"])
        wr.writerow([now, "select", "", "manual", "Keyboard"]); wr.writerow([now, "kb_letter", "", "", ""])
        wr.writerow([now, "kb_saved", "", "", "4"]); wr.writerow([now, "emergency", "", "", ""])
    out = tmp_path / "u.csv"
    assert export_usage(out) == 1
    row = list(csv.DictReader(out.open()))[0]
    assert (row["looks"], row["letters"], row["saved"], row["emergencies"]) == ("1", "1", "4", "1")
