export type GazeState = "off" | "starting" | "calibrating" | "on" | "paused" | "error";
export interface StateEvent { state: GazeState; source: "camera" | "desktop" | null; error?: string; accuracyPx?: number }
export interface GazeOptions {
  /** "auto": the gazectl desktop app's stream if it is running, else this camera. */
  source?: "auto" | "camera" | "desktop";
  /** Seconds of looking that selects (risky buttons such as Pay/Delete take twice as long). */
  dwell?: number;
  wasmPath?: string; modelPath?: string; streamUrl?: string; dots?: number;
  /** Show the ▲ ▼ scroll tiles at the right edge (default true). */
  scrollStrip?: boolean;
}
export interface GazeCtlApi {
  readonly state: GazeState;
  readonly preferred: boolean;
  configure(o: GazeOptions): this;
  enable(o?: GazeOptions): Promise<GazeState>;
  disable(): void;
  isEnabled(): boolean;
  pause(): void; resume(): void;
  /** Scroll the area under the last reading point (or the page): -1 up, 1 down. */
  scroll(dir: -1 | 1): void;
  calibrate(): Promise<void>;
  forgetCalibration(): void;
  on(e: "state", f: (s: StateEvent) => void): () => void;
  on(e: "gaze", f: (g: { x: number; y: number; fixation: boolean } | null) => void): () => void;
  on(e: "select", f: (s: { element: Element; label: string }) => void): () => void;
}
export const GazeCtl: GazeCtlApi;
export class GazeCtlToggle extends HTMLElement { toggle(): Promise<void> }
export function collectTargets(root?: ParentNode): Array<{ el: Element; x: number; y: number; w: number; h: number; label: string; risky: boolean }>;
