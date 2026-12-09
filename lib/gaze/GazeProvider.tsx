"use client";

/**
 * GazeProvider: React context for eye gaze on /emulator.
 *
 * Modes (no partial states):
 *   undecided  → opt-in not answered yet (mouse works as today)
 *   connecting → camera pre-check + connect + handshake in progress (mouse works as today)
 *   gaze       → connected and proven to deliver gaze
 *   mouse      → user chose the mouse, or anything failed. Everything is torn down.
 *
 * Gaze samples are NOT React state (30 Hz would re-render the tree): consumers
 * subscribe with subscribeSample() / read getLatestSample().
 *
 * Mount this only inside the /emulator route.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createGazeProvider, providerInfo } from "./adapters";
import { precheckCamera } from "./camera";
import { gazeConfig } from "./config";
import { Emitter } from "./emitter";
import {
  GazeConnectError,
  type CalibrationEvent,
  type GazeFailure,
  type GazeFailureReason,
  type GazeProvider as GazeProviderApi,
  type GazeSample,
  type GazeStatus,
  type Unsubscribe,
} from "./types";

export type GazeMode = "undecided" | "connecting" | "gaze" | "mouse";

export interface GazeNotice {
  reason: GazeFailureReason;
  message: string;
  detail?: string;
}

export interface CalibrationState {
  /**
   * idle | manual (can't calibrate from the web: show instructions) | starting |
   * running | done | failed | cancelled
   */
  phase: "idle" | "manual" | "starting" | "running" | "done" | "failed" | "cancelled";
  index: number;
  total: number;
  accuracyPx: number | null;
  reason?: string;
  /** performance.now() when calibration finished (for the hold-off). */
  finishedAt: number | null;
}

const IDLE_CALIBRATION: CalibrationState = { phase: "idle", index: 0, total: 0, accuracyPx: null, finishedAt: null };

export interface GazeContextValue {
  mode: GazeMode;
  status: GazeStatus | null;
  notice: GazeNotice | null;
  calibration: CalibrationState;
  /** Name of the configured gaze service, for UI text. */
  providerLabel: string;
  /** Whether the configured service uses this computer's webcam (UI text). */
  providerUsesWebcam: boolean;

  /** Opt in: pre-check the camera, connect, and switch to gaze (or fall back to the mouse). */
  enableGaze(): Promise<void>;
  /** "Keep Using Mouse": no connection, no notice. */
  chooseMouse(): void;
  /** Turn gaze off for this visit (Settings toggle). No notice. */
  disableGaze(): void;
  dismissNotice(): void;

  startCalibration(): void;
  cancelCalibration(): void;
  closeCalibration(): void;

  subscribeSample(cb: (s: GazeSample) => void): Unsubscribe;
  getLatestSample(): GazeSample | null;
  reportSelection(screenX: number, screenY: number): void;
}

const GazeContext = createContext<GazeContextValue | null>(null);

/** Returns null outside a GazeProvider (components then behave exactly as before). */
export function useGaze(): GazeContextValue | null {
  return useContext(GazeContext);
}

const PROVIDER_LABEL = providerInfo.label;

function noticeFor(f: GazeFailure): GazeNotice {
  const svc = PROVIDER_LABEL;
  const messages: Record<GazeFailureReason, string> = {
    unreachable: `Eye gaze is off: couldn't reach the eye-tracking app (${svc}). Make sure it is running. You're using the mouse.`,
    unsupported: `Eye gaze is off: ${svc} is running but isn't sending gaze data (this version has no gaze stream). You're using the mouse.`,
    disconnected: `Eye gaze is off: the connection to ${svc} was lost. You're back on the mouse.`,
    "no-camera": "Eye gaze is off: no webcam was detected. You're using the mouse.",
    "camera-denied": "Eye gaze is off: camera access is blocked. You're using the mouse.",
    "camera-error": "Eye gaze is off: the webcam couldn't be used (another app may be using it). You're using the mouse.",
    error: "Eye gaze is off: something went wrong while connecting. You're using the mouse.",
  };
  return { reason: f.reason, message: messages[f.reason], detail: f.detail };
}

