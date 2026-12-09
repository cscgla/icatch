"use client";

/**
 * Opt-in prompt shown on every visit to /emulator, before gaze is activated.
 * Plain mouse-clickable buttons (no dwell). Escape = Keep Using Mouse.
 */

import { useEffect, useRef } from "react";
import { useGaze } from "@/lib/gaze/GazeProvider";

export default function GazeOptInModal() {
  const gaze = useGaze();
  const primaryRef = useRef<HTMLButtonElement>(null);
  const mode = gaze?.mode;
  const open = mode === "undecided" || mode === "connecting";
  const chooseMouse = gaze?.chooseMouse;

  useEffect(() => {
    if (mode === "undecided") primaryRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    if (!open || !chooseMouse) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") chooseMouse();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, chooseMouse]);

  if (!gaze || !open) return null;
  const connecting = mode === "connecting";
  const app = gaze.providerLabel;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gaze-optin-title"
        className="w-full max-w-lg rounded-3xl bg-white p-6 text-ink shadow-2xl sm:p-8"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-brand">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M2 12c1.5-3.5 5.3-7 10-7s8.5 3.5 10 7c-1.5 3.5-5.3 7-10 7S3.5 15.5 2 12Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </div>

        <h2 id="gaze-optin-title" className="text-xl font-bold">
          Control the phone with your eyes?
        </h2>
        <p className="mt-1 text-sm text-slate-600">You can switch eye gaze on for this visit, or keep using the mouse.</p>

        <ul className="mt-5 space-y-3 text-sm leading-snug">
          <li className="flex gap-3">
            <Bullet />
            <span>
              <strong>Inside the phone only.</strong> Eye gaze replaces the mouse pointer inside the phone. Look at a
              button and keep looking to select it, just like hovering with the mouse. A blue dot shows where you are
              looking.
            </span>
          </li>
          <li className="flex gap-3">
            <Bullet />
            <span>
              <strong>Your mouse still works.</strong> Outside the phone the mouse works normally. If you move the
              mouse inside the phone, the mouse takes over until it leaves the phone again.
            </span>
          </li>
          <li className="flex gap-3">
            <Bullet />
            {gaze.providerUsesWebcam ? (
              <span>
                <strong>Your webcam is used by {app}</strong>, the eye-tracking app running on this computer. Camera
                images are processed on this computer by {app}. This page never opens your webcam; it only receives
                where you are looking on the screen.
              </span>
            ) : (
              <span>
                <strong>No webcam is used.</strong> This build uses {app} for testing.
              </span>
            )}
          </li>
          <li className="flex gap-3">
            <Bullet />
            <span>
              <strong>Going back to the mouse:</strong> open the iCatch app in the phone and turn eye gaze off, or
              reload this page and choose &ldquo;Keep Using Mouse&rdquo;. If the eye-tracking app or the camera
              isn&rsquo;t available, the page goes back to the mouse by itself.
            </span>
          </li>
        </ul>

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {connecting ? (
            <>
              <button
                type="button"
                onClick={gaze.chooseMouse}
                className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-haze"
              >
                Cancel and use the mouse
              </button>
              <div className="flex items-center justify-center gap-2 rounded-full bg-mist px-5 py-2.5 text-sm font-semibold text-brand">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                Connecting to {app}…
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={gaze.chooseMouse}
                className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-haze"
              >
                Keep Using Mouse
              </button>
              <button
                ref={primaryRef}
                type="button"
                onClick={() => void gaze.enableGaze()}
                className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-brand-dark"
              >
                Enable Eye Gaze
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Bullet() {
  return <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />;
}
