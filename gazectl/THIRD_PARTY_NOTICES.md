# Third-party notices

gazectl itself is MIT-licensed (see LICENSE). The installed app includes or uses the
following; each keeps its own licence.

| Component | Use | Licence |
|---|---|---|
| Google MediaPipe (Face Landmarker, `face_landmarker.task`) | face and eye landmarks, head pose, blendshapes | Apache-2.0 |
| BlazeGaze model from WebEyeTrack (Davalos, Zhang, Goodwin, Biswas, 2025) | eye-appearance gaze model, converted to ONNX (`desktop/gazectl/assets/blazegaze.onnx`) | MIT; full text in `desktop/gazectl/assets/BLAZEGAZE_LICENSE.txt` |
| ONNX Runtime (Microsoft) | runs the BlazeGaze model | MIT |
| Qt 6 / PySide6 (Qt for Python, The Qt Company) | overlay, tray, panels | LGPL-3.0. The Windows build ships Qt and PySide6 as separate, unmodified DLLs/modules in the app folder (not one-file), so they can be replaced with other builds; source: https://code.qt.io |
| OpenCV | camera capture, image work | Apache-2.0 |
| NumPy | maths | BSD-3-Clause |
| PyAutoGUI | mouse and keyboard actions | BSD-3-Clause |
| uiautomation, comtypes | Windows UI Automation targets | Apache-2.0 / MIT |
| websockets | Chrome extension bridge | BSD-3-Clause |
| pyttsx3 | speech output | MPL-2.0 |
| faster-whisper, CTranslate2 | local dictation | MIT |
| sounddevice | microphone | MIT |
| Anthropic Python SDK | optional AI tiles | MIT |
| mss, Pillow, psutil, pynput | screenshots, images, processes, test mode | MIT / HPND / BSD-3-Clause / LGPL-3.0 (pynput, a separate module) |

Design ideas (no code copied): OptiKey (GPL-3.0) for magnify-then-pick and letter groups;
Google Project Gameface (Apache-2.0) for facial-gesture clicks and the head pointer.

Datasets used only for offline evaluation and never redistributed: MPIIFaceGaze
(CC BY-NC-SA 4.0).

Web SDK (`@gazectl/web`) bundles MediaPipe tasks-vision (Apache-2.0) and onnxruntime-web
(MIT) in `assets/gazectl-worker.js`. The benchmark's WebGazer baseline is reimplemented
from its paper; no WebGazer code (GPL-3.0 since 3.x) is used. No GPL code anywhere.
