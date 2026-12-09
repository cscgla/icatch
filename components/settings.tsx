"use client";

/**
 * SettingsApp — the iCATCH Settings screen, rendered inside the emulator
 * phone like FormApp / PayNowFlow / SocialMediaApp:
 *   - fills its parent (h-full)
 *   - manages its own screens/state (no page navigation)
 *   - reports "leave the app" via onExit()
 *
 * Screens:
 *   settings -> main settings
 *   safety   -> "Safety and help" sub-screen
 *
 * Working (via @gazectl/web, lib/eye-control.ts): Eye control on/off, Hold time (applied
 * on Save) and Recalibrate. Everything else is UI only for now:
 * see docs/gaze/ICATCH_SETTINGS.md.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Notch from "../app/emulator/notch";
import {
  getHoldSeconds,
  recalibrateEyeControl,
  setHoldSeconds,
  turnOffEyeControl,
  turnOnEyeControl,
  useEyeControlState,
  type EyeControlState,
} from "@/lib/eye-control";

type HoldTime = "short" | "normal" | "long";
type ButtonSize = "normal" | "large";

const HOLD_OPTIONS = [
  { id: "short", label: "Short", seconds: 1.0 },
  { id: "normal", label: "Normal", seconds: 1.5 },
  { id: "long", label: "Long", seconds: 2.2 },
] as const;

/** The option closest to the saved hold time (the gaze menu's Slower/Faster can save others). */
function savedHoldTime(): HoldTime {
  const s = getHoldSeconds();
  return HOLD_OPTIONS.reduce((best, o) => (Math.abs(o.seconds - s) < Math.abs(best.seconds - s) ? o : best)).id;
}

const EYE_STATUS: Record<EyeControlState["state"], string> = {
  off: "Off",
  starting: "Starting… allow the camera",
  calibrating: "Calibrating: look at each dot",
  on: "On",
  paused: "Paused",
  reconnecting: "Reconnecting to the gazectl desktop app…", // @gazectl/web 0.7: desktop stream dropped, retrying
  error: "Could not start",
};

function calibrationLabel(eye: EyeControlState): string {
  if (eye.source === "desktop") return "Done in the gazectl desktop app";
  const px = eye.calibrationPx;
  if (px === null) return "Not calibrated yet";
  if (px <= 150) return "Good";
  if (px <= 300) return "Usable";
  return "Poor: recalibrate";
}

/* Hover/focus dwell: fills over holdMs, then fires onComplete. */
function useHold(onComplete: () => void, holdMs = 1500) {
  const [progress, setProgress] = useState(0);
  const raf = useRef<number | null>(null);

  const cancel = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    setProgress(0);
  }, []);

  const begin = useCallback(() => {
    if (raf.current !== null) return;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / holdMs);
      if (p >= 1) {
        raf.current = null;
        setProgress(0);
        onComplete();
        return;
      }
      setProgress(p);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [holdMs, onComplete]);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  return { progress, begin, cancel };
}

/* A ring that fills as `progress` goes 0 → 1. */
function GazeRing({
  size = 22,
  progress = 0,
  color = "#1F4FD8",
  track = "#C9D3EA",
}: {
  size?: number;
  progress?: number;
  color?: string;
  track?: string;
}) {
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="flex-none">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      {p > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </svg>
  );
}

/**
 * HoldButton — hover/focus to dwell; a gaze ring beside the label fills and
 * the button activates when it reaches 100%. Click also fires.
 */
function HoldButton({
  label,
  onActivate,
  variant = "dark",
}: {
  label: string;
  onActivate: () => void;
  variant?: "dark" | "light";
}) {
  const { progress, begin, cancel } = useHold(onActivate, 1500);
  const dark = variant === "dark";
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onActivate();
      }}
      className={`flex h-14 w-full touch-none select-none items-center justify-center gap-3 rounded-2xl border text-base font-bold ${dark ? "border-transparent bg-[#0B1F4B] text-white" : "border-[#C9D3EA] bg-white text-[#0B1F4B]"
        }`}
    >
      <GazeRing
        size={22}
        progress={progress}
        color={dark ? "#ffffff" : "#1F4FD8"}
        track={dark ? "rgba(255,255,255,0.35)" : "#C9D3EA"}
      />
      {label}
    </button>
  );
}

