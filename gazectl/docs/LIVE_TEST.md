# Live test guide (good light on your face, webcam at eye level, about 60 cm away)

## 1. Desktop app (first)
- **Start:** `cd D:\Projects\Hackrift\gazectl\desktop; .\dist\gazectl\gazectl.exe`. The source version is `.venv\Scripts\python.exe -m gazectl`.
- **Calibration** starts by itself the first time:
  - A yellow dot visits 12 places, then you look at the centre dot. It takes about 40 s.
  - Keep your head still. If it says "too rough", add light.
  - Redo it later from the menu or the tray: **Recalibrate**.
- **Try:**
  1. Look at the blue dot at the top right to open the menu, then look at a tile until its ring fills.
  2. Look at a link on a crowded web page: it magnifies; pick the one you want.
  3. In the menu, open **Keyboard** and type a word; try **Speak phrases**.
  4. Use **Scroll…** or **Reading mode** on a long page.
  5. Open **More… → Game keys**: the arrows repeat while you look at them.
- **Stop:**
  - Close your eyes for 3 s to pause; do it again to resume.
  - Quit: tray icon → **Quit**.
  - To start with the mouse instead of your eyes: `gazectl.exe --mouse`.

## 2. Web demo
- **Start:** `cd D:\Projects\Hackrift\gazectl\web; npm run demo`, then open the URL it prints (http://localhost:5173).
- **Calibration:** turn on the switch in **Accessibility settings** and allow the camera. Then follow the moving star with your eyes for about 20 s.
- **Try:**
  1. Big buttons (Book an appointment…).
  2. The nav links (Appointments / Messages / Help).
  3. Type into the Message box.
  4. Use ▲ ▼ to scroll.
  5. In ☰ Menu → **Talk**: Needs → "I am thirsty" is spoken. Also try **Yes / No**.
- **Stop:** look at **Pause eye control** (top right), turn the switch off, or press **Esc three times**.

## 3. Team app
- **Start:** `cd D:\Projects\Hackrift\repo; npm run dev`, then open http://localhost:3000/settings.
- **Eye control:** select **Turn on** and allow the camera. Then follow the star. **Recalibrate** is on the same page.
- **Try:**
  1. The hold-to-select buttons on /settings.
  2. The menu and the Talk boards.
  3. The other pages: /forms, /paynow (payments need Confirm).
- **Stop:** Esc ×3, or **Turn off** on /settings.

## 4. Android phone over USB
On the phone, turn on Developer options and USB debugging, then plug it in.
- **Install:** `& "C:\Users\Depeshwaran\AppData\Local\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Local\Android\Sdk\platform-tools\adb.exe" install -r D:\Projects\Hackrift\gazectl\android\app\build\outputs\apk\debug\app-arm64-v8a-debug.apk`
- **Set up:** open gazectl and press buttons 1, 2 and 3 (permissions, Accessibility, gaze keyboard). Calibration starts when the service turns on; **Recalibrate now** redoes it.
- **Try:**
  1. Open apps and press buttons by looking.
  2. Type with the gaze keyboard.
  3. Use the menu → **Speak phrases**.
- **Stop:** Settings → Accessibility → gazectl → off.
