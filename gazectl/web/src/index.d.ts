export type GazeState = "off" | "starting" | "calibrating" | "on" | "paused" | "reconnecting" | "error";
export interface StateEvent { state: GazeState; source: "camera" | "desktop" | null; error?: string; accuracyPx?: number }
export interface GazeOptions {
  /** "auto": the gazectl desktop app's stream if it is running, else this camera. */
  source?: "auto" | "camera" | "desktop";
  /** Seconds of looking that selects (risky buttons such as Pay/Delete take twice as long). */
  dwell?: number;
  wasmPath?: string; modelPath?: string; streamUrl?: string; dots?: number;
  /** BlazeGaze eye model in the browser (default true; falls back to landmarks only). */
  eyeModel?: boolean; eyeModelPath?: string;
  /** Confirm tile for Pay/Send/Delete (default true), "Which one?" picker for crowded links
   *  (true), gaze keyboard for text fields (true), reading mode (false), spoken feedback (false). */
  confirmRisky?: boolean; picker?: boolean; keyboard?: boolean; reading?: boolean; speak?: boolean;
  /** Show the ▲ ▼ scroll tiles at the right edge (default true). */
  scrollStrip?: boolean;
}
export interface GazeCtlApi {
  readonly state: GazeState;
  readonly preferred: boolean;
  configure(o: GazeOptions): this;
  enable(o?: GazeOptions): Promise<GazeState>;
  disable(o?: { keepPreference?: boolean }): void;
  isEnabled(): boolean;
  pause(): void; resume(): void;
  /** Opens the gaze menu ("main") or the list of what each eye movement does ("controls"). */
  openMenu(page?: "main" | "controls"): void;
  closeMenu(): void;
  /** Scroll the area under the last reading point (or the page): -1 up, 1 down. */
  scroll(dir: -1 | 1): void;
  calibrate(): Promise<void>;
  forgetCalibration(): void;
  on(e: "state", f: (s: StateEvent) => void): () => void;
  on(e: "gaze", f: (g: { x: number; y: number; fixation: boolean } | null) => void): () => void;
  on(e: "select", f: (s: { element: Element; label: string }) => void): () => void;
}
export const GazeCtl: GazeCtlApi;
/** [eye movement, what happens] rows, as shown on the Controls page. */
export const CONTROLS: Array<[string, string]>;
export class GazeCtlToggle extends HTMLElement { toggle(): Promise<void> }
export function collectTargets(root?: ParentNode): Array<{ el: Element; x: number; y: number; w: number; h: number; label: string; risky: boolean }>;
