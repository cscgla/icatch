/**
 * Simulated gaze provider, for developing and testing the gaze UI without a
 * webcam or a gaze service. It knows nothing about gazectl.
 *
 * Enable with NEXT_PUBLIC_GAZE_PROVIDER=sim (or `npm run dev:gaze:sim`).
 *
 * The simulated gaze glides between the dwell targets inside the phone
 * ([data-phone-screen] [data-dwell-target], else buttons), fixates on each for
 * ~2.6 s, and now and then looks outside the phone.
 *
 * Connection scenarios (URL query, e.g. /emulator?gazeSim=no-camera):
 *   ok (default) | unreachable | unsupported | no-camera | camera-denied |
 *   camera-error | drop (connection drops 20 s after connecting)
 *
 * Keyboard while connected (Shift + key, ignored while typing in a field):
 *   Shift+L  toggle "tracking lost"        Shift+O  toggle "look outside the phone"
 *   Shift+P  freeze / unfreeze the gaze    Shift+N  jump to the next target now
 *   Shift+D  drop the connection           Shift+C  report a camera failure
 */

import { clientToScreen } from "../coords";
import { Emitter } from "../emitter";
import {
  GazeConnectError,
  type CalibrationEvent,
  type GazeCapabilities,
  type GazeFailure,
  type GazeProvider,
  type GazeSample,
  type GazeStatus,
} from "../types";

const TICK_MS = 33;
const FIXATE_MS = 2600;
const NOISE_PX = 5;
const OUTSIDE_CHANCE = 0.15;

const CAPABILITIES: GazeCapabilities = {
  calibration: "external",
  pause: true,
  fixationFlag: true,
  selectionFeedback: false,
  usesWebcam: false,
};

type Scenario = "ok" | "unreachable" | "unsupported" | "no-camera" | "camera-denied" | "camera-error" | "drop";

function readScenario(): Scenario {
  const s = new URLSearchParams(window.location.search).get("gazeSim");
  const all: Scenario[] = ["ok", "unreachable", "unsupported", "no-camera", "camera-denied", "camera-error", "drop"];
  return all.includes(s as Scenario) ? (s as Scenario) : "ok";
}

