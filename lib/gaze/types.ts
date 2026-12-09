/**
 * Provider-agnostic gaze contract.
 *
 * Nothing in this file knows about gazectl (or any other tracker). Adapters in
 * lib/gaze/adapters/* translate a specific service into these types; the rest
 * of the app only ever imports from here.
 */

export type Unsubscribe = () => void;

export type ConnectionState = "idle" | "connecting" | "connected" | "disconnected" | "error";

/** Per-sample tracking quality. Anything other than "ok" means "no usable gaze right now". */
export type TrackingState =
  | "ok"
  | "no-face"
  | "eyes-closed"
  | "multi-face"
  | "not-live"
  | "away"
  | "paused"
  | "asleep"
  | "unknown";

/** Webcam state as reported by the provider (the browser itself never opens the camera). */
export type CameraState = "ok" | "missing" | "denied" | "error" | "unknown";

/**
 * One gaze estimate in SCREEN coordinates (logical px / DIPs of the primary
 * screen, origin top-left). Convert with screenToClient() before hit-testing.
 */
export interface GazeSample {
  /** ms, performance.now() timebase (adapters convert). */
  t: number;
  /** null = no usable gaze this frame. */
  screenX: number | null;
  screenY: number | null;
  /** null = provider doesn't report fixation. */
  fixating: boolean | null;
  tracking: TrackingState;
}

export interface GazeCapabilities {
  /** none: can't calibrate from the web; external: provider draws its own calibration UI. */
  calibration: "none" | "external";
  pause: boolean;
  fixationFlag: boolean;
  /** Provider can learn from confirmed selections (reportSelection). */
  selectionFeedback: boolean;
  /** Provider uses this computer's webcam, so the browser-side camera pre-check applies. */
  usesWebcam: boolean;
}

export interface GazeStatus {
  connection: ConnectionState;
  calibrated: boolean | null;
  /** Calibration error in screen px (lower is better); null = unknown. */
  accuracyPx: number | null;
  camera: CameraState;
  capabilities: GazeCapabilities;
  screen?: { width: number; height: number; dpr: number };
  /** e.g. "gazectl 0.6.0" */
  providerVersion?: string;
  error?: string;
}

export type CalibrationEvent =
  | { state: "started" }
  | { state: "point"; index: number; total: number }
  | { state: "done"; accuracyPx: number | null }
  | { state: "failed"; reason: string }
  | { state: "cancelled" };

/**
 * Why gaze could not start, or stopped. Every one of these ends in plain mouse
 * mode (no partial states).
 */
export type GazeFailureReason =
  | "unreachable" //   could not connect to the gaze service
  | "unsupported" //   connected, but the service sends no gaze data (e.g. an older version)
  | "disconnected" //  connection dropped mid-session
  | "no-camera" //     no webcam detected
  | "camera-denied" // camera access blocked (browser or OS)
  | "camera-error" //  webcam failed / in use by another app
  | "error"; //        anything else

export interface GazeFailure {
  reason: GazeFailureReason;
  detail?: string;
}

/** Thrown (rejected) by GazeProvider.connect(). */
export class GazeConnectError extends Error {
  constructor(
    public readonly reason: GazeFailureReason,
    detail?: string,
  ) {
    super(detail ?? reason);
    this.name = "GazeConnectError";
  }
}

export interface GazeProvider {
  /** "gazectl" | "sim" | ... */
  readonly id: string;
  /** Human-readable name for notices, e.g. "gazectl". */
  readonly label: string;
  /** Static capabilities known before connecting (status.capabilities may refine them). */
  readonly capabilities: GazeCapabilities;

  /**
   * Connect and complete a handshake. Resolves with the first status once the
   * service has proven it can deliver gaze; rejects with GazeConnectError.
   * Aborting the signal rejects and tears everything down.
   */
  connect(signal?: AbortSignal): Promise<GazeStatus>;
  /** Idempotent. Closes sockets, clears timers, drops every listener. */
  disconnect(): void;

  onSample(cb: (s: GazeSample) => void): Unsubscribe;
  onStatus(cb: (s: GazeStatus) => void): Unsubscribe;
  onCalibration(cb: (e: CalibrationEvent) => void): Unsubscribe;
  /** Fatal problems after connect() resolved (drop, camera failure). */
  onFailure(cb: (f: GazeFailure) => void): Unsubscribe;

  /** Rejects if calibration is not supported from the web. */
  startCalibration(): Promise<void>;
  cancelCalibration(): void;
  setPaused(paused: boolean): void;
  /** Optional feedback so provider-side drift correction keeps learning. */
  reportSelection?(screenX: number, screenY: number): void;
}
