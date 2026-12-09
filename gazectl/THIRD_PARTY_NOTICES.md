# Third-party notices

gazectl's installed app includes or uses the following. Each keeps its own licence.

| Component | Use | Licence |
|---|---|---|
| Google MediaPipe (Face Landmarker, `face_landmarker.task`) | face and eye landmarks, head pose, blendshapes | Apache-2.0 |
| BlazeGaze model from WebEyeTrack (Davalos, Zhang, Goodwin, Biswas, 2025) | eye-appearance gaze model, converted to ONNX (`desktop/gazectl/assets/blazegaze.onnx`) | MIT; full text in `desktop/gazectl/assets/BLAZEGAZE_LICENSE.txt` |
| ONNX Runtime (Microsoft) | runs the BlazeGaze model | MIT |
| Qt 6 / PyQt6 (Riverbank Computing) | overlay, tray, panels | GPL-3.0 (PyQt6) / LGPL-3.0 (Qt). Note: distributing a PyQt6 build requires GPL-compatible terms or a commercial PyQt licence; the project owner should decide this together with the project licence |
| OpenCV | camera capture, image work | Apache-2.0 |
| NumPy | maths | BSD-3-Clause |
| PyAutoGUI | mouse and keyboard actions | BSD-3-Clause |
| uiautomation, comtypes | Windows UI Automation targets | Apache-2.0 / MIT |
| websockets | Chrome extension bridge | BSD-3-Clause |
| pyttsx3 | speech output | MPL-2.0 |
| faster-whisper, CTranslate2 | local dictation | MIT |
| sounddevice | microphone | MIT |
| Anthropic Python SDK | optional AI tiles | MIT |
| mss, Pillow, psutil, pynput | screenshots, images, processes, test mode | MIT / HPND / BSD-3-Clause / LGPL-3.0 |

Design ideas (no code copied): OptiKey (GPL-3.0) for magnify-then-pick and letter groups;
Google Project Gameface (Apache-2.0) for facial-gesture clicks and the head pointer.

Datasets used only for offline evaluation and never redistributed: MPIIFaceGaze
(CC BY-NC-SA 4.0).