/**
 * HoldToggleButton — hover/focus dwell with a blue left→right fill;
 * on completion it toggles. Click also toggles.
 */
function HoldToggleButton({ label, onActivate }: { label: string; onActivate: () => void }) {
  const { progress, begin, cancel } = useHold(onActivate, 1500);
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onActivate();
      }}
      className="relative flex touch-none select-none items-center justify-center overflow-hidden rounded-xl border border-[#1F4FD8] bg-white px-6 py-3 text-sm font-bold text-[#1F4FD8]"
    >
      {/* blue fill left→right */}
      <span aria-hidden className="absolute inset-y-0 left-0 bg-[#1F4FD8]" style={{ width: `${progress * 100}%` }} />
      {/* label turns white once the fill passes it */}
      <span className={`relative ${progress > 0.5 ? "text-white" : ""}`}>{label}</span>
    </button>
  );
}

/** Hold-time option: hover fills blue left→right, then selects. */
function HoldTimeOption({
  label,
  sub,
  selected,
  onSelect,
}: {
  label: string;
  sub: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const { progress, begin, cancel } = useHold(onSelect, 1500);
  const filled = selected || progress > 0.5;
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onSelect();
      }}
      className={`relative flex touch-none select-none flex-col items-center overflow-hidden rounded-xl border px-2 py-3 text-sm font-bold ${selected ? "border-[#2743D6] bg-[#2743D6]" : "border-[#C9D3EA] bg-white"
        }`}
    >
      {/* blue fill (only while hovering an unselected option) */}
      {!selected && (
        <span aria-hidden className="absolute inset-y-0 left-0 bg-[#2743D6]" style={{ width: `${progress * 100}%` }} />
      )}
      <span className={`relative ${filled ? "text-white" : "text-[#0B1F4B]"}`}>{label}</span>
      <span className={`relative text-xs font-semibold ${filled ? "text-blue-100" : "text-[#4B5563]"}`}>{sub}</span>
    </button>
  );
}

/** Button-size option: hover fills blue left→right, then selects. */
function SizeOption({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const { progress, begin, cancel } = useHold(onSelect, 1500);
  const filled = selected || progress > 0.5;
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onSelect();
      }}
      className={`relative flex touch-none select-none items-center justify-center overflow-hidden rounded-xl border px-2 py-4 text-base font-bold ${selected ? "border-[#2743D6] bg-[#2743D6]" : "border-[#C9D3EA] bg-white"
        }`}
    >
      {!selected && (
        <span aria-hidden className="absolute inset-y-0 left-0 bg-[#2743D6]" style={{ width: `${progress * 100}%` }} />
      )}
      <span className={`relative ${filled ? "text-white" : "text-[#0B1F4B]"}`}>{label}</span>
    </button>
  );
}

/**
 * HoldRow — the "Safety and help" row: hover fills a ring, then opens.
 * Click also fires.
 */
function HoldRow({ onActivate }: { onActivate: () => void }) {
  const { progress, begin, cancel } = useHold(onActivate, 1500);
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onActivate();
      }}
      className="flex w-full touch-none select-none items-center justify-between rounded-2xl border border-[#C9D3EA] bg-white p-4 text-left hover:border-[#1F4FD8]/60"
    >
      <span className="flex items-center gap-3">
        <GazeRing size={22} progress={progress} />
        <span className="text-base font-bold">Safety and help</span>
      </span>
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#4B5563]" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" />
      </svg>
    </button>
  );
}

/** "If eye tracking stops" option: hover fills blue left→right, then selects. */
function IfStopsOption({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const { progress, begin, cancel } = useHold(onSelect, 1500);
  const filled = selected || progress > 0.5;
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onSelect();
      }}
      className={`relative flex h-14 w-full touch-none select-none items-center justify-center overflow-hidden rounded-2xl border text-base font-bold ${selected ? "border-[#2743D6] bg-[#2743D6]" : "border-[#C9D3EA] bg-white"
        }`}
    >
      {!selected && (
        <span aria-hidden className="absolute inset-y-0 left-0 bg-[#2743D6]" style={{ width: `${progress * 100}%` }} />
      )}
      <span className={`relative ${filled ? "text-white" : "text-[#0B1F4B]"}`}>{label}</span>
    </button>
  );
}

