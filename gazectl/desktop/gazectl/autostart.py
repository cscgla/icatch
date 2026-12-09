"""Start gazectl at login, so a caregiver sets it up once and the user never needs hands.

    python -m gazectl.autostart install
    python -m gazectl.autostart remove
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # the desktop/ folder (so `-m gazectl` resolves)


def _pythonw() -> str:
    # pythonw.exe = no console window flashing up at every login.
    exe = Path(sys.executable)
    w = exe.with_name("pythonw.exe")
    return str(w if w.exists() else exe)


def install() -> Path:
    if sys.platform == "win32":
        startup = Path(os.environ["APPDATA"]) / "Microsoft/Windows/Start Menu/Programs/Startup"
        f = startup / "gazectl.vbs"
        if getattr(sys, "frozen", False):   # installed gazectl.exe: run it directly
            f.write_text(f'CreateObject("WScript.Shell").Run """{sys.executable}""", 0, False
')
            return f
        # A .vbs launcher instead of a .bat: a .bat always opens a console window.
        f.write_text(f'CreateObject("WScript.Shell").CurrentDirectory = "{ROOT}"\r\n'
                     f'CreateObject("WScript.Shell").Run """{_pythonw()}"" -m gazectl", 0, False\r\n')
        return f
    if sys.platform == "darwin":
        f = Path.home() / "Library/LaunchAgents/sg.hackrift.gazectl.plist"
        f.write_text(f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>sg.hackrift.gazectl</string>
<key>ProgramArguments</key><array><string>{sys.executable}</string><string>-m</string><string>gazectl</string></array>
<key>WorkingDirectory</key><string>{ROOT}</string>
<key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
</dict></plist>""")
        return f
    f = Path.home() / ".config/autostart/gazectl.desktop"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(f"[Desktop Entry]\nType=Application\nName=gazectl\nPath={ROOT}\nExec={sys.executable} -m gazectl\n")
    return f


def is_installed() -> bool:
    return (Path(os.environ.get("APPDATA", "")) / "Microsoft/Windows/Start Menu/Programs/Startup/gazectl.vbs").exists()


def remove() -> None:
    for f in [Path(os.environ.get("APPDATA", "")) / "Microsoft/Windows/Start Menu/Programs/Startup/gazectl.vbs",
              Path.home() / "Library/LaunchAgents/sg.hackrift.gazectl.plist",
              Path.home() / ".config/autostart/gazectl.desktop"]:
        if f.exists():
            f.unlink()
            print("removed", f)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "remove":
        remove()
    else:
        print("installed", install())