export function GazeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<GazeMode>("undecided");
  const [status, setStatus] = useState<GazeStatus | null>(null);
  const [notice, setNotice] = useState<GazeNotice | null>(null);
  const [calibration, setCalibration] = useState<CalibrationState>(IDLE_CALIBRATION);

  const providerRef = useRef<GazeProviderApi | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const unsubsRef = useRef<Unsubscribe[]>([]);
  const latestRef = useRef<GazeSample | null>(null);
  const samplesRef = useRef(new Emitter<GazeSample>());
  /** Bumped on every enable/disable; stale async results are ignored. */
  const genRef = useRef(0);

  const log = useCallback((...args: unknown[]) => {
    if (gazeConfig.debug || new URLSearchParams(window.location.search).has("gazeDebug")) {
      console.info("[gaze]", ...args);
    }
  }, []);

  /** Close the connection and remove every listener and timer. */
  const teardown = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    for (const u of unsubsRef.current) u();
    unsubsRef.current = [];
    providerRef.current?.disconnect();
    providerRef.current = null;
    latestRef.current = null;
  }, []);

  const fallback = useCallback(
    (f: GazeFailure) => {
      genRef.current++;
      teardown();
      log("fallback to mouse:", f.reason, f.detail ?? "");
      setMode("mouse");
      setStatus(null);
      setCalibration(IDLE_CALIBRATION);
      setNotice(noticeFor(f));
    },
    [teardown, log],
  );

  const onCalibrationEvent = useCallback((e: CalibrationEvent) => {
    setCalibration((c) => {
      switch (e.state) {
        case "started":
          return { ...c, phase: "running", index: 0, reason: undefined };
        case "point":
          return { ...c, phase: "running", index: e.index, total: e.total };
        case "done":
          return { ...c, phase: "done", accuracyPx: e.accuracyPx, finishedAt: performance.now() };
        case "failed":
          return { ...c, phase: "failed", reason: e.reason, finishedAt: performance.now() };
        case "cancelled":
          return { ...c, phase: "cancelled", finishedAt: performance.now() };
      }
    });
  }, []);

  const enableGaze = useCallback(async () => {
    const gen = ++genRef.current;
    teardown();
    setNotice(null);
    setStatus(null);
    setCalibration(IDLE_CALIBRATION);
    setMode("connecting");

    const provider = createGazeProvider();
    try {
      if (gazeConfig.cameraPrecheck && provider.capabilities.usesWebcam) {
        const cam = await precheckCamera();
        log("camera pre-check:", cam);
        if (gen !== genRef.current) return;
        if (cam === "no-camera") throw new GazeConnectError("no-camera", "the browser lists no video input device");
        if (cam === "denied") throw new GazeConnectError("camera-denied", "camera permission is blocked for this site");
      }

      const abort = new AbortController();
      abortRef.current = abort;
      providerRef.current = provider;
      unsubsRef.current = [
        provider.onSample((s) => {
          latestRef.current = s;
          samplesRef.current.emit(s);
        }),
        provider.onStatus((s) => {
          if (gen === genRef.current) setStatus(s);
        }),
        provider.onCalibration((e) => {
          if (gen === genRef.current) onCalibrationEvent(e);
        }),
        provider.onFailure((f) => {
          if (gen === genRef.current) fallback(f);
        }),
      ];

      const st = await provider.connect(abort.signal);
      if (gen !== genRef.current) return;
      log("connected:", st);
      setStatus(st);
      setMode("gaze");
    } catch (err) {
      if (gen !== genRef.current) {
        provider.disconnect();
        return;
      }
      fallback(
        err instanceof GazeConnectError
          ? { reason: err.reason, detail: err.message }
          : { reason: "error", detail: err instanceof Error ? err.message : String(err) },
      );
    }
  }, [teardown, fallback, log, onCalibrationEvent]);

  const goMouse = useCallback(() => {
    genRef.current++;
    teardown();
    setMode("mouse");
    setStatus(null);
    setNotice(null);
    setCalibration(IDLE_CALIBRATION);
  }, [teardown]);

  const startCalibration = useCallback(() => {
    const p = providerRef.current;
    if (!p || p.capabilities.calibration !== "external") {
      setCalibration({ ...IDLE_CALIBRATION, phase: "manual" });
      return;
    }
    setCalibration({ ...IDLE_CALIBRATION, phase: "starting" });
    p.startCalibration().catch((err: unknown) => {
      setCalibration((c) =>
        c.phase === "starting"
          ? {
              ...c,
              phase: "failed",
              reason: err instanceof Error ? err.message : String(err),
              finishedAt: performance.now(),
            }
          : c,
      );
    });
  }, []);

  const cancelCalibration = useCallback(() => {
    providerRef.current?.cancelCalibration();
    setCalibration((c) => ({ ...c, phase: "cancelled", finishedAt: performance.now() }));
  }, []);

  const closeCalibration = useCallback(() => {
    setCalibration((c) => (c.phase === "starting" || c.phase === "running" ? c : { ...IDLE_CALIBRATION, finishedAt: c.finishedAt }));
  }, []);

  // Stable identities: pointer/dwell subscribers must not resubscribe on every status change.
  const subscribeSample = useCallback((cb: (s: GazeSample) => void) => samplesRef.current.on(cb), []);
  const getLatestSample = useCallback(() => latestRef.current, []);
  const reportSelection = useCallback((x: number, y: number) => providerRef.current?.reportSelection?.(x, y), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  // Leaving /emulator (unmount) closes everything.
  useEffect(
    () => () => {
      genRef.current++;
      teardown();
    },
    [teardown],
  );

  const value = useMemo<GazeContextValue>(
    () => ({
      mode,
      status,
      notice,
      calibration,
      providerLabel: PROVIDER_LABEL,
      providerUsesWebcam: providerInfo.usesWebcam,
      enableGaze,
      chooseMouse: goMouse,
      disableGaze: goMouse,
      dismissNotice,
      startCalibration,
      cancelCalibration,
      closeCalibration,
      subscribeSample,
      getLatestSample,
      reportSelection,
    }),
    [
      mode,
      status,
      notice,
      calibration,
      enableGaze,
      goMouse,
      dismissNotice,
      startCalibration,
      cancelCalibration,
      closeCalibration,
      subscribeSample,
      getLatestSample,
      reportSelection,
    ],
  );

  return <GazeContext.Provider value={value}>{children}</GazeContext.Provider>;
}
