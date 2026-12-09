/**
 * gazectl adapter: THE ONLY MODULE THAT KNOWS GAZECTL.
 *
 * Everything gazectl-specific (port, message names, field names, coordinate
 * space, state strings) lives in this file. The rest of the app talks to the
 * generic GazeProvider interface from lib/gaze/types.ts.
 *
 * ── Status of the wire format ──────────────────────────────────────────────
 * gazectl v0.5.0 (the snapshot in /gazectl) does NOT stream gaze. Its only
 * WebSocket (127.0.0.1:8765, "ChromeBridge") talks to its Chrome extension:
 * browser→app "targets", app→browser "click" / "set_text" / "scroll".
 * Against v0.5.0 this adapter connects, receives no gaze/status within the
 * handshake window, and reports "unsupported" → the page stays on the mouse.
 *
 * The messages below are the PROVISIONAL v1 format proposed in
 * docs/gaze/GAZECTL_ANALYSIS.md §8.1 (to be confirmed by the gazectl engineer):
 *
 *   client → gazectl
 *     {"type":"hello","client":"icatch","v":1}
 *     {"type":"ping"}
 *     {"type":"calibrate"}            {"type":"calibrate_cancel"}
 *     {"type":"pause","paused":true}
 *     {"type":"selected","x":964,"y":511}          (screen DIP)
 *
 *   gazectl → client
 *     {"type":"status","v":1,"version":"0.6.0","camera":"ok|missing|denied|error",
 *      "calibrated":true,"cv_px":142,"screen":{"w":1920,"h":1080,"dpr":1.25},
 *      "features":["gaze","calibrate","pause","selected"]}
 *     {"type":"gaze","v":1,"t":1733740000123,"x":964.2,"y":511.8,
 *      "space":"screen-dip","fixating":true,"tracking":"ok","mode":"awake"}
 *     {"type":"calibration","state":"started|point|done|failed|cancelled",
 *      "i":3,"n":12,"cv_px":142,"reason":"..."}
 *
 * Unknown message types and fields are ignored (forward-compatible). The
 * extension-bridge commands ("click", "set_text", "scroll", "back") are
 * NEVER acted on here.
 *
 * When a new gazectl version arrives: diff it against the Version Fingerprint
 * (GAZECTL_ANALYSIS.md §12) and update DEFAULT_URL / the parse* functions below.
 */

import { Emitter } from "../emitter";
import {
  GazeConnectError,
  type CalibrationEvent,
  type CameraState,
  type GazeCapabilities,
  type GazeFailure,
  type GazeFailureReason,
  type GazeProvider,
  type GazeSample,
  type GazeStatus,
  type TrackingState,
} from "../types";

/** gazectl >= 0.6.0: the local gaze stream (desktop/gazectl/gazestream.py), which speaks
 *  the v1 format above. Off by default in gazectl: "gaze_stream": true in its settings.json;
 *  http://localhost:* pages are allowed, other origins go in "gaze_stream_origins". */
const DEFAULT_URL = "ws://127.0.0.1:8766/gaze";
const PROTOCOL_VERSION = 1;
const PING_MS = 20_000;
const CALIBRATION_ACK_MS = 5_000;

export interface GazectlOptions {
  url?: string;
  handshakeMs?: number;
}

/* ------------------------------------------------------------------ */
/* Wire-format parsing (the part to update for a new gazectl version)  */
/* ------------------------------------------------------------------ */

type Json = Record<string, unknown>;

const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const numOrNull = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

function parseTracking(tracking: unknown, mode: unknown): TrackingState {
  const m = str(mode)?.toLowerCase();
  if (m === "sleep" || m === "asleep") return "asleep";
  if (m === "paused") return "paused";
  const t = str(tracking)?.toLowerCase().replace(/_/g, "-");
  switch (t) {
    case undefined:
      return "ok";
    case "ok":
    case "no-face":
    case "eyes-closed":
    case "multi-face":
    case "not-live":
    case "away":
    case "paused":
    case "asleep":
      return t;
    case "sleep":
      return "asleep";
    default:
      return "unknown";
  }
}

function parseCamera(v: unknown): CameraState {
  switch (str(v)?.toLowerCase()) {
    case "ok":
      return "ok";
    case "missing":
    case "none":
    case "not-found":
    case "not_found":
      return "missing";
    case "denied":
    case "blocked":
      return "denied";
    case "error":
    case "busy":
    case "failed":
      return "error";
    default:
      return "unknown";
  }
}

function capabilitiesFrom(features: unknown): GazeCapabilities {
  const f = Array.isArray(features) ? features.filter((x): x is string => typeof x === "string") : [];
  return {
    calibration: f.includes("calibrate") ? "external" : "none",
    pause: f.includes("pause"),
    fixationFlag: true,
    selectionFeedback: f.includes("selected"),
    usesWebcam: true,
  };
}