function gaussian(): number {
  // Box–Muller
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function createSimulatedProvider(opts: { handshakeMs?: number } = {}): GazeProvider {
  const handshakeMs = opts.handshakeMs ?? 4000;
  const samples = new Emitter<GazeSample>();
  const statuses = new Emitter<GazeStatus>();
  const calibrations = new Emitter<CalibrationEvent>();
  const failures = new Emitter<GazeFailure>();

  const timers = new Set<ReturnType<typeof setTimeout>>();
  let tick: ReturnType<typeof setInterval> | null = null;
  let keyHandler: ((e: KeyboardEvent) => void) | null = null;
  let calibrating = false;

  // Simulation state (client/viewport coordinates).
  let cur = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  let target = { ...cur };
  let lastTarget: Element | null = null;
  let nextPickAt = 0;
  let lost = false;
  let outside = false;
  let frozen = false;
  let paused = false;

  let status: GazeStatus = {
    connection: "idle",
    calibrated: true,
    accuracyPx: 120,
    camera: "ok",
    capabilities: CAPABILITIES,
    providerVersion: "simulated",
  };

  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  const pickTarget = () => {
    const phone = document.querySelector("[data-phone-screen]");
    const pr = phone?.getBoundingClientRect();
    if (!pr || pr.width === 0) {
      target = {
        x: window.innerWidth * (0.3 + Math.random() * 0.4),
        y: window.innerHeight * (0.3 + Math.random() * 0.4),
      };
      return;
    }
    if (outside || Math.random() < OUTSIDE_CHANCE) {
      const left = Math.random() < 0.5;
      target = {
        x: left ? pr.left - 80 - Math.random() * 120 : pr.right + 80 + Math.random() * 120,
        y: pr.top + Math.random() * pr.height,
      };
      lastTarget = null;
      return;
    }
    let els = Array.from(phone!.querySelectorAll("[data-dwell-target]"));
    if (els.length === 0) els = Array.from(phone!.querySelectorAll("button, label"));
    const visible = els.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.left >= pr.left && r.right <= pr.right && r.top >= pr.top && r.bottom <= pr.bottom;
    });
    const choices = visible.length > 1 ? visible.filter((el) => el !== lastTarget) : visible;
    const el = choices[Math.floor(Math.random() * choices.length)];
    if (!el) {
      target = { x: pr.left + pr.width / 2, y: pr.top + pr.height / 2 };
      return;
    }
    lastTarget = el;
    const r = el.getBoundingClientRect();
    target = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  const step = () => {
    const now = performance.now();
    if (lost || paused || calibrating) {
      samples.emit({ t: now, screenX: null, screenY: null, fixating: null, tracking: paused ? "paused" : "no-face" });
      return;
    }
    if (!frozen && now >= nextPickAt) {
      pickTarget();
      nextPickAt = now + FIXATE_MS;
    }
    const dx = target.x - cur.x;
    const dy = target.y - cur.y;
    cur = { x: cur.x + dx * 0.25, y: cur.y + dy * 0.25 };
    const moving = Math.hypot(dx, dy) > 20;
    const s = clientToScreen(cur.x + gaussian() * NOISE_PX, cur.y + gaussian() * NOISE_PX);
    samples.emit({ t: now, screenX: s.x, screenY: s.y, fixating: !moving, tracking: "ok" });
  };

  const fatal = (f: GazeFailure) => {
    stop();
    status = { ...status, connection: "disconnected" };
    failures.emit(f);
  };

  const stop = () => {
    if (tick) clearInterval(tick);
    tick = null;
    for (const id of timers) clearTimeout(id);
    timers.clear();
    if (keyHandler) window.removeEventListener("keydown", keyHandler);
    keyHandler = null;
    calibrating = false;
  };

  const onKey = (e: KeyboardEvent) => {
    if (!e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    const el = e.target as HTMLElement | null;
    if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
    switch (e.key.toLowerCase()) {
      case "l":
        lost = !lost;
        break;
      case "o":
        outside = !outside;
        nextPickAt = 0;
        break;
      case "p":
        frozen = !frozen;
        break;
      case "n":
        nextPickAt = 0;
        break;
      case "d":
        fatal({ reason: "disconnected", detail: "simulated drop (Shift+D)" });
        break;
      case "c":
        status = { ...status, camera: "error" };
        fatal({ reason: "camera-error", detail: "simulated camera failure (Shift+C)" });
        break;
      default:
        return;
    }
    console.info(`[gaze:sim] lost=${lost} outside=${outside} frozen=${frozen}`);
  };

  return {
    id: "sim",
    label: "simulated gaze",
    capabilities: CAPABILITIES,

    connect(signal?: AbortSignal) {
      stop();
      const scenario = readScenario();
      status = { ...status, connection: "connecting", camera: "ok" };
      return new Promise<GazeStatus>((resolve, reject) => {
        const onAbort = () => {
          stop();
          reject(new GazeConnectError("error", "aborted"));
        };
        if (signal?.aborted) return onAbort();
        signal?.addEventListener("abort", onAbort, { once: true });

        const finish = (fn: () => void, ms: number) =>
          later(() => {
            signal?.removeEventListener("abort", onAbort);
            fn();
          }, ms);

        switch (scenario) {
          case "unreachable":
            return finish(() => reject(new GazeConnectError("unreachable", "simulated: service not running")), 600);
          case "unsupported":
            return finish(() => reject(new GazeConnectError("unsupported", "simulated: no gaze stream")), handshakeMs);
          case "no-camera":
            return finish(() => reject(new GazeConnectError("no-camera", "simulated: no webcam")), 400);
          case "camera-denied":
            return finish(() => reject(new GazeConnectError("camera-denied", "simulated: camera blocked")), 400);
          case "camera-error":
            return finish(() => reject(new GazeConnectError("camera-error", "simulated: camera busy")), 400);
        }

        finish(() => {
          status = { ...status, connection: "connected" };
          cur = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
          nextPickAt = 0;
          tick = setInterval(step, TICK_MS);
          keyHandler = onKey;
          window.addEventListener("keydown", keyHandler);
          if (scenario === "drop") later(() => fatal({ reason: "disconnected", detail: "simulated drop" }), 20_000);
          console.info("[gaze:sim] connected. Shift+L lost, Shift+O outside, Shift+P freeze, Shift+N next, Shift+D drop, Shift+C camera error");
          statuses.emit(status);
          resolve(status);
        }, 300);
      });
    },

    disconnect() {
      stop();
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
      if (status.connection !== "connected") return Promise.reject(new Error("not connected"));
      calibrating = true;
      const total = 12;
      later(() => calibrations.emit({ state: "started" }), 100);
      for (let i = 1; i <= total; i++) {
        later(() => calibrations.emit({ state: "point", index: i, total }), 100 + i * 300);
      }
      later(() => {
        calibrating = false;
        status = { ...status, calibrated: true, accuracyPx: 110 + Math.round(Math.random() * 60) };
        statuses.emit(status);
        calibrations.emit({ state: "done", accuracyPx: status.accuracyPx });
      }, 100 + (total + 1) * 300);
      return Promise.resolve();
    },

    cancelCalibration() {
      if (!calibrating) return;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      calibrating = false;
      calibrations.emit({ state: "cancelled" });
    },

    setPaused(p: boolean) {
      paused = p;
    },
  };
}
