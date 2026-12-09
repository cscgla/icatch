# Commands to run and test (Windows PowerShell)

## Desktop app (D:\Projects\Hackrift\gazectl\desktop)
```powershell
cd D:\Projects\Hackrift\gazectl\desktop
py -3.12 -m venv .venv                      # first time only (.venv already exists here)
.venv\Scripts\python.exe -m pip install -r requirements.txt pytest playwright
$env:QT_QPA_PLATFORM="offscreen"; .venv\Scripts\python.exe -m pytest -q; Remove-Item Env:QT_QPA_PLATFORM   # 120 tests
.venv\Scripts\python.exe -m gazectl         # run the app (camera); --mouse = test with the mouse
.\dist\gazectl\gazectl.exe --selftest        # built app check: "gazectl selftest OK"
.\dist\gazectl\gazectl.exe                   # run the built app
powershell -ExecutionPolicy Bypass -File packaging\build.ps1   # rebuild exe + portable zip
```

## Web SDK (D:\Projects\Hackrift\gazectl\web)
```powershell
cd D:\Projects\Hackrift\gazectl\web
npm install
npx playwright install chromium             # first time only
npm run demo                                # demo at the URL Vite prints (http://localhost:5173)
npm test                                    # 22 unit tests
npm run e2e                                 # builds the demo, then 25 browser + axe tests
```

## Android (D:\Projects\Hackrift\gazectl\android)
```powershell
cd D:\Projects\Hackrift\gazectl\android
$sdk="C:\Users\Depeshwaran\AppData\Local\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Local\Android\Sdk"
.\gradlew.bat :gazecore:test :app:assembleDebug
Start-Process "$sdk\emulator\emulator.exe" -ArgumentList "-avd","gazectl_pixel8"
& "$sdk\platform-tools\adb.exe" wait-for-device
& "$sdk\platform-tools\adb.exe" install -r app\build\outputs\apk\debug\app-universal-debug.apk
& "$sdk\platform-tools\adb.exe" shell monkey -p sg.hackrift.gazectl 1   # opens the app
```
If Gradle fails with a temp-folder/socket error, run first:
`$env:JAVA_TOOL_OPTIONS="-Djdk.net.unixdomain.tmpdir=C:\gtmp -Djava.io.tmpdir=C:\gtmp"; mkdir C:\gtmp -Force`

## Team app (D:\Projects\Hackrift\repo)
```powershell
cd D:\Projects\Hackrift\repo
npm install
npm run dev                                 # http://localhost:3000 (copies gazectl assets first)
npm run build                               # production build + type check
npx tsc --noEmit                            # type check only
npm run lint                                # 15 errors are in copied MediaPipe files only
```
The team app has no test script; its gazectl part is tested by the web SDK tests above.

## Optional: simulators and benchmark (web folder)
`node tools\sim.mjs talk 6` (also: fatigue, fitts, keyboard, reading, risky, shake, site, zoom).
The accuracy benchmark needs the MPIIFaceGaze exports (not in the repo):
`node tools\benchmark.mjs D:\Projects\Hackrift\datasets\mpiifacegaze\cache\web`
