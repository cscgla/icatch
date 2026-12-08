"use client";

/**
 * SocialApp — the Liklok (social media) app, rendered inside the emulator
 * phone like FormApp / PayNowFlow:
 *   - fills its parent (h-full)
 *   - manages its screens with state (no page navigation)
 *   - reports "leave the app" via onExit()
 *
 * Screens:
 *   feed    -> post with Like / Comment / Share / Save + prev/next nav
 *   comment -> "Send a comment" phrase picker + hold-to-send
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import GazeRing from "./gaze-ring";

/* 👇 change this to your actual file in /public/images */
const POST_IMAGE = "/images/socialMedia.png";

const PHRASES = ["Love this", "Congratulations", "Thinking of you", "Haha", "Cancel"];

const HOLD_MS = 1500;

/* ------------------------------------------------------------------ */
/* Hover/hold dwell timer                                              */
/* ------------------------------------------------------------------ */

function useHold(onComplete: () => void, enabled: boolean, holdMs: number = HOLD_MS) {
  const [progress, setProgress] = useState(0);
  const raf = useRef<number | null>(null);

  const cancel = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    setProgress(0);
  }, []);

  const begin = useCallback(() => {
    if (!enabled || raf.current !== null) return;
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
  }, [enabled, holdMs, onComplete]);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  return { progress, begin, cancel };
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

/** A phrase row behaving like a radio: hover fills the ring, then selects. */
function GazeTarget({
  label,
  onSelect,
  selected = false,
  tone = "default",
}: {
  label: string;
  onSelect: () => void;
  selected?: boolean;
  tone?: "default" | "danger";
}) {
  const { progress, begin, cancel } = useHold(onSelect, true);
  const danger = tone === "danger";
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
      className={`flex w-full items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 text-left ${selected
        ? danger
          ? "border-[#B42318] ring-1 ring-[#B42318]"
          : "border-[#1F4FD8] ring-1 ring-[#1F4FD8]"
        : danger
          ? "border-[#C9D3EA] hover:border-[#B42318]"
          : "border-[#C9D3EA] hover:border-[#1F4FD8]/60"
        }`}
    >
      {/* radio indicator: filled dot when selected, else filling ring on hover */}
      {selected ? (
        <span
          aria-hidden
          className={`flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full border-2 ${danger ? "border-[#B42318]" : "border-[#1F4FD8]"
            }`}
        >
          <span className={`h-2.5 w-2.5 rounded-full ${danger ? "bg-[#B42318]" : "bg-[#1F4FD8]"}`} />
        </span>
      ) : (
        <GazeRing size={22} progress={progress} color={danger ? "#B42318" : "#1F4FD8"} track="#C9D3EA" strokeWidth={2.5} />
      )}
      <span className={`text-base font-bold ${danger ? "text-[#B42318]" : "text-[#0B1F4B]"}`}>{label}</span>
    </button>
  );
}


/** Dark bottom bar: hover fills the ring then fires (click also fires). */
function HoldBar({ label, seconds, onComplete }: { label: string; seconds: number; onComplete: () => void }) {
  const { progress, begin, cancel } = useHold(onComplete, true, seconds * 1000);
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
        onComplete();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="flex w-full touch-none select-none items-center justify-between rounded-2xl bg-[#0B1F4B] px-4 py-3.5 text-white transition-transform duration-150 hover:scale-105"
    >
      <span className="flex items-center gap-3">
        <GazeRing size={26} progress={progress} color="#fff" track="rgba(255,255,255,0.35)" strokeWidth={2.5} />
        <span className="text-base font-bold">{label}</span>
      </span>
      <span className="text-sm font-semibold text-slate-200">{seconds.toFixed(1)}s</span>
    </button>
  );
}

/** A side action (Like / Comment / Share / Save): hover fills then fires. */
function SideAction({
  label,
  icon,
  onAction,
  active = false,
  activeColor,
}: {
  label: string;
  icon: React.ReactNode;
  onAction: () => void;
  active?: boolean;
  activeColor?: string;
}) {
  const { progress, begin, cancel } = useHold(onAction, true);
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
        onAction();
      }}
      className="flex flex-col items-center gap-1"
    >
      <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md">
        {/* fill ring sits around the circle */}
        <span className="absolute inset-0 flex items-center justify-center">
          <GazeRing size={48} progress={progress} color="#1F4FD8" track="transparent" strokeWidth={3} />
        </span>
        <span className={activeColor ?? (active ? "text-[#1F4FD8]" : "text-[#0B1F4B]")}>{icon}</span>
      </span>
      <span className="rounded bg-white/90 px-1.5 text-xs font-semibold text-[#0B1F4B]">{label}</span>
    </button>
  );
}

/* ---- icons ---- */
const HeartIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-7-4.3-9.3-8.3C1 9.5 2.5 6 6 6c2 0 3.2 1.2 4 2.3C10.8 7.2 12 6 14 6c3.5 0 5 3.5 3.3 6.7C19 16.7 12 21 12 21Z" />
  </svg>
);
const CommentIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h16v11H9l-5 4V5Z" />
  </svg>
);
const ShareIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L8 8m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
  </svg>
);
const SaveIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 4h12v16l-6-4-6 4V4Z" />
  </svg>
);
const HeartFilledIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
    <path d="M12 21s-7-4.3-9.3-8.3C1 9.5 2.5 6 6 6c2 0 3.2 1.2 4 2.3C10.8 7.2 12 6 14 6c3.5 0 5 3.5 3.3 6.7C19 16.7 12 21 12 21Z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

