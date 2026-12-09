"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Notch from "./notch";
import FormApp from "../../components/form-app";
import PayNowFlow from "../../components/payNowFlow";
import SocialMediaApp from "../../components/socialMediaApp";
import SettingsApp from "@/components/settings";
import {
  pauseEyeControl,
  resumeEyeControl,
  useEmulatorEyeControl,
  useEyeControlState,
  type EyeControlState,
} from "@/lib/eye-control";
import EmulatorIntro from "@/components/emulator-intro";

type AppId = "forms" | "uogBank" | "socialMedia" | "settings";

type App = {
  name: string;
  href: string;
  /** Opens inside the phone instead of navigating away. */
  inPhone?: AppId;
  icon: React.ReactNode;
};

/* ------------------------------------------------------------------ */
/* Home-screen apps (top grid)                                         */
/* ------------------------------------------------------------------ */

const apps: App[] = [
  {
    name: "iCatch",
    href: "/settings",
    inPhone: "settings",
    icon: (
      <Image
        src="/logo.png"
        alt="iCatch logo"
        width={70}
        height={70}
      />
    ),
  },
  {
    name: "UoG Bank",
    href: "/uogBank",
    inPhone: "uogBank",
    icon: (
      <div className="flex h-full w-full items-center justify-center bg-[#0b1f3a]">
        {/* bank / columns */}
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="white" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 9 12 4l8 5" />
          <path strokeLinecap="round" d="M5 9v8M9 9v8M15 9v8M19 9v8M3 20h18" />
        </svg>
      </div>
    ),
  },
  {
    name: "Yoodle Forms",
    href: "/forms",
    inPhone: "forms",
    icon: (
      <div className="flex h-full w-full items-center justify-center bg-teal-600">
        {/* checklist */}
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="white" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m3 6 1.5 1.5L7 5" />
          <path strokeLinecap="round" strokeLinejoin="round" d="m3 13 1.5 1.5L7 12" />
          <path strokeLinecap="round" strokeLinejoin="round" d="m3 20 1.5 1.5L7 19" />
          <path strokeLinecap="round" d="M11 6h10M11 13h10M11 20h10" />
        </svg>
      </div>
    ),
  },
  {
    name: "Liklok",
    href: "/socialMedia",
    inPhone: "socialMedia",
    icon: (
      <div className="flex h-full w-full items-center justify-center bg-[#0b1f3a]">
        {/* play button */}
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="white" strokeWidth={1.8}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <path d="M10 8.5v7l6-3.5-6-3.5Z" fill="white" />
        </svg>
      </div>
    ),
  },
];

/* ------------------------------------------------------------------ */
/* Hover/focus dwell timer: fills over holdMs, then fires onComplete.  */
/* ------------------------------------------------------------------ */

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

/**
 * AppIcon — hover/focus to dwell. The label fills blue left→right as the
 * dwell progresses, and the app "clicks in" when it reaches 100%.
 * A direct click still activates immediately.
 */
function AppIcon({ app, onOpen }: { app: App; onOpen: (id: AppId) => void }) {
  const activate = useCallback(() => {
    if (app.inPhone) onOpen(app.inPhone);
  }, [app, onOpen]);

  const { progress, begin, cancel } = useHold(activate, 1500);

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
        activate();
      }}
      className="group flex flex-col items-center gap-1.5"
    >
      <div className="h-14 w-14 bg-blue-700 overflow-hidden rounded-2xl shadow-md transition-transform group-hover:scale-105 group-active:scale-95">
        {app.icon}
      </div>
      {/* label: blue fills left→right as the dwell progresses */}
      <span className="relative max-w-[5rem] truncate text-center text-xs font-medium">
        <span className="text-white">{app.name}</span>
        <span
          aria-hidden
          className="absolute inset-0 overflow-hidden whitespace-nowrap text-blue-300"
          style={{ width: `${progress * 100}%` }}
        >
          {app.name}
        </span>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Dock apps                                                           */
