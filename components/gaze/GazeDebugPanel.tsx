"use client";

/**
 * Developer-only gaze readout. Hidden unless /emulator?gazeDebug=1 or
 * NEXT_PUBLIC_GAZE_DEBUG=1. Not part of the user-facing UI.
 */

import { useEffect, useState, useSyncExternalStore } from "react";
import { gazeConfig } from "@/lib/gaze/config";
import { useGaze } from "@/lib/gaze/GazeProvider";
import type { GazeSample } from "@/lib/gaze/types";

const noopSubscribe = () => () => {};
const readDebugFlag = () => gazeConfig.debug || new URLSearchParams(window.location.search).has("gazeDebug");

export default function GazeDebugPanel() {
  const enabled = useSyncExternalStore(noopSubscribe, readDebugFlag, () => false);
  const gaze = useGaze();
  const [sample, setSample] = useState<GazeSample | null>(null);

  useEffect(() => {
    if (!enabled || !gaze) return;
    let last = 0;
    return gaze.subscribeSample((s) => {
      const now = performance.now();
      if (now - last < 200) return; // ~5 Hz is plenty for a readout
      last = now;
      setSample(s);
    });
  }, [enabled, gaze]);

  if (!enabled || !gaze) return null;

  const fmt = (n: number | null) => (n === null ? "–" : n.toFixed(0));

  return (
    <div className="fixed bottom-3 right-3 z-[1001] w-72 rounded-lg bg-black/85 p-3 font-mono text-[11px] leading-relaxed text-green-300 shadow-xl">
      <div className="mb-1 font-bold text-white">gaze debug · {gazeConfig.provider}</div>
      <div>mode: {gaze.mode}</div>
      <div>
        status: {gaze.status?.connection ?? "–"} · camera {gaze.status?.camera ?? "–"} · calibrated{" "}
        {String(gaze.status?.calibrated ?? "–")} · acc {gaze.status?.accuracyPx ?? "–"}px
      </div>
      <div>calibration: {gaze.calibration.phase}</div>
      <div>
        sample: {sample ? `${fmt(sample.screenX)},${fmt(sample.screenY)} ${sample.tracking} fix=${String(sample.fixating)}` : "–"}
      </div>
      {gaze.notice && <div className="text-amber-300">notice: {gaze.notice.reason} ({gaze.notice.detail})</div>}
      <div className="mt-2 flex gap-2">
        <button className="rounded bg-green-700 px-2 py-0.5 text-white" onClick={() => void gaze.enableGaze()}>
          enable
        </button>
        <button className="rounded bg-neutral-600 px-2 py-0.5 text-white" onClick={gaze.disableGaze}>
          mouse
        </button>
        <button className="rounded bg-blue-700 px-2 py-0.5 text-white" onClick={gaze.startCalibration}>
          calibrate
        </button>
      </div>
    </div>
  );
}
