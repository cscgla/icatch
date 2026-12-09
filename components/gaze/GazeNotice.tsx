"use client";

/** Small dismissible notice explaining why eye gaze is off (never shown when the user simply chose the mouse). */

import { useGaze } from "@/lib/gaze/GazeProvider";

export default function GazeNotice() {
  const gaze = useGaze();
  const notice = gaze?.notice;
  if (!gaze || !notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-[900] flex w-[min(92vw,30rem)] -translate-x-1/2 items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-lg"
    >
      <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" fill="none" stroke="currentColor" strokeWidth={2}>
        <circle cx="12" cy="12" r="9" />
        <path strokeLinecap="round" d="M12 8v5M12 16.5v.01" />
      </svg>
      <p className="flex-1 leading-snug" title={notice.detail}>
        {notice.message}
      </p>
      <button
        type="button"
        onClick={gaze.dismissNotice}
        aria-label="Dismiss"
        className="-mr-1 -mt-0.5 rounded-full p-1 text-amber-800 hover:bg-amber-100"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  );
}