const INITIAL_CAPABILITIES: GazeCapabilities = {
  calibration: "none",
  pause: false,
  fixationFlag: true,
  selectionFeedback: false,
  usesWebcam: true,
};

function cameraFailure(camera: CameraState): GazeFailureReason | null {
  if (camera === "missing") return "no-camera";
  if (camera === "denied") return "camera-denied";
  if (camera === "error") return "camera-error";
  return null;
}

/* ------------------------------------------------------------------ */
/* Provider                                                             */
/* ------------------------------------------------------------------ */

export function createGazectlProvider(opts: GazectlOptions = {}): GazeProvider {
  const url = opts.url ?? DEFAULT_URL;
  const handshakeMs = opts.handshakeMs ?? 4000;

  const samples = new Emitter<GazeSample>();
  const statuses = new Emitter<GazeStatus>();
  const calibrations = new Emitter<CalibrationEvent>();
  const failures = new Emitter<GazeFailure>();

  let ws: WebSocket | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let closedByUs = false;
  let connected = false;
  let capabilities = INITIAL_CAPABILITIES;
  let screen: GazeStatus["screen"];
  let status: GazeStatus = {
    connection: "idle",
    calibrated: null,
    accuracyPx: null,
    camera: "unknown",
    capabilities,
  };

  // Pending calibration-start promise (resolved by the "started" event).
  let calibrationAck: { resolve: () => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> } | null =
    null;

  const send = (msg: Json) => {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  };

  const settleCalibrationAck = (err?: Error) => {
    if (!calibrationAck) return;
    clearTimeout(calibrationAck.timer);
    if (err) calibrationAck.reject(err);
    else calibrationAck.resolve();
    calibrationAck = null;
  };

  const teardown = () => {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = null;
    settleCalibrationAck(new Error("disconnected"));
    if (ws) {
      ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
      try {
        ws.close();
      } catch {
        /* already closed */
      }
    }
    ws = null;
    connected = false;
  };

  /** Returns true if the message proves gazectl speaks the gaze protocol. */
  const handleMessage = (raw: unknown): { proved: boolean; failure?: GazeFailureReason } => {
    let msg: unknown;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return { proved: false };
    }
    if (!isObj(msg)) return { proved: false };

    switch (msg.type) {
      case "status": {
        capabilities = capabilitiesFrom(msg.features);
        const scr = isObj(msg.screen) ? msg.screen : null;
        if (scr) {
          const w = numOrNull(scr.w);
          const h = numOrNull(scr.h);
          if (w && h) screen = { width: w, height: h, dpr: numOrNull(scr.dpr) ?? 1 };
        }
        const camera = parseCamera(msg.camera);
        status = {
          connection: "connected",
          calibrated: typeof msg.calibrated === "boolean" ? msg.calibrated : null,
          accuracyPx: numOrNull(msg.cv_px),
          camera,
          capabilities,
          screen,
          providerVersion: str(msg.version) ? `gazectl ${str(msg.version)}` : "gazectl",
          error: str(msg.error),
        };
        statuses.emit(status);
        return { proved: true, failure: cameraFailure(camera) ?? undefined };
      }

      case "gaze": {
        let x = numOrNull(msg.x);
        let y = numOrNull(msg.y);
        if (x !== null && y !== null && str(msg.space) === "normalized") {
          const w = screen?.width ?? window.screen.width;
          const h = screen?.height ?? window.screen.height;
          x *= w;
          y *= h;
        }
        const tracking = x === null || y === null ? noGazeTracking(msg) : parseTracking(msg.tracking, msg.mode);
        samples.emit({
          t: performance.now(),
          screenX: tracking === "ok" ? x : null,
          screenY: tracking === "ok" ? y : null,
          fixating: typeof msg.fixating === "boolean" ? msg.fixating : null,
          tracking,
        });
        return { proved: true };
      }

      case "calibration": {
        const ev = parseCalibration(msg);
        if (!ev) return { proved: false };
        if (ev.state === "started") settleCalibrationAck();
        if (ev.state === "failed" || ev.state === "cancelled") settleCalibrationAck(new Error(str(msg.reason) ?? ev.state));
        if (ev.state === "done") {
          status = { ...status, calibrated: true, accuracyPx: ev.accuracyPx ?? status.accuracyPx };
          statuses.emit(status);
        }
        calibrations.emit(ev);
        return { proved: true };
      }

      // v0.5.0 extension-bridge commands: meant for the Chrome extension, never for us.
      case "click":
      case "set_text":
      case "scroll":
      case "back":
      default:
        return { proved: false };
    }
  };

  const provider: GazeProvider = {
    id: "gazectl",
    label: "gazectl",
    get capabilities() {
      return capabilities;
    },

    connect(signal?: AbortSignal) {
      teardown();
      closedByUs = false;
      status = { ...status, connection: "connecting" };

      return new Promise<GazeStatus>((resolve, reject) => {
        let settled = false;
        let opened = false;
        // Declared first so fail()/succeed() can always clear it (the callback runs later).
        const handshakeTimer = setTimeout(() => {
          if (!opened) fail("unreachable", `no connection to ${url}`);
          else fail("unsupported", "gazectl is running but sent no gaze or status data");
        }, handshakeMs);

        const fail = (reason: GazeFailureReason, detail?: string) => {
          if (settled) return;
          settled = true;
          clearTimeout(handshakeTimer);
          signal?.removeEventListener("abort", onAbort);
          closedByUs = true;
          teardown();
          status = { ...status, connection: "error" };
          reject(new GazeConnectError(reason, detail));
        };

        const succeed = () => {
          if (settled) return;
          settled = true;
          clearTimeout(handshakeTimer);
          signal?.removeEventListener("abort", onAbort);
          connected = true;
          status = { ...status, connection: "connected" };
          pingTimer = setInterval(() => send({ type: "ping" }), PING_MS);
          resolve(status);
        };

        const onAbort = () => fail("error", "aborted");
        if (signal?.aborted) {
          fail("error", "aborted");
          return;
        }
        signal?.addEventListener("abort", onAbort);

        try {
          ws = new WebSocket(url);
        } catch (err) {
          // e.g. invalid URL, or ws:// blocked from an https page.
          fail("error", err instanceof Error ? err.message : String(err));
          return;
        }

        ws.onopen = () => {
          opened = true;
          send({ type: "hello", client: "icatch", v: PROTOCOL_VERSION });
        };

        ws.onmessage = (ev) => {
          const { proved, failure } = handleMessage(ev.data);
          if (failure) {
            if (!settled) fail(failure, status.error);
            else {
              closedByUs = true;
              teardown();
              failures.emit({ reason: failure, detail: status.error });
            }
            return;
          }
          if (proved && !settled) succeed();
        };

        ws.onerror = () => {
          // The close event that follows carries the details; nothing to do here.
        };

        ws.onclose = (ev) => {
          if (!settled) {
            fail(opened ? "disconnected" : "unreachable", `socket closed (${ev.code})`);
            return;
          }
          if (closedByUs) return;
          teardown();
          status = { ...status, connection: "disconnected" };
          failures.emit({ reason: "disconnected", detail: `socket closed (${ev.code})` });
        };
      });
    },

    disconnect() {
      closedByUs = true;
      teardown();
      status = { ...status, connection: "idle" };
      samples.clear();
      statuses.clear();
      calibrations.clear();
      failures.clear();
    },

    onSample: (cb) => samples.on(cb),
    onStatus: (cb) => statuses.on(cb),
    onCalibration: (cb) => calibrations.on(cb),
    onFailure: (cb) => failures.on(cb),

    startCalibration() {
      if (!connected) return Promise.reject(new Error("not connected"));
      if (capabilities.calibration !== "external") {
        return Promise.reject(new Error("this gazectl version can't be calibrated from the web"));
      }
      settleCalibrationAck(new Error("superseded"));
      return new Promise<void>((resolve, reject) => {
        calibrationAck = {
          resolve,
          reject,
          timer: setTimeout(() => settleCalibrationAck(new Error("gazectl did not start calibration")), CALIBRATION_ACK_MS),
        };
        send({ type: "calibrate" });
      });
    },

    cancelCalibration() {
      send({ type: "calibrate_cancel" });
    },

    setPaused(paused: boolean) {
      if (capabilities.pause) send({ type: "pause", paused });
    },

    reportSelection(screenX: number, screenY: number) {
      if (capabilities.selectionFeedback) send({ type: "selected", x: screenX, y: screenY });
    },
  };

  return provider;
}

function noGazeTracking(msg: Json): TrackingState {
  const t = parseTracking(msg.tracking, msg.mode);
  return t === "ok" ? "no-face" : t;
}

function parseCalibration(msg: Json): CalibrationEvent | null {
  switch (str(msg.state)) {
    case "started":
      return { state: "started" };
    case "point":
      return { state: "point", index: numOrNull(msg.i) ?? 0, total: numOrNull(msg.n) ?? 0 };
    case "done":
      return { state: "done", accuracyPx: numOrNull(msg.cv_px) };
    case "failed":
      return { state: "failed", reason: str(msg.reason) ?? "calibration failed" };
    case "cancelled":
      return { state: "cancelled" };
    default:
      return null;
  }
}
