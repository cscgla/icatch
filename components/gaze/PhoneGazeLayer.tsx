"use client";

/**
 * Overlay inside the phone frame (clipped by its rounded overflow-hidden):
 * the gaze cursor and the subtle "tracking lost" indicator. Never intercepts
 * pointer events.
 */

import { usePointerFlags, usePointerStore } from "@/lib/gaze/usePointerSource";
import GazeCursor from "./GazeCursor";

export default function PhoneGazeLayer() {
  const store = usePointerStore();
  const flags = usePointerFlags(store);
  if (!store) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[60]">
      <GazeCursor store={store} />

      {flags.gazeActive && flags.trackingLost && (
        <div
          role="status"
          className="absolute left-1/2 top-12 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink/75 px-3 py-1.5 text-[11px] font-medium text-white shadow-md backdrop-blur-sm"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" d="M3 3l18 18" />
            <path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.3 2.4-2.6 3.7M6.6 6.6C4.4 8 2.8 10.2 2 12c1 2.5 5 7 10 7 1.9 0 3.6-.6 5-1.5" />
          </svg>
          Tracking lost · look at the screen
        </div>
      )}
    </div>
  );
}
