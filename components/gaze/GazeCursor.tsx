"use client";

/**
 * Gaze dot + ring, drawn inside the phone at the gaze position.
 * Moved by direct DOM updates (no React render per sample). Hidden whenever
 * there is no usable gaze point inside the phone.
 */

import { useEffect, useRef } from "react";
import type { PointerStore } from "@/lib/gaze/usePointerSource";

export default function GazeCursor({ store }: { store: PointerStore }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => {
      const g = store.gaze;
      if (!g) {
        el.dataset.visible = "false";
        return;
      }
      el.style.transform = `translate3d(${g.localX}px, ${g.localY}px, 0)`;
      el.dataset.visible = "true";
      el.dataset.fixating = g.fixating === false ? "false" : "true";
    };
    apply();
    return store.onGaze(apply);
  }, [store]);

  return (
    <div
      ref={ref}
      aria-hidden
      data-visible="false"
      className="group/gaze pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-150 will-change-transform data-[visible=true]:opacity-100"
    >
      {/* ring: tightens slightly while the eyes are fixating */}
      <div className="absolute -left-[18px] -top-[18px] h-9 w-9 rounded-full border-2 border-brand/80 bg-brand/10 shadow-[0_0_0_2px_rgba(255,255,255,0.7)] transition-transform duration-200 group-data-[fixating=true]/gaze:scale-90" />
      {/* dot */}
      <div className="absolute -left-[5px] -top-[5px] h-2.5 w-2.5 rounded-full bg-brand shadow-[0_0_0_2px_white]" />
    </div>
  );
}
