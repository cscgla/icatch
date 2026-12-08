"use client";

// Caregiver hero card: an animated "Set up together" checklist.
// Each step's ring fills over a 2.2s dwell (the same as Safe Pay Hold), turns
// into a tick, then the next step starts. Once all four are ticked it holds,
// resets and loops. With reduced motion it shows one still frame instead.

import { useEffect, useState, type CSSProperties } from "react";
import GazeRing from "@/components/gaze-ring";

const steps = [
  "Phone on a stand at eye level",
  "Calibrate together",
  "Adjust dwell and target size",
  "Try a first task together",
];

const TICK_HOLD_MS = 700; // tick draws in, then a short beat before the next row
const ALL_DONE_HOLD_MS = 2000; // all four ticked, before the loop restarts
const RING_CIRCUMFERENCE = 2 * Math.PI * 11;

type StepState = "done" | "now" | "next";

const rowStyles: Record<StepState, string> = {
  done: "bg-[#eef2fb] p-3 md:px-3 md:py-5",
  now: "border-2 border-brand p-2.5 md:px-2.5 md:py-[18px]",
  next: "border border-[#c3cde0] p-[11px] text-slate-600 md:px-[11px] md:py-[19px]",
};

const statePrefix: Record<StepState, string> = { done: "Done: ", now: "Now: ", next: "Next: " };

const iconClass = "h-6 w-6 shrink-0 md:h-7 md:w-7";

function Tick({ animate }: { animate: boolean }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      className={`${iconClass} ${animate ? "animate-[tick-pop_250ms_ease-out]" : ""}`}
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="14" fill="#1d4ed8" />
      <path
        d="M8 14.5l4 4 8-8.5"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeDasharray={animate ? 20 : undefined}
        strokeDashoffset={animate ? 20 : undefined}
        className={animate ? "animate-[tick-draw_350ms_ease-out_100ms_forwards]" : undefined}
      />
    </svg>
  );
}

function FillingRing({ onDone }: { onDone: () => void }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className={iconClass} aria-hidden="true">
      <circle cx="14" cy="14" r="11" stroke="#d6e0f8" strokeWidth="4" />
      <circle
        cx="14"
        cy="14"
        r="11"
        stroke="#1d4ed8"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={RING_CIRCUMFERENCE}
        strokeDashoffset={RING_CIRCUMFERENCE}
        transform="rotate(-90 14 14)"
        style={{ "--ring-c": RING_CIRCUMFERENCE } as CSSProperties}
        className="animate-[ring-fill_2.2s_linear_forwards]"
        onAnimationEnd={onDone}
      />
    </svg>
  );
}

export default function SetupChecklistCard() {
  const [active, setActive] = useState(0); // row now filling; steps.length = all ticked
  const [phase, setPhase] = useState<"fill" | "tick">("fill");
  const [cycle, setCycle] = useState(0); // remounts the rings on each loop
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // After a tick has drawn in, move on to the next row.
  useEffect(() => {
    if (reducedMotion || phase !== "tick") return;
    const t = setTimeout(() => {
      setActive((a) => a + 1);
      setPhase("fill");
    }, TICK_HOLD_MS);
    return () => clearTimeout(t);
  }, [phase, reducedMotion]);

  // All four ticked: hold, then start again from empty circles.
  useEffect(() => {
    if (reducedMotion || active < steps.length) return;
    const t = setTimeout(() => {
      setActive(0);
      setCycle((c) => c + 1);
    }, ALL_DONE_HOLD_MS);
    return () => clearTimeout(t);
  }, [active, reducedMotion]);

  function stateOf(i: number): StepState {
    if (reducedMotion) return i < 2 ? "done" : i === 2 ? "now" : "next";
    if (i < active) return "done";
    if (i === active) return phase === "fill" ? "now" : "done";
    return "next";
  }

  return (
    <div className="flex w-[310px] max-w-[calc(100%-32px)] flex-col gap-2 rounded-3xl bg-white p-4 text-sm font-bold text-ink md:mb-6 md:mr-[6%] md:w-[340px] md:max-w-none md:gap-3 md:rounded-[44px] md:border-[10px] md:border-[#0d1224] md:px-4 md:py-8 md:text-[15px]">
      <p className="text-[17px] font-extrabold md:px-1 md:pb-2 md:text-xl">Set up together</p>
      <ul className="flex flex-col gap-2 md:gap-3">
        {steps.map((label, i) => {
          const state = stateOf(i);
          const justTicked = !reducedMotion && i === active && phase === "tick";
          return (
            <li
              key={label}
              className={`flex items-center gap-3 rounded-xl transition-colors duration-300 md:rounded-2xl ${rowStyles[state]}`}
            >
              {state === "done" ? (
                <Tick key={`${cycle}-tick`} animate={justTicked} />
              ) : state === "now" && !reducedMotion ? (
                <FillingRing key={`${cycle}-fill`} onDone={() => setPhase("tick")} />
              ) : (
                <GazeRing
                  size={28}
                  radius={11}
                  strokeWidth={4}
                  progress={state === "now" ? 0.58 : 0}
                  track={state === "now" ? "#d6e0f8" : "#c3cde0"}
                  className={iconClass}
                />
              )}
              <span>
                <span className="sr-only">{statePrefix[state]}</span>
                {label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