export default function SettingsApp({ onExit }: { onExit: () => void }) {
  const [screen, setScreen] = useState<"settings" | "safety">("settings");

  // Eye control: live gazectl state (the switch acts at once, like a phone's settings).
  const eye = useEyeControlState();

  // settings state (hold time is applied to eye control on Save)
  const [hold, setHold] = useState<HoldTime>(savedHoldTime);
  const [size, setSize] = useState<ButtonSize>("normal");
  const [readAloud, setReadAloud] = useState(false);
  const [speechToText, setSpeechToText] = useState(false);
  const [selectionSound, setSelectionSound] = useState(true);

  const save = () => {
    setHoldSeconds(HOLD_OPTIONS.find((o) => o.id === hold)!.seconds);
    onExit();
  };

  // safety state
  const [extraConfirm, setExtraConfirm] = useState(true);
  const [ifStops, setIfStops] = useState<"alert" | "touch">("alert");

  /* ---------------- Safety and help ---------------- */
  if (screen === "safety") {
    return (
      <div className="flex h-full w-full flex-col bg-[#F4F7FF] text-[#0B1F4B]">
        <Notch />
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          {/* Header */}
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="iCatch" width={44} height={44} className="h-10 w-10 rounded-xl" />
            <h1 className="text-3xl font-extrabold">Safety and help</h1>
          </div>

          {/* Extra confirm toggle */}
          <div className="overflow-hidden rounded-2xl border border-[#C9D3EA] bg-white">
            <ToggleRow label="Extra confirm for payments" on={extraConfirm} onToggle={() => setExtraConfirm((v) => !v)} />
          </div>

          {/* If eye tracking stops */}
          <div>
            <p className="mb-2 text-sm font-semibold text-[#4B5563]">If eye tracking stops</p>
            <div className="flex flex-col gap-3">
              <IfStopsOption
                label="Alert my caregiver"
                selected={ifStops === "alert"}
                onSelect={() => setIfStops("alert")}
              />
              <IfStopsOption
                label="Let me use touch"
                selected={ifStops === "touch"}
                onSelect={() => setIfStops("touch")}
              />
            </div>

          </div>
        </div>

        {/* Bottom actions */}
        <div className="flex-none space-y-3 border-t border-[#C9D3EA] p-4">
          <HoldButton label="Save" variant="dark" onActivate={() => setScreen("settings")} />
          <HoldButton label="Back" variant="light" onActivate={() => setScreen("settings")} />
        </div>
      </div>
    );
  }

  /* ---------------- Main settings ---------------- */
  return (
    <div className="flex h-full w-full flex-col bg-[#F4F7FF] text-[#0B1F4B]">
      <Notch />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="iCatch" width={44} height={44} className="h-10 w-10 rounded-xl" />
          <h1 className="text-3xl font-extrabold">Settings</h1>
        </div>

        {/* Eye control (@gazectl/web) + Calibration */}
        <div className="rounded-2xl border border-[#C9D3EA] bg-white">
          <div className="border-b border-[#EAF0FF] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-bold">Eye control</p>
                <p
                  role="status"
                  aria-live="polite"
                  className={`text-sm ${eye.state === "error" ? "text-red-700" : "text-[#4B5563]"}`}
                >
                  {EYE_STATUS[eye.state]}
                  {eye.enabled && eye.source === "desktop" ? " (desktop app)" : ""}
                </p>
              </div>
              {eye.enabled ? (
                // On: dwell (or click) turns it off.
                <HoldToggleButton label="Turn off" onActivate={turnOffEyeControl} />
              ) : (
                // Off: a real click only, so a resting mouse never starts the camera.
                <button
                  type="button"
                  disabled={eye.state === "starting"}
                  onClick={() => void turnOnEyeControl()}
                  className="flex-none rounded-xl bg-[#1F4FD8] px-6 py-3 text-sm font-bold text-white hover:bg-[#1F4FD8]/90 disabled:opacity-60"
                >
                  {eye.state === "starting" ? "Starting…" : "Turn on"}
                </button>
              )}
            </div>
            {eye.state === "error" && eye.error && <p className="mt-2 text-sm text-red-700">{eye.error}</p>}
            <p className="mt-2 text-xs text-[#4B5563]">
              Uses your camera. Video stays on this device. To stop: this button, the Pause tile, or press Esc three
              times.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-base font-bold">Calibration</p>
              <p className="text-sm text-[#4B5563]">
                {eye.enabled ? calibrationLabel(eye) : "Turn on eye control first"}
              </p>
            </div>
            <button
              type="button"
              disabled={eye.state !== "on" && eye.state !== "paused"}
              onClick={recalibrateEyeControl}
              className="flex-none rounded-xl border border-[#C9D3EA] px-5 py-3 text-sm font-bold hover:bg-[#EAF0FF] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
            >
              Recalibrate
            </button>
          </div>
        </div>

        {/* Selection */}
        <div>
          <p className="mb-2 text-sm font-semibold text-[#4B5563]">Selection</p>
          <div className="rounded-2xl border border-[#C9D3EA] bg-white p-4">
            <p className="text-base font-bold">Hold time</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {HOLD_OPTIONS.map((o) => (
                <HoldTimeOption
                  key={o.id}
                  label={o.label}
                  sub={`${o.seconds.toFixed(1)}s`}
                  selected={hold === o.id}
                  onSelect={() => setHold(o.id)}
                />
              ))}
            </div>


            <p className="mt-4 text-base font-bold">Button size</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { id: "normal", label: "Normal" },
                  { id: "large", label: "Large" },
                ] as const
              ).map((o) => (
                <SizeOption
                  key={o.id}
                  label={o.label}
                  selected={size === o.id}
                  onSelect={() => setSize(o.id)}
                />
              ))}
            </div>

          </div>
        </div>

        {/* Voice and sound */}
        <div>
          <p className="mb-2 text-sm font-semibold text-[#4B5563]">Voice and sound</p>
          <div className="overflow-hidden rounded-2xl border border-[#C9D3EA] bg-white">
            <ToggleRow icon={<SpeakerIcon />} label="Read aloud" on={readAloud} onToggle={() => setReadAloud((v) => !v)} />
            <ToggleRow icon={<MicIcon />} label="Speech to text" on={speechToText} onToggle={() => setSpeechToText((v) => !v)} divider />
            <ToggleRow icon={<BellIcon />} label="Selection sound" on={selectionSound} onToggle={() => setSelectionSound((v) => !v)} divider />
          </div>
        </div>

        {/* Safety and help -> opens the sub-screen (hover-dwell) */}
        <HoldRow onActivate={() => setScreen("safety")} />
      </div>

      {/* Bottom actions */}
      <div className="flex-none space-y-3 border-t border-[#C9D3EA] p-4">
        <HoldButton label="Save" variant="dark" onActivate={save} />
        <HoldButton label="Back" variant="light" onActivate={onExit} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toggle row                                                          */
