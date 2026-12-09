/**
 * Eye control for /emulator, on top of @gazectl/web (in-browser webcam gaze, or the
 * gazectl desktop app's gaze stream when it is running: source "auto").
 *
 * Lifetime (scoped to /emulator):
 *   - useEmulatorEyeControl() is mounted by the emulator page. On entering, it turns eye
 *     control back on if the user left it on last time; on leaving it turns it off but
 *     keeps that choice (keepPreference), so nothing runs on the rest of the site.
 *   - The iCatch app in the phone is the on/off switch (turnOnEyeControl / turnOffEyeControl)
 *     and sets the hold time (live); Quick controls pauses and resumes.
 *   - gazectl's Pause, Menu and ▲ ▼ tiles sit beside the phone (option `controls`), and its
 *     menu leaves out what the iCatch app already does (option `menu`).
 *
 * See docs/gaze/ICATCH_SETTINGS.md for which iCatch settings are wired up.
 */

import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { GazeCtl, type GazeState, type MenuId, type StateEvent } from "@gazectl/web";

/** localStorage keys shared with @gazectl/web. */
const DWELL_KEY = "gazectl.dwell";
const SOURCE_KEY = "gazectl.source.choice";
const CALIBRATION_KEY = "gazectl.calibration";

/** iCatch's hold times: the only ones eye control uses (the gaze menu's Slower/Faster are hidden). */
export const HOLD_OPTIONS = [
  { id: "short", label: "Short", seconds: 1.0 },
  { id: "normal", label: "Normal", seconds: 1.5 },
  { id: "long", label: "Long", seconds: 2.2 },
] as const;
export type HoldTime = (typeof HOLD_OPTIONS)[number]["id"];

/** iCatch's default hold time ("Normal"). */
export const DEFAULT_HOLD_SECONDS = 1.5;

/** The iCatch option closest to the saved hold time (older saves may hold other values). */
export function getHoldTime(): HoldTime {
  let saved = DEFAULT_HOLD_SECONDS;
  try {
    const v = Number(localStorage.getItem(DWELL_KEY));
    if (Number.isFinite(v) && v > 0) saved = v;
  } catch {
    /* storage blocked */
  }
  return HOLD_OPTIONS.reduce((best, o) => (Math.abs(o.seconds - saved) < Math.abs(best.seconds - saved) ? o : best)).id;
}

/** Hold time in seconds: always one of HOLD_OPTIONS. */
export function getHoldSeconds(): number {
  const id = getHoldTime();
  return HOLD_OPTIONS.find((o) => o.id === id)!.seconds;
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
    // On /emulator, pass its options again so the tiles always land in the dock beside the phone.
    await GazeCtl.enable({ ...emulatorOpts, source: source(), dwell: getHoldSeconds() });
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

/** Nothing reacts to the eyes until resumed (the camera keeps running). */
export function pauseEyeControl() {
  GazeCtl.pause();
}

export function resumeEyeControl() {
  GazeCtl.resume();
}

/** The gaze menu's tiles on /emulator. Left out: Slower/Faster (iCatch's Hold time sets
 *  it), Recalibrate and Turn eye control off (both in the iCatch app), and Show/Hide scroll
 *  arrows (the emulator has no ▲ ▼ tiles). */
const EMULATOR_MENU: MenuId[] = ["back", "reading", "forward", "top", "end", "controls", "pause", "close"];

/** gazectl options while /emulator is open; null elsewhere. */
let emulatorOpts: Record<string, unknown> | null = null;

/**
 * Mount once on /emulator: restores the user's choice on entering, turns off on leaving.
 * controlsRef: the element beside the phone that holds gazectl's Pause and Menu tiles.
 */
export function useEmulatorEyeControl(controlsRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    // picker / confirmRisky off: a finished look clicks the phone's own button directly,
    // instead of gazectl's full-screen "Which one?" or "Pay?" tiles over the emulator.
    // scrollStrip off: no ▲ ▼ tiles, only Pause and Menu beside the phone.
    emulatorOpts = { controls: controlsRef.current, menu: EMULATOR_MENU, picker: false, confirmRisky: false, scrollStrip: false };
    GazeCtl.configure(emulatorOpts);
    if (GazeCtl.preferred && !GazeCtl.isEnabled()) void turnOnEyeControl();
    return () => {
      if (GazeCtl.isEnabled()) GazeCtl.disable({ keepPreference: true });
      emulatorOpts = null;
      GazeCtl.configure({ controls: null, menu: null, picker: true, confirmRisky: true, scrollStrip: true });
    };
  }, [controlsRef]);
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
