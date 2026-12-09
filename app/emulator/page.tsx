"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useSuspendGazeCtl } from "@gazectl/web/react";
import Image from "next/image";
import Notch from "./notch";
import FormApp from "../../components/form-app";
import PayNowFlow from "../../components/payNowFlow";
import SocialMediaApp from "../../components/socialMediaApp";
import SettingsApp from "@/components/settings";
import GazeDebugPanel from "@/components/gaze/GazeDebugPanel";
import GazeNotice from "@/components/gaze/GazeNotice";
import GazeOptInModal from "@/components/gaze/GazeOptInModal";
import PhoneGazeLayer from "@/components/gaze/PhoneGazeLayer";
import { GazeProvider } from "@/lib/gaze/GazeProvider";
import { PointerContext, usePointerSource } from "@/lib/gaze/usePointerSource";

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
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function EmulatorPage() {
  // Gaze is scoped to /emulator: the provider mounts (and cleans up) with this page.
  // The site-wide Eye control from /settings (gazectl/web) steps aside while this page
  // is open, so there is never a second cursor or set of tiles; it comes back on leaving.
  useSuspendGazeCtl();
  return (
    <GazeProvider>
      <Emulator />
      <GazeOptInModal />
      <GazeNotice />
      <GazeDebugPanel />
    </GazeProvider>
  );
}

function Emulator() {
  // null = home screen; otherwise the id of the app open inside the phone.
  const [openApp, setOpenApp] = useState<AppId | null>(null);
  // The phone frame is the gaze boundary: gaze only ever acts inside its screen.
  const phoneRef = useRef<HTMLDivElement>(null);
  const pointer = usePointerSource(phoneRef);

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 p-4">
      <PointerContext.Provider value={pointer}>
        {/* Phone frame */}
        <div
          ref={phoneRef}
          data-phone-screen
          className="relative h-[760px] w-[380px] overflow-hidden rounded-[3rem] border-[10px] border-black bg-black shadow-2xl"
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
          <PhoneGazeLayer />
        </div>
      </PointerContext.Provider>
    </div>
  );
}
