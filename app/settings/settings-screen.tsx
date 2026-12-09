"use client";

/* The settings demo screen: shown on /settings and as the preview on /demos. */

import { useState } from "react";
import Image from "next/image";
import Notch from "../emulator/notch";

type HoldTime = "short" | "normal" | "long";
type ButtonSize = "normal" | "large";

/* ------------------------------------------------------------------ */
/* Settings screen (fills the phone)                                   */
/* ------------------------------------------------------------------ */

export function SettingsApp({ onExit }: { onExit: () => void }) {
  const [hold, setHold] = useState<HoldTime>("normal");
  const [size, setSize] = useState<ButtonSize>("normal");
  const [readAloud, setReadAloud] = useState(false);
  const [speechToText, setSpeechToText] = useState(false);
  const [selectionSound, setSelectionSound] = useState(true);
  const [eyeControl, setEyeControl] = useState(false);

  return (
    <div className="flex h-full w-full flex-col bg-[#F4F7FF] text-[#0B1F4B]">
      <Notch />
      {/* Scrollable body */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="iCatch" width={44} height={44} className="h-10 w-10 rounded-xl" />
          <h1 className="text-3xl font-extrabold">Settings</h1>
        </div>

        {/* Eye tracking + Calibration */}
        <div className="overflow-hidden rounded-2xl border border-[#C9D3EA] bg-white">
          {/* Demo only: this page is a placeholder. The working Eye control switch is in the
              iCatch app on /emulator (components/settings.tsx, lib/eye-control.ts). */}
          <ToggleRow icon={<EyeIcon />} label="Eye control" on={eyeControl} onToggle={() => setEyeControl((v) => !v)} />
          <div className="flex items-center justify-between gap-3 border-t border-[#EAF0FF] p-4">
            <div>
              <p className="text-base font-bold">Calibration</p>
              <p className="text-sm text-[#4B5563]">Good</p>
            </div>
            <button
              type="button"
              className="rounded-xl border border-[#C9D3EA] px-5 py-3 text-sm font-bold hover:bg-[#EAF0FF]"
            >
              Recalibrate
            </button>
          </div>
        </div>

        {/* Selection */}
        <div>
          <p className="mb-2 text-sm font-semibold text-[#4B5563]">Selection</p>
          <div className="rounded-2xl border border-[#C9D3EA] bg-white p-4">
            {/* Hold time */}
            <p className="text-base font-bold">Hold time</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "short", label: "Short", sub: "1.0s" },
                  { id: "normal", label: "Normal", sub: "1.5s" },
                  { id: "long", label: "Long", sub: "2.2s" },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setHold(o.id)}
                  className={`flex flex-col items-center rounded-xl border px-2 py-3 text-sm font-bold ${hold === o.id
                    ? "border-[#2743D6] bg-[#2743D6] text-white"
                    : "border-[#C9D3EA] bg-white text-[#0B1F4B] hover:border-[#1F4FD8]/60"
                    }`}
                >
                  {o.label}
                  <span className={`text-xs font-semibold ${hold === o.id ? "text-blue-100" : "text-[#4B5563]"}`}>
                    {o.sub}
                  </span>
                </button>
              ))}
            </div>

            {/* Button size */}
            <p className="mt-4 text-base font-bold">Button size</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { id: "normal", label: "Normal" },
                  { id: "large", label: "Large" },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSize(o.id)}
                  className={`rounded-xl border px-2 py-4 text-base font-bold ${size === o.id
                    ? "border-[#2743D6] bg-[#2743D6] text-white"
                    : "border-[#C9D3EA] bg-white text-[#0B1F4B] hover:border-[#1F4FD8]/60"
                    }`}
                >
                  {o.label}
                </button>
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

        {/* Safety and help */}
        <button
          type="button"
          className="flex items-center justify-between rounded-2xl border border-[#C9D3EA] bg-white p-4 text-left hover:bg-[#EAF0FF]"
        >
          <span className="text-base font-bold">Safety and help</span>
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#4B5563]" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" />
          </svg>
        </button>
      </div>

      {/* Bottom actions */}
      <div className="flex-none space-y-3 border-t border-[#C9D3EA] p-4">
        <button
          type="button"
          onClick={onExit}
          className="h-14 w-full rounded-2xl bg-[#0B1F4B] text-base font-bold text-white hover:bg-[#0B1F4B]/90"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onExit}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-[#C9D3EA] bg-white text-base font-bold hover:bg-[#EAF0FF]"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m0 0 6-6m-6 6 6 6" />
          </svg>
          Back
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toggle row                                                          */
/* ------------------------------------------------------------------ */

function ToggleRow({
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
  return (
    <div className={`flex items-center justify-between gap-3 p-4 ${divider ? "border-t border-[#EAF0FF]" : ""}`}>
      <span className="flex items-center gap-3">
        <span className="text-[#1F4FD8]">{icon}</span>
        <span className="text-base font-bold">{label}</span>
      </span>
      <span className="flex items-center gap-3">
        <span className="text-sm font-semibold text-[#4B5563]">{on ? "On" : "Off"}</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={onToggle}
          className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${on ? "bg-[#1F4FD8]" : "bg-[#94A3B8]"}`}
        >
          <span className={`h-5 w-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : "translate-x-0"}`} />
        </button>
      </span>
    </div>
  );
}

/* ---- icons ---- */
function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path d="M2 12c1.5-3.5 5.3-7 10-7s8.5 3.5 10 7c-1.5 3.5-5.3 7-10 7S3.5 15.5 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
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
