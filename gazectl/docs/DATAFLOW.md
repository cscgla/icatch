# Data flow: no frames leave the device

```mermaid
flowchart LR
  subgraph Device["Your device (nothing in this box is sent anywhere)"]
    CAM[Camera] -->|frames, 30/s| FL[Face landmarks<br/>MediaPipe, local]
    FL -->|478 points| EYE[Eye model<br/>BlazeGaze, local]
    FL --> FEAT[Gaze features<br/>~20 numbers]
    EYE -->|16 numbers| FEAT
    FEAT --> CAL[Calibration +<br/>learned clicks]
    CAL -->|x, y on screen| UI[Dwell ring, tiles,<br/>clicks, keyboard]
    STORE[(localStorage /<br/>app data)] <--> CAL
    DESK[gazectl desktop app] -.->|gaze x,y over<br/>127.0.0.1 only| UI
  end
  UI -. "opt-in only: rounded accuracy numbers<br/>(no frames, no landmarks, no gaze points)" .-> MET[(Site's metrics<br/>endpoint)]
  SITE[Website / CDN-free<br/>self-hosted assets] -->|model files, once| FL
```

- Frames are dropped after each one is processed: there is no recording, no upload and
  no frame buffer.
- The desktop app talks to the browser over `127.0.0.1` (this computer only). Other
  computers can't connect.
- The only arrow out of the device is the dashed, opt-in metrics report. It is off by
  default and needs both the site's endpoint and the user's tick.
