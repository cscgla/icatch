// React wrapper: <GazeCtlToggle restore onChange={...}/> and useGazeCtl() for the state.
// React is a peer dependency, passed in by the bundler's import; nothing else needed.
import { createElement, useEffect, useRef, useState } from "react";
import { GazeCtl } from "./gazectl.js";
import "./toggle.js";

export function GazeCtlToggle({ restore = true, source, dwell, onChange, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const h = (e) => onChange?.(e.detail);
    el?.addEventListener("change", h);
    return () => el?.removeEventListener("change", h);
  }, [onChange]);
  return createElement("gazectl-toggle", { ref, restore: restore ? "" : undefined, source, dwell, ...rest });
}

/** Mount on a page that has its own eye control (e.g. a gaze emulator): turns GazeCtl
 *  off while the page is open - no second cursor, tiles or camera - and turns it back on
 *  when the user leaves, if they had it on. The saved on/off choice is not changed. */
export function useSuspendGazeCtl() {
  useEffect(() => {
    if (!GazeCtl.isEnabled()) return;
    GazeCtl.disable({ keepPreference: true });
    return () => { GazeCtl.enable().catch(() => {}); };
  }, []);
}

export function useGazeCtl() {
  const [s, set] = useState({ state: GazeCtl.state });
  useEffect(() => GazeCtl.on("state", set), []);
  return { ...s, enabled: s.state !== "off" && s.state !== "error", enable: (o) => GazeCtl.enable(o), disable: () => GazeCtl.disable() };
}