/* ------------------------------------------------------------------ */

function ToggleRow({
  icon = null,
  label,
  on,
  onToggle,
  divider = false,
}: {
  icon?: React.ReactNode;
  label: string;
  on: boolean;
  onToggle: () => void;
  divider?: boolean;
}) {
  const { progress, begin, cancel } = useHold(onToggle, 1500);

  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onToggle();
      }}
      className={`flex w-full touch-none select-none items-center justify-between gap-3 p-4 text-left ${divider ? "border-t border-[#EAF0FF]" : ""
        }`}
    >
      <span className="flex items-center gap-3">
        {icon && <span className="text-[#1F4FD8]">{icon}</span>}
        <span className="text-base font-bold">{label}</span>
      </span>
      <span className="flex items-center gap-3">
        <span className="text-sm font-semibold text-[#4B5563]">{on ? "On" : "Off"}</span>
        {/* toggle track: fills blue left→right on hover while off */}
        <span
          aria-hidden
          className={`relative flex h-7 w-12 items-center overflow-hidden rounded-full p-1 ${on ? "bg-[#1F4FD8]" : "bg-[#94A3B8]"}`}
        >
          {!on && (
            <span
              className="absolute inset-y-0 left-0 bg-[#1F4FD8]"
              style={{ width: `${progress * 100}%` }}
            />
          )}
          <span
            className={`relative z-10 h-5 w-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : "translate-x-0"}`}
          />
        </span>
      </span>
    </button>
  );
}

/* ---- icons ---- */
function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path strokeLinecap="round" d="M16 9a4 4 0 0 1 0 6" />
    </svg>
  );
}
function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path strokeLinecap="round" d="M6 11a6 6 0 0 0 12 0M12 17v4" />
    </svg>
  );
}
function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9" />
    </svg>
  );
}
