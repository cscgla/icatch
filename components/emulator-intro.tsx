"use client";

/**
 * Welcome shown on the first visit to /emulator (once per browser): explains the
 * pretend phone and points to the iCatch app, where eye control is turned on.
 * Continue (or Escape) closes it and marks it as seen.
 */

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

const SEEN_KEY = "icatch.emulator.introSeen";

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function getSeen() {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return true; // no storage: don't nag on every visit
  }
}
function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {}
  listeners.forEach((l) => l());
}

export default function EmulatorIntro() {
  // The server renders nothing; the browser shows the intro if it hasn't been seen.
  const seen = useSyncExternalStore(subscribe, getSeen, () => true);
  const open = !seen;
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    primaryRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") markSeen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="emulator-intro-title"
        aria-describedby="emulator-intro-desc"
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 text-ink shadow-2xl sm:p-8"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-brand">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
            <path d="M2 12c1.5-3.5 5.3-7 10-7s8.5 3.5 10 7c-1.5 3.5-5.3 7-10 7S3.5 15.5 2 12Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </div>

        <h2 id="emulator-intro-title" className="text-xl font-bold">
          Try iCatch on a pretend phone
        </h2>
        <p id="emulator-intro-desc" className="mt-1 text-sm text-slate-600">
          This page is an emulator: a pretend phone with the iCatch app on it. You can use it with
          your mouse or with your eyes.
        </p>

        <ul className="mt-5 space-y-3 text-sm leading-snug">
          <Point title="It's a practice phone.">
            Open apps, send a PayNow transfer or fill in a form, just like on a real phone. Nothing
            here is real: no money moves and nothing is sent.
          </Point>
          <Point title="Turn on eye control in the iCatch app.">
            Open the iCatch app on the phone. There you can turn eye control on, choose how long to
            hold, and recalibrate.
          </Point>
          <Point title="Eye control uses your camera.">
            iCatch uses your webcam to work out where you&rsquo;re looking on the screen. Your browser
            will ask for permission when you turn it on.
          </Point>
          <Point title="Nothing is recorded.">
            Camera images and where you look are never saved or sent anywhere. This browser only
            remembers your calibration settings, so you don&rsquo;t have to calibrate every time.
          </Point>
          <Point title="Look and hold to select.">
            When you turn it on, a short calibration comes first: follow the dots with your eyes.
            After that, a blue dot shows
            where you&rsquo;re looking. Keep looking at a button and a ring fills; when it&rsquo;s full,
            the button is pressed. Buttons that send money need a longer hold.
          </Point>
          <Point title="Your mouse still works.">
            You can click at any time. To stop using your eyes, turn eye control off in the iCatch
            app, or just leave this page.
          </Point>
        </ul>

        <div className="mt-7 flex sm:justify-end">
          <button
            ref={primaryRef}
            type="button"
            onClick={markSeen}
            className="w-full rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-brand-dark sm:w-auto"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
      <span>
        <strong>{title}</strong> {children}
      </span>
    </li>
  );
}