export default function SocialMediaApp({ onExit }: { onExit: () => void }) {
  const [screen, setScreen] = useState<"feed" | "comment">("feed");
  const [picked, setPicked] = useState("Love this");
  const [liked, setLiked] = useState(false);

  /* ---------------- Wireframe 1: Send a comment ---------------- */
  if (screen === "comment") {
    return (
      <div className="flex h-full w-full flex-col bg-[#F4F7FF] text-[#0B1F4B]">
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
          {/* Post thumbnail */}
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-200">
            <Image src={POST_IMAGE} alt="Post" fill className="object-cover" />
          </div>

          <h1 className="text-2xl font-extrabold">Send a comment</h1>

          <div className="rounded-2xl bg-blue-50 p-3">
            <p className="mb-3 text-sm">
              <span className="font-bold text-[#1F4FD8]">iCATCH</span>{" "}
              <span className="text-slate-500">Look at a phrase to choose it</span>
            </p>
            <div className="space-y-2.5">
              {PHRASES.map((phrase) => (
                <GazeTarget
                  key={phrase}
                  label={phrase}
                  selected={phrase === picked}
                  tone={phrase === "Cancel" ? "danger" : "default"}
                  onSelect={() => {
                    if (phrase === "Cancel") {
                      setScreen("feed");
                    } else {
                      setPicked(phrase);
                    }
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Hold to send */}
        <div className="flex-none border-t border-[#C9D3EA] p-4">
          <HoldBar label="Hold to send" seconds={2.2} onComplete={() => setScreen("feed")} />
        </div>
      </div>
    );
  }

    /* ---------------- Wireframe 2: Feed post ---------------- */
  return (
    <div className="flex h-full w-full flex-col bg-[#F4F7FF] text-[#0B1F4B]">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {/* Previous post nav (hover-dwell, same style as next) */}
        <NextPost label="Look here for the previous post" onActivate={() => {}} />

        {/* Post card */}
        <div className="relative flex-none overflow-hidden rounded-2xl bg-slate-200">
          <div className="relative aspect-[9/16] w-full">
            <Image src={POST_IMAGE} alt="Post" fill className="object-cover" />

            {/* Account name (top-left) */}
            <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-white/95 py-1 pl-1 pr-3 shadow">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1F4B] text-[10px] font-bold text-white">
                NW
              </span>
              <span className="text-sm font-bold text-[#0B1F4B]">Nicholas Wong</span>
            </div>

            {/* Side actions */}
            <div className="absolute bottom-20 right-3 flex flex-col gap-4">
              <SideAction
                label="Like"
                icon={liked ? HeartFilledIcon : HeartIcon}
                active={liked}
                activeColor="text-red-600"
                onAction={() => setLiked((v) => !v)}
              />
              <SideAction label="Comment" icon={CommentIcon} onAction={() => setScreen("comment")} />
              <SideAction label="Share" icon={ShareIcon} onAction={() => {}} />
              <SideAction label="Save" icon={SaveIcon} onAction={() => {}} />
            </div>

            {/* Caption (bottom-left) */}
            <div className="absolute bottom-3 left-3 right-16 rounded-2xl bg-white/95 p-3 shadow">
              <p className="text-sm font-bold text-[#0B1F4B]">Lawrence Seow</p>
              <p className="text-sm text-[#4B5563]">Confuse, Concuss, Crystal Clear</p>
            </div>
          </div>
        </div>

        {/* Back + next post nav */}
        <div className="flex flex-none items-center gap-2">
          <BackButton onBack={onExit} />
          <div className="flex-1">
            <NextPost label="Look here for the next post" onActivate={() => {}} highlight />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Square back button: hover fills left→right in blue, then fires. */
function BackButton({ onBack }: { onBack: () => void }) {
  const { progress, begin, cancel } = useHold(onBack, true);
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
        onBack();
      }}
      aria-label="Back"
      className="relative flex h-12 w-12 flex-none items-center justify-center overflow-hidden rounded-2xl border border-[#C9D3EA] bg-white"
    >
      {/* left→right blue fill */}
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-[#1F4FD8]"
        style={{ width: `${progress * 100}%` }}
      />
      <svg
        viewBox="0 0 24 24"
        className={`relative h-5 w-5 ${progress > 0.5 ? "text-white" : "text-[#0B1F4B]"}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 6l-6 6 6 6" />
      </svg>
    </button>
  );
}

/** A nav bar ("previous"/"next"): hover fills the ring then fires. */
function NextPost({
  label,
  onActivate,
  highlight = false,
}: {
  label: string;
  onActivate: () => void;
  highlight?: boolean;
}) {
  const { progress, begin, cancel } = useHold(onActivate, true);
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
      className={`flex h-12 w-full items-center justify-center gap-3 rounded-2xl border bg-white text-sm font-bold text-[#0B1F4B] hover:bg-[#EAF0FF] ${
        highlight ? "border-[#1F4FD8]" : "border-[#C9D3EA]"
      }`}
    >
      <GazeRing size={22} progress={progress} color="#1F4FD8" track="#C9D3EA" strokeWidth={2.5} />
      {label}
    </button>
  );
}