"use client";

/**
 * Phone pointer source: turns provider gaze samples into a point inside the
 * phone screen (or "absent"), with edge hysteresis, brief-loss tolerance and
 * a tracking-lost flag.
 *
 * Phase 2 covers the gaze half. Phase 3 adds the mouse half (override rule)
 * and the dwell controller that consumes this store.
 *
 * Per-sample position updates go through store.onGaze() (no React render);
 * coarse flags (inside / lost / active) go through usePointerFlags().
 */

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import { gazeConfig } from "./config";
import { screenToClient } from "./coords";
import { Emitter } from "./emitter";
import { useGaze } from "./GazeProvider";
import { OneEuro2D } from "./smoothing";
import type { Unsubscribe } from "./types";

/** A usable gaze point inside the phone screen. */
export interface PhoneGaze {
  /** Viewport (client) coordinates, for elementFromPoint. */
  clientX: number;
  clientY: number;
  /** Relative to the phone screen's top-left (inside the black bezel). */
  localX: number;
  localY: number;
  fixating: boolean | null;
}

export interface PointerFlags {
  /** Gaze mode is on and not blocked (calibration running / hold-off). */
  gazeActive: boolean;
  /** A usable gaze point is inside the phone right now. */
  gazeInside: boolean;
  /** No usable gaze for longer than trackingLostMs. */
  trackingLost: boolean;
}

const INITIAL_FLAGS: PointerFlags = { gazeActive: false, gazeInside: false, trackingLost: false };

export class PointerStore {
  private gazePoint: PhoneGaze | null = null;
  private gazeEmitter = new Emitter<PhoneGaze | null>();
  private flags: PointerFlags = INITIAL_FLAGS;
  private flagListeners = new Set<() => void>();

  get gaze(): PhoneGaze | null {
    return this.gazePoint;
  }

  onGaze(cb: (g: PhoneGaze | null) => void): Unsubscribe {
    return this.gazeEmitter.on(cb);
  }

  setGaze(g: PhoneGaze | null) {
    if (g === null && this.gazePoint === null) return;
    this.gazePoint = g;
    this.gazeEmitter.emit(g);
  }

  subscribeFlags = (cb: () => void): Unsubscribe => {
    this.flagListeners.add(cb);
    return () => {
      this.flagListeners.delete(cb);
    };
  };

  getFlags = (): PointerFlags => this.flags;

  setFlags(partial: Partial<PointerFlags>) {
    const next = { ...this.flags, ...partial };
    if (
      next.gazeActive === this.flags.gazeActive &&
      next.gazeInside === this.flags.gazeInside &&
      next.trackingLost === this.flags.trackingLost
    ) {
      return;
    }
    this.flags = next;
    for (const cb of [...this.flagListeners]) cb();
  }

  reset() {
    this.setGaze(null);
    this.setFlags(INITIAL_FLAGS);
  }
}

export const PointerContext = createContext<PointerStore | null>(null);

export function usePointerStore(): PointerStore | null {
  return useContext(PointerContext);
}

const serverFlags = () => INITIAL_FLAGS;
const noSubscribe = () => () => {};

export function usePointerFlags(store: PointerStore | null): PointerFlags {
  return useSyncExternalStore(store?.subscribeFlags ?? noSubscribe, store?.getFlags ?? serverFlags, serverFlags);
}

/** The phone's screen (padding box, inside the bezel) in viewport coordinates. */
export function phoneScreenRect(el: HTMLElement | null) {
  if (!el) return null;
  const b = el.getBoundingClientRect();
  const left = b.left + el.clientLeft;
  const top = b.top + el.clientTop;
  return { left, top, right: left + el.clientWidth, bottom: top + el.clientHeight };
}

export function usePointerSource(phoneRef: RefObject<HTMLElement | null>): PointerStore {
  const gaze = useGaze();
  const [store] = useState(() => new PointerStore());

  const mode = gaze?.mode;
  const subscribeSample = gaze?.subscribeSample;
  const calPhase = gaze?.calibration.phase;
  const calFinishedAt = gaze?.calibration.finishedAt ?? null;
  const calibrating = calPhase === "starting" || calPhase === "running";

  useEffect(() => {
    if (mode !== "gaze" || !subscribeSample) {
      store.reset();
      return;
    }

    const blockedUntil = calibrating
      ? Number.POSITIVE_INFINITY
      : calFinishedAt !== null
        ? calFinishedAt + gazeConfig.calibrationHoldOffMs
        : 0;
    const smoother = gazeConfig.smoothing === "oneEuro" ? new OneEuro2D(gazeConfig.oneEuroMinCutoff, gazeConfig.oneEuroBeta) : null;
    let lastGoodAt = performance.now();
    let inside = false;

    const unsubscribe = subscribeSample((s) => {
      if (s.t < blockedUntil) return;
      if (s.screenX === null || s.screenY === null || s.tracking !== "ok") return; // watchdog handles loss
      lastGoodAt = s.t;

      const c = screenToClient(s.screenX, s.screenY);
      const p = smoother ? smoother.filter(c.x, c.y, s.t) : c;
      const r = phoneScreenRect(phoneRef.current);
      if (!r) return;

      // Hysteresis: enter at the screen edge, leave only once clearly outside it.
      const pad = inside ? gazeConfig.edgeHysteresisPx : 0;
      inside = p.x >= r.left - pad && p.x <= r.right + pad && p.y >= r.top - pad && p.y <= r.bottom + pad;

      store.setGaze(
        inside ? { clientX: p.x, clientY: p.y, localX: p.x - r.left, localY: p.y - r.top, fixating: s.fixating } : null,
      );
      store.setFlags({ gazeActive: true, gazeInside: inside, trackingLost: false });
    });

    const watchdog = setInterval(() => {
      const now = performance.now();
      if (now < blockedUntil) {
        lastGoodAt = now;
        inside = false;
        store.setGaze(null);
        store.setFlags({ gazeActive: false, gazeInside: false, trackingLost: false });
        return;
      }
      const gap = now - lastGoodAt;
      if (gap > gazeConfig.lossToleranceMs) {
        // Beyond a blink: the point is gone (dot hides, dwell cancels).
        inside = false;
        smoother?.reset();
        store.setGaze(null);
        store.setFlags({ gazeInside: false });
      }
      store.setFlags({ gazeActive: true, trackingLost: gap > gazeConfig.trackingLostMs });
    }, 50);

    return () => {
      unsubscribe();
      clearInterval(watchdog);
      store.reset();
    };
  }, [mode, subscribeSample, calibrating, calFinishedAt, store, phoneRef]);

  // Hide the real cursor over the phone while a gaze point is inside it.
  useEffect(() => {
    const el = phoneRef.current;
    if (!el) return;
    const apply = () => {
      if (store.getFlags().gazeInside) el.dataset.gazeCursor = "hidden";
      else delete el.dataset.gazeCursor;
    };
    apply();
    const unsubscribe = store.subscribeFlags(apply);
    return () => {
      unsubscribe();
      delete el.dataset.gazeCursor;
    };
  }, [store, phoneRef]);

  return store;
}
