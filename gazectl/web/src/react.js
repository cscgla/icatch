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

export function useGazeCtl() {
  const [s, set] = useState({ state: GazeCtl.state });
  useEffect(() => GazeCtl.on("state", set), []);
  return { ...s, enabled: s.state !== "off" && s.state !== "error", enable: (o) => GazeCtl.enable(o), disable: () => GazeCtl.disable() };
}
