# PyInstaller spec: one-folder, windowed build of gazectl.exe.
# Build with packaging/build.ps1 (it fetches the face model first). Why one-folder and
# not one-file: a one-file exe unpacks ~300 MB to %TEMP% on every start (slow, and
# antivirus tools often flag it); the installer copies the folder once instead.
from pathlib import Path
from PyInstaller.utils.hooks import collect_all

root = Path(SPECPATH).parent            # desktop/
datas, binaries, hidden = [], [], []
for pkg in ("mediapipe", "onnxruntime", "cv2"):   # cv2: its loader needs its config*.py files as data
    d, b, h = collect_all(pkg)
    datas += d; binaries += b; hidden += h
datas += [(str(root / "gazectl" / "assets"), "gazectl/assets")]       # eye model + its MIT licence
model = root / "data" / "models" / "face_landmarker.task"
if model.exists():                                                    # shipped, so no first-run download
    datas += [(str(model), "gazectl/assets")]
hidden += ["comtypes.stream", "pyautogui", "websockets", "pyttsx3.drivers", "pyttsx3.drivers.sapi5"]

a = Analysis([str(root / "packaging" / "run_gazectl.py")], pathex=[str(root)], binaries=binaries,
             datas=datas, hiddenimports=hidden, excludes=["tkinter", "pytest"])   # not matplotlib: mediapipe.tasks imports it
pyz = PYZ(a.pure)
exe = EXE(pyz, a.scripts, [], exclude_binaries=True, name="gazectl", console=False,
          icon=str(root / "packaging" / "gazectl.ico"))
coll = COLLECT(exe, a.binaries, a.datas, name="gazectl")
