/**
 * Browser-side webcam pre-check. It NEVER opens the camera (no getUserMedia):
 * the gaze service owns the webcam, and on Windows a second opener usually
 * fails or steals it.
 *
 *  - "denied":    the user has blocked camera access for this site in the browser
 *  - "no-camera": the browser lists no video input device at all
 *  - "ok":        a camera exists and isn't blocked
 *  - "unknown":   the browser can't tell (old browser, insecure context): don't block on it
 */
export type CameraPrecheck = "ok" | "no-camera" | "denied" | "unknown";

export async function precheckCamera(): Promise<CameraPrecheck> {
  if (typeof navigator === "undefined") return "unknown";

  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: "camera" as PermissionName });
      if (status.state === "denied") return "denied";
    }
  } catch {
    // Firefox and others don't support querying "camera": fall through.
  }

  try {
    if (!navigator.mediaDevices?.enumerateDevices) return "unknown";
    const devices = await navigator.mediaDevices.enumerateDevices();
    // Without camera permission, browsers still list one placeholder entry per
    // device kind that exists (empty label/deviceId), so an empty list means no camera.
    return devices.some((d) => d.kind === "videoinput") ? "ok" : "no-camera";
  } catch {
    return "unknown";
  }
}