/* ------------------------------------------------------------------ */

const dock = [
  {
    name: "Phone",
    bg: "bg-green-600",
    icon: (
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="white">
        <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.3.2 2.5.57 3.6a1 1 0 0 1-.25 1l-2.2 2.2Z" />
      </svg>
    ),
  },
  {
    name: "Browser",
    bg: "bg-white",
    icon: (
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="#2563eb" strokeWidth={1.8}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18" />
      </svg>
    ),
  },
  {
    name: "Messages",
    bg: "bg-green-700",
    icon: (
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="white">
        <path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-4 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
      </svg>
    ),
  },
  {
    name: "Music",
    bg: "bg-rose-600",
    icon: (
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="white">
        <path d="M9 17V5l10-2v12" fill="none" stroke="white" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="7" cy="17" r="2.2" />
        <circle cx="17" cy="15" r="2.2" />
      </svg>
    ),
  },
];

function DockIcon({ item }: { item: (typeof dock)[number] }) {
  return (
    <button
      aria-label={item.name}
      className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-md ${item.bg}`}
    >
      {item.icon}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Home screen (app grid + pill + dock)                                */
/* ------------------------------------------------------------------ */

function HomeScreen({ onOpen }: { onOpen: (id: AppId) => void }) {
  return (
    <>
      {/* Wallpaper: layered waves */}
      <div className="absolute inset-0">
        <svg viewBox="0 0 380 760" preserveAspectRatio="none" className="h-full w-full">
          <rect width="380" height="760" fill="#b23714" />
          <path d="M0 250 C 120 210 240 300 380 250 L380 760 L0 760 Z" fill="#e8671b" />
          <path d="M0 400 C 130 350 250 470 380 400 L380 760 L0 760 Z" fill="#d6246e" />
          <path d="M120 600 C 220 560 320 640 380 600 L380 760 L120 760 Z" fill="#8f1343" />
          <path d="M0 680 C 120 630 250 720 380 670 L380 760 L0 760 Z" fill="#5b2bb0" />
        </svg>
      </div>

      {/* Screen content */}
      <div className="relative flex h-full flex-col">
        <Notch />

        {/* Top app grid */}
        <div className="grid grid-cols-4 gap-x-4 gap-y-5 px-5 pt-4">
          {apps.map((app) => (
            <AppIcon key={app.name} app={app} onOpen={onOpen} />
          ))}
        </div>

        {/* iCATCH hint pill */}
        <div className="mt-auto flex justify-center px-4">
          <div className="rounded-full bg-white px-5 py-3 text-sm shadow-lg">
            <span className="font-bold text-blue-600">iCATCH</span>{" "}
            <span className="text-slate-700">Look at an app to open it</span>
          </div>
        </div>

        {/* Page dots */}
        <div className="mt-4 flex justify-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
        </div>

        {/* Dock */}
        <div className="mx-3 mt-4 mb-2 flex items-center justify-around rounded-[2rem] bg-white/25 px-3 py-3 backdrop-blur-md">
          {dock.map((item) => (
            <DockIcon key={item.name} item={item} />
          ))}
        </div>

        {/* Home indicator */}
        <div className="mx-auto mb-2 h-1 w-32 rounded-full bg-white/70" />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Quick controls (bottom sheet) + floating iCATCH button              */
/* ------------------------------------------------------------------ */

function QuickToggleRow({
  icon,
  label,
  on,
  onToggle,
  divider = false,
}: {
  icon: React.ReactNode;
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
      className={`flex w-full touch-none select-none items-center justify-between gap-3 p-3 text-left ${divider ? "border-t border-[#EAF0FF]" : ""}`}
    >
      <span className="flex items-center gap-3">
        <span className="text-[#1F4FD8]">{icon}</span>
        <span className="text-sm font-bold text-[#0B1F4B]">{label}</span>
      </span>
      <span className="flex items-center gap-2">
        <span className="text-xs font-semibold text-[#4B5563]">{on ? "On" : "Off"}</span>
        {/* track fills blue left→right on hover while off */}
        <span className={`relative flex h-6 w-11 items-center overflow-hidden rounded-full p-1 ${on ? "bg-[#1F4FD8]" : "bg-[#94A3B8]"}`}>
          {!on && <span className="absolute inset-y-0 left-0 bg-[#1F4FD8]" style={{ width: `${progress * 100}%` }} />}
          <span className={`relative z-10 h-4 w-4 rounded-full bg-white transition-transform ${on ? "translate-x-5" : "translate-x-0"}`} />
        </span>
      </span>
    </button>
  );
}

const EYE_TRACKING_STATUS: Record<EyeControlState["state"], string> = {
  off: "Off",
  starting: "Starting…",
  calibrating: "Calibrating",
  on: "On",
  paused: "Paused",
  reconnecting: "Reconnecting…",
  error: "Could not start",
};

function QuickControls({ onClose, onOpenIcatch, onOpenSpeech }: { onClose: () => void; onOpenIcatch: () => void; onOpenSpeech: () => void }) {
  // Eye tracking: live gazectl state. Pause/Resume act at once; turning on is in the iCatch app.
  const eye = useEyeControlState();
  const [readAloud, setReadAloud] = useState(false);
  const [speechToText, setSpeechToText] = useState(false);
  const [selectionSound, setSelectionSound] = useState(true);

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end">
      {/* scrim */}
      <button type="button" aria-label="Close quick controls" onClick={onClose} className="absolute inset-0 bg-black/40" />

      {/* sheet */}
      <div className="relative z-10 rounded-t-3xl bg-[#F4F7FF] p-4 shadow-2xl">
        {/* header */}
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Image src="/logo.png" alt="iCatch" width={32} height={32} className="h-8 w-8 rounded-lg" />
            <span className="text-lg font-extrabold text-[#0B1F4B]">Quick controls</span>
          </span>
          <HoldCloseButton onActivate={onClose} />

        </div>

        {/* Eye tracking */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9D3EA] bg-white p-4">
          <div>
            <p className="text-base font-bold text-[#0B1F4B]">Eye tracking</p>
            <p className="text-sm text-[#4B5563]">{EYE_TRACKING_STATUS[eye.state]}</p>
          </div>
          {eye.state === "on" ? (
            <HoldFillButton label="Pause" onActivate={pauseEyeControl} />
          ) : eye.state === "paused" ? (
            <HoldFillButton label="Resume" onActivate={resumeEyeControl} />
          ) : !eye.enabled ? (
            // Off: switched on in the iCatch app (a real click there starts the camera).
            <HoldFillButton label="Turn on in iCATCH" onActivate={onOpenIcatch} />
          ) : null}

        </div>

        {/* Voice and sound */}
        <p className="mb-2 mt-4 text-sm font-semibold text-[#4B5563]">Voice and sound</p>
        <div className="overflow-hidden rounded-2xl border border-[#C9D3EA] bg-white">
          <QuickToggleRow icon={<QcSpeaker />} label="Read aloud" on={readAloud} onToggle={() => setReadAloud((v) => !v)} />
          <QuickToggleRow icon={<QcMic />} label="Speech to text" on={speechToText} onToggle={() => setSpeechToText((v) => !v)} divider />
          <QuickToggleRow icon={<QcBell />} label="Selection sound" on={selectionSound} onToggle={() => setSelectionSound((v) => !v)} divider />
        </div>

        {/* Open iCATCH + microphone */}
        <div className="mt-4 flex items-stretch gap-3">
          <div className="flex-1">
            <HoldDarkButton label="Open iCATCH" onActivate={onOpenIcatch} />
          </div>
          <MicButton onActivate={onOpenSpeech} />
        </div>

      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Speech Shortcut (bottom sheet)                                      */
/* ------------------------------------------------------------------ */

function SpeechShortcut({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      {/* scrim */}
      <button type="button" aria-label="Close speech shortcut" onClick={onClose} className="absolute inset-0 bg-black/40" />

      {/* sheet */}
      <div className="relative z-10 rounded-t-3xl bg-[#F4F7FF] p-4 shadow-2xl">
        {/* header */}
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Image src="/logo.png" alt="iCatch" width={32} height={32} className="h-8 w-8 rounded-lg" />
            <span className="text-lg font-extrabold text-[#0B1F4B]">Speech Shortcut</span>
          </span>
          <HoldCloseButton onActivate={onClose} />
        </div>

        {/* transcription card */}
        <div className="rounded-2xl border border-[#C9D3EA] bg-white p-4">
          <p className="mb-3 text-sm font-semibold text-[#4B5563]">iCATCH thinks you are saying…</p>

          {/* waveform */}
          <div className="flex h-20 items-center justify-center gap-1 rounded-xl bg-[#EAF0FF] px-4" aria-hidden>
            {[30, 55, 40, 80, 60, 95, 50, 70, 45, 90, 55, 75, 40, 60, 35, 50, 30].map((h, i) => (
              <span
                key={i}
                className="w-1.5 rounded-full bg-[#1F4FD8]"
                style={{ height: `${h}%`, opacity: i < 3 || i > 13 ? 0.4 : 1 }}
              />
            ))}
          </div>

          {/* guessed command */}
          <div className="mt-4 rounded-2xl border border-[#1F4FD8] bg-[#F4F7FF] px-4 py-5 text-center">
            <p className="text-xl font-extrabold leading-snug text-[#0B1F4B]">PayNow Mum $20 for lunch</p>
          </div>
        </div>

        {/* confirm */}
        <div className="mt-4 rounded-2xl border border-[#C9D3EA] bg-white p-4">
          <p className="mb-3 text-sm font-bold text-[#0B1F4B]">Say &quot;Yes&quot; to confirm.</p>
          <div className="grid grid-cols-2 gap-3">
            <HoldChoice label={`"No"`} variant="light" onActivate={onClose} />
            <HoldChoice label={`"Yes"`} variant="blue" onActivate={onClose} />
          </div>
        </div>

        {/* cancel */}
        <div className="mt-4">
          <HoldDarkButton label={`"Cancel"`} onActivate={onClose} />
        </div>
      </div>
    </div>
  );
}

/** Yes/No choice: hover fills a ring, then fires. Click too. */
function HoldChoice({ label, variant, onActivate }: { label: string; variant: "light" | "blue"; onActivate: () => void }) {
  const { progress, begin, cancel } = useHold(onActivate, 1500);
  const blue = variant === "blue";
  const size = 20;
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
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
      className={`flex h-14 w-full touch-none select-none items-center justify-center gap-2 rounded-2xl border text-base font-bold ${
        blue ? "border-[#1F4FD8] bg-[#1F4FD8] text-white" : "border-[#1F4FD8] bg-white text-[#1F4FD8]"
      }`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="flex-none">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={blue ? "rgba(255,255,255,0.35)" : "#C9D3EA"} strokeWidth={stroke} />
        {progress > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={blue ? "#fff" : "#1F4FD8"}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      {label}
    </button>
  );
}

/** Floating iCATCH button: hover-dwell fills a ring, then opens. Click too. */
function Fab({ onActivate }: { onActivate: () => void }) {
  const { progress, begin, cancel } = useHold(onActivate, 1500);
  const size = 56;
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <button
      type="button"
      aria-label="Quick controls"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onActivate();
      }}
      className="absolute bottom-24 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1F4FD8] shadow-xl transition-transform hover:scale-105 active:scale-95"
    >
      {/* dwell ring around the button */}
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0">
        {progress > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#fff"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <Image src="/logo.png" alt="iCatch" width={40} height={40} className="h-10 w-10 rounded-xl" />
    </button>
  );
}

/** Outlined button (Pause/Resume): hover fills blue left→right, then fires. */
function HoldFillButton({ label, onActivate }: { label: string; onActivate: () => void }) {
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
      <span aria-hidden className="absolute inset-y-0 left-0 bg-[#1F4FD8]" style={{ width: `${progress * 100}%` }} />
      <span className={`relative ${progress > 0.5 ? "text-white" : ""}`}>{label}</span>
    </button>
  );
}

/** Dark button (Open iCATCH / "Cancel"): hover fills a ring beside the label, then fires. */
function HoldDarkButton({ label, onActivate }: { label: string; onActivate: () => void }) {
  const { progress, begin, cancel } = useHold(onActivate, 1500);
  const size = 22;
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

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
      className="flex h-14 w-full touch-none select-none items-center justify-center gap-3 rounded-2xl bg-[#0B1F4B] text-base font-bold text-white"
    >
      {/* dwell ring */}
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="flex-none">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={stroke} />
        {progress > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#fff"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      {label}
    </button>
  );
}

/** Microphone button: hover-dwell ring, then opens Speech Shortcut. Click too. */
function MicButton({ onActivate, active = false }: { onActivate: () => void; active?: boolean }) {
  const { progress, begin, cancel } = useHold(onActivate, 1500);
  const size = 56;
  const stroke = 3;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <button
      type="button"
      aria-label="Microphone"
      aria-pressed={active}
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onActivate();
      }}
      className={`relative flex h-14 w-14 flex-none items-center justify-center rounded-2xl border ${
        active ? "border-[#1F4FD8] bg-[#1F4FD8] text-white" : "border-[#C9D3EA] bg-white text-[#1F4FD8]"
      }`}
    >
      {/* dwell ring */}
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0">
        {progress > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={active ? "#fff" : "#1F4FD8"}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      {/* mic icon */}
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path strokeLinecap="round" d="M6 11a6 6 0 0 0 12 0M12 17v4" />
      </svg>
    </button>
  );
}

/** Close (✕) button: hover-dwell ring, then fires. */
function HoldCloseButton({ onActivate }: { onActivate: () => void }) {
  const { progress, begin, cancel } = useHold(onActivate, 1200);
  const size = 32;
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <button
      type="button"
      aria-label="Close"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onActivate();
      }}
      className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white shadow"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0">
        {progress > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#1F4FD8"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#0B1F4B]" fill="none" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
      </svg>
    </button>
  );
}

/* quick-controls icons */
function QcSpeaker() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path strokeLinecap="round" d="M16 9a4 4 0 0 1 0 6" />
    </svg>
  );
}
function QcMic() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path strokeLinecap="round" d="M6 11a6 6 0 0 0 12 0M12 17v4" />
    </svg>
  );
}
function QcBell() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Tutorial tip: points at the iCatch app until eye tracking is on     */
/* ------------------------------------------------------------------ */

function EyeTrackingTip() {
  return (
    // Phones: above the phone, arrow pointing down at the iCatch icon.
    // Wider: in the left column, level with the icon, arrow pointing right at it.
    <div
      role="note"
      className="relative w-full max-w-[380px] rounded-2xl bg-neutral-800 p-4 text-white shadow-xl md:col-start-1 md:row-start-1 md:mt-[52px] md:w-[260px] md:justify-self-end"
    >
      <span
        aria-hidden
        className="absolute -bottom-2 left-[56px] h-4 w-4 rotate-45 bg-neutral-800 md:bottom-auto md:left-auto md:-right-2 md:top-[34px]"
      />
      <p className="flex items-center gap-2 text-sm font-bold">
        <svg viewBox="0 0 24 24" className="h-5 w-5 flex-none text-blue-300" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <path d="M2 12c1.5-3.5 5.3-7 10-7s8.5 3.5 10 7c-1.5 3.5-5.3 7-10 7S3.5 15.5 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        Turn on eye tracking
      </p>
      <p className="mt-1.5 text-sm leading-snug text-neutral-200">
        Open the <span className="font-bold text-white">iCatch</span> app on the phone to turn on eye
        tracking.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function EmulatorPage() {
  // Eye control (@gazectl/web) is scoped to /emulator: it is switched on and off in the
  // iCatch app inside the phone, comes back on entering if it was left on, and turns off
  // on leaving (see lib/eye-control.ts).
  // gazectl puts its Pause, Menu and ▲ ▼ tiles in eyeControlsRef while eye control is on.
  const eyeControlsRef = useRef<HTMLDivElement>(null);
  useEmulatorEyeControl(eyeControlsRef);

  // null = home screen; otherwise the id of the app open inside the phone.
  const [openApp, setOpenApp] = useState<AppId | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [speechOpen, setSpeechOpen] = useState(false);
  const eye = useEyeControlState();

  return (
    // Phones: the eye-control tiles sit above the phone. Wider: the phone stays centred
    // and the tiles stand beside it, level with its top.
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-neutral-100 p-4 md:grid md:grid-cols-[1fr_auto_1fr] md:content-center md:items-start md:gap-6">
      {/* First visit only: what this page is, and where eye control is turned on */}
      <EmulatorIntro />

      {/* Tutorial tip: on the home screen until eye tracking is turned on */}
      {!eye.enabled && openApp === null && <EyeTrackingTip />}

      {/* Eye control: Pause/Resume, Menu, ▲, ▼ (filled by gazectl; empty while it is off) */}
      <div
        ref={eyeControlsRef}
        aria-label="Eye control"
        role="group"
        // Each tile fills its grid cell, so the grid sets the sizes:
        // phones 2 × 2 above the phone; wider, one column beside it (arrows taller).
        className="grid w-full max-w-[380px] grid-cols-2 auto-rows-[56px] gap-2 empty:hidden md:col-start-3 md:row-start-1 md:w-[180px] md:grid-cols-1 md:grid-rows-[88px_88px_120px_120px] md:gap-3 md:justify-self-start"
      />

      {/* Phone frame */}
      <div
        data-phone-screen
        className="relative h-[760px] w-[380px] overflow-hidden rounded-[3rem] border-[10px] border-black bg-black shadow-2xl md:col-start-2 md:row-start-1"
      >
        {openApp === "forms" ? (
          <div className="h-full w-full bg-white">
            <FormApp onExit={() => setOpenApp(null)} />
          </div>
        ) : openApp === "uogBank" ? (
          <div className="h-full w-full bg-white">
            <PayNowFlow onExit={() => setOpenApp(null)} />
          </div>
        ) : openApp === "socialMedia" ? (
          <div className="h-full w-full bg-white">
            <SocialMediaApp onExit={() => setOpenApp(null)} />
          </div>
        ) : openApp === "settings" ? (
          <div className="h-full w-full bg-white">
            <SettingsApp onExit={() => setOpenApp(null)} />
          </div>
        ) : (
          <HomeScreen onOpen={setOpenApp} />
        )}
        {/* Floating iCATCH button (always visible, overlays every screen) */}
        <Fab onActivate={() => setQuickOpen(true)} />

        {/* Quick controls bottom sheet */}
        {quickOpen && (
          <QuickControls
            onClose={() => setQuickOpen(false)}
            onOpenIcatch={() => {
              setQuickOpen(false);
              setOpenApp("settings");
            }}
            onOpenSpeech={() => {
              setQuickOpen(false);
              setSpeechOpen(true);
            }}
          />
        )}

        {/* Speech Shortcut bottom sheet */}
        {speechOpen && <SpeechShortcut onClose={() => setSpeechOpen(false)} />}

      </div>
    </div>
  );
}
