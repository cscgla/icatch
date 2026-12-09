/**
 * Eye control for /emulator, on top of @gazectl/web (in-browser webcam gaze, or the
 * gazectl desktop app's gaze stream when it is running: source "auto").
 *
 * Lifetime (scoped to /emulator):
 *   - useEmulatorEyeControl() is mounted by the emulator page. On entering, it turns eye
 *     control back on if the user left it on last time; on leaving it turns it off but
 *     keeps that choice (keepPreference), so nothing runs on the rest of the site.
 *   - The iCatch app in the phone is the on/off switch (turnOnEyeControl / turnOffEyeControl).
 *
 * See docs/gaze/ICATCH_SETTINGS.md for which iCatch settings are wired up.
 */

import { useEffect, useSyncExternalStore } from "react";
import { GazeCtl, type GazeState, type StateEvent } from "@gazectl/web";

/** localStorage keys shared with @gazectl/web (its menu's Slower/Faster also writes DWELL_KEY). */
const DWELL_KEY = "gazectl.dwell";
const SOURCE_KEY = "gazectl.source.choice";
const CALIBRATION_KEY = "gazectl.calibration";

/** iCatch's default hold time ("Normal"). */
export const DEFAULT_HOLD_SECONDS = 1.5;

/** Hold time in seconds, as saved (iCatch's Hold time, or the gaze menu's Slower/Faster). */
export function getHoldSeconds(): number {
  try {
    const v = Number(localStorage.getItem(DWELL_KEY));
    if (Number.isFinite(v) && v > 0) return v;
  } catch {
    /* storage blocked */
  }
  return DEFAULT_HOLD_SECONDS;
}

/** Saves the hold time and applies it at once if eye control is running. */
export function setHoldSeconds(seconds: number) {
  try {
    localStorage.setItem(DWELL_KEY, String(seconds));
  } catch {
    /* storage blocked */
  }
  GazeCtl.configure({ dwell: seconds });
  // The running dwell timer (same thing the <gazectl-toggle> Dwell option does).
  const live = (GazeCtl as unknown as { dwell?: { dwellS: number } | null }).dwell;
  if (live) live.dwellS = seconds;
}

function source(): "auto" | "camera" | "desktop" {
  try {
    const s = localStorage.getItem(SOURCE_KEY);
    if (s === "camera" || s === "desktop") return s;
  } catch {
    /* storage blocked */
  }
  return "auto";
}

/** Turns eye control on (asks for the camera, calibrates the first time). Errors arrive as state "error". */
export async function turnOnEyeControl() {
  try {
    await GazeCtl.enable({ source: source(), dwell: getHoldSeconds() });
  } catch {
    /* reported through the "error" state event */
  }
}

/** Turns eye control off and remembers that choice. */
export function turnOffEyeControl() {
  GazeCtl.disable();
}

/** Runs gazectl's calibration (dots across the screen; in desktop mode, asks the desktop app). */
export function recalibrateEyeControl() {
  void GazeCtl.calibrate();
}

/** Mount once on /emulator: restores the user's choice on entering, turns off on leaving. */
export function useEmulatorEyeControl() {
  useEffect(() => {
    if (GazeCtl.preferred && !GazeCtl.isEnabled()) void turnOnEyeControl();
    return () => {
      if (GazeCtl.isEnabled()) GazeCtl.disable({ keepPreference: true });
    };
  }, []);
}

function savedCalibrationPx(): number | null {
  const live = (GazeCtl as unknown as { calibration?: { cvPx?: number } | null }).calibration;
  if (typeof live?.cvPx === "number") return live.cvPx;
  try {
    const saved = JSON.parse(localStorage.getItem(CALIBRATION_KEY) || "null") as { cvPx?: number } | null;
    return typeof saved?.cvPx === "number" ? saved.cvPx : null;
  } catch {
    return null;
  }
}

export interface EyeControlState {
  state: GazeState;
  /** on, paused or calibrating: the camera/stream is running. */
  enabled: boolean;
  source: "camera" | "desktop" | null;
  error?: string;
  /** This browser's calibration accuracy in px (camera mode), null if never calibrated. */
  calibrationPx: number | null;
}

function snapshot(ev: Partial<StateEvent> = {}): EyeControlState {
  const state = ev.state ?? GazeCtl.state;
  return {
    state,
    enabled: state !== "off" && state !== "error",
    source: ev.source ?? (GazeCtl as unknown as { source?: "camera" | "desktop" | null }).source ?? null,
    error: ev.error,
    calibrationPx: ev.accuracyPx ?? savedCalibrationPx(),
  };
}

const OFF: EyeControlState = { state: "off", enabled: false, source: null, calibrationPx: null };

// The latest state, kept current even while no component is listening (eye control
// starts on page mount, before the iCatch app is opened).
let current: EyeControlState | null = null;
if (typeof window !== "undefined") GazeCtl.on("state", (ev) => (current = snapshot(ev)));

function subscribe(onChange: () => void) {
  return GazeCtl.on("state", () => onChange());
}

/** Live eye-control state for UI (re-renders on every gazectl state change). */
export function useEyeControlState(): EyeControlState {
  return useSyncExternalStore(
    subscribe,
    () => (current ??= snapshot()),
    () => OFF,
  );
}
