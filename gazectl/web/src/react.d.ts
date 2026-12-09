import type { JSX } from "react";
import type { GazeState } from "./index";
export function GazeCtlToggle(props: { restore?: boolean; source?: "auto" | "camera" | "desktop"; dwell?: number;
  onChange?: (d: { state: GazeState; enabled: boolean }) => void; [k: string]: unknown }): JSX.Element;
export function useSuspendGazeCtl(): void;
export function useGazeCtl(): { state: GazeState; enabled: boolean; enable(o?: object): Promise<GazeState>; disable(): void };
