/**
 * Single place for every gaze setting. Override any of them with NEXT_PUBLIC_*
 * env vars (e.g. in .env.local; see .env.example). Values are inlined at build
 * time, so restart `next dev` after changing them.
 *
 * Note: each variable must be read as a literal `process.env.NEXT_PUBLIC_X`
 * expression, otherwise Next.js does not inline it into the browser bundle.
 *
 * Nothing here is gazectl-specific: the service URL default lives in the adapter.
 */

function num(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function bool(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined || raw.trim() === "") return fallback;
  return !["0", "false", "off", "no"].includes(raw.trim().toLowerCase());
}

export type GazeProviderId = "gazectl" | "sim";

function providerId(raw: string | undefined): GazeProviderId {
  return raw?.trim().toLowerCase() === "sim" ? "sim" : "gazectl";
}

export type SmoothingMode = "none" | "oneEuro";

export const gazeConfig = {
  /** Which adapter to use: "gazectl" (default) or "sim" (simulated gaze for testing). */
  provider: providerId(process.env.NEXT_PUBLIC_GAZE_PROVIDER),
  /** Gaze service URL. Empty = the adapter's own default. */
  serviceUrl: process.env.NEXT_PUBLIC_GAZE_SERVICE_URL?.trim() || undefined,

  /** How long the service has to prove it sends gaze/status after connecting. */
  handshakeMs: num(process.env.NEXT_PUBLIC_GAZE_HANDSHAKE_MS, 4000),
  /** Run the browser-side "is there a webcam / is it blocked?" check before connecting. */
  cameraPrecheck: bool(process.env.NEXT_PUBLIC_GAZE_CAMERA_PRECHECK, true),

  /** Extra smoothing in the browser. Default none: gazectl already filters (median + One Euro + fixation). */
  smoothing: (process.env.NEXT_PUBLIC_GAZE_SMOOTHING?.trim() === "oneEuro" ? "oneEuro" : "none") as SmoothingMode,
  oneEuroMinCutoff: num(process.env.NEXT_PUBLIC_GAZE_ONE_EURO_MIN_CUTOFF, 1.0),
  oneEuroBeta: num(process.env.NEXT_PUBLIC_GAZE_ONE_EURO_BETA, 0.007),

  /** Hysteresis band (CSS px) at the phone edge so gaze doesn't flicker in/out. */
  edgeHysteresisPx: num(process.env.NEXT_PUBLIC_GAZE_EDGE_HYSTERESIS_PX, 12),
  /** No sample / non-ok tracking for this long = "tracking lost". */
  trackingLostMs: num(process.env.NEXT_PUBLIC_GAZE_TRACKING_LOST_MS, 500),
  /** Brief gaze loss (blink, jitter across an edge) tolerated before a dwell is cancelled. */
  lossToleranceMs: num(process.env.NEXT_PUBLIC_GAZE_LOSS_TOLERANCE_MS, 200),
  /** Snap a gaze miss to the nearest dwell target within this radius (CSS px). 0 = off. */
  snapRadiusPx: num(process.env.NEXT_PUBLIC_GAZE_SNAP_RADIUS_PX, 40),
  /** After a gaze activation, gaze must move this far before another dwell can start. */
  refixPx: num(process.env.NEXT_PUBLIC_GAZE_REFIX_PX, 60),

  /** Real mouse movement inside the phone beyond this (CSS px) suspends gaze. */
  mouseOverridePx: num(process.env.NEXT_PUBLIC_GAZE_MOUSE_OVERRIDE_PX, 6),

  /** Calibration result labels (px), same thresholds gazectl uses. */
  calibrationGoodPx: num(process.env.NEXT_PUBLIC_GAZE_CALIBRATION_GOOD_PX, 150),
  calibrationUsablePx: num(process.env.NEXT_PUBLIC_GAZE_CALIBRATION_USABLE_PX, 300),
  /** Gaze stays inactive this long after calibration finishes. */
  calibrationHoldOffMs: num(process.env.NEXT_PUBLIC_GAZE_CALIBRATION_HOLDOFF_MS, 1000),

  /** Show the developer debug panel (also enabled with ?gazeDebug=1). */
  debug: bool(process.env.NEXT_PUBLIC_GAZE_DEBUG, false),
} as const;

export type GazeConfig = typeof gazeConfig;
