export type GazeState = "off" | "starting" | "calibrating" | "on" | "paused" | "reconnecting" | "error";
/** The gaze menu's tiles (Back, Reading mode, Forward, Top of page, End of page, Show/hide
 *  scroll arrows, Slower, Faster, Recalibrate, Talk, Practice, Controls, Call for help, Pause,
 *  Turn off, Close menu). */
export type MenuId = "back" | "reading" | "forward" | "top" | "end" | "arrows" | "slower" | "faster"
  | "recalibrate" | "talk" | "practice" | "controls" | "help" | "pause" | "off" | "close";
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
  /** An element to hold the Pause, Menu and ▲ ▼ tiles, in that order, instead of fixed at
   *  the screen edge (default null). The element lays them out: each fills its grid or flex
   *  cell. Set it before enable(); the tiles leave it again on disable(). */
  controls?: HTMLElement | null;
  /** The menu tiles to show, by id (default null: all of them). */
  menu?: MenuId[] | null;
  /** Run the tracker in a Web Worker (default true) loaded from workerPath
   *  (default "/gazectl/gazectl-worker.js", copied there by copy-assets). */
  worker?: boolean; workerPath?: string;
  /** Interface language: "en" | "zh" | "ms" | "ta" (default: <html lang>, then the browser). */
  lang?: "en" | "zh" | "ms" | "ta" | string;
  /** Where opt-in anonymous accuracy numbers go. Nothing is sent unless this is set AND the
   *  user ticked "Share anonymous accuracy numbers" (off by default). See docs/PRIVACY.md. */
  metricsUrl?: string | null;
  /** Tired eyes: selection slows by 0.3 s and a break is suggested (default true). */
  fatigue?: boolean;
  /** "Call for help" tile in the gaze menu (default true). */
  emergency?: boolean;
  /** After the first calibration: accuracy grade and a 3-target practice (default true). */
  tutorial?: boolean;
  /** "pursuit" (default): follow a moving star for 20 s. "dots": 12 dots, about 18 s. */
  calibration?: "pursuit" | "dots";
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
  /** Opens the gaze keyboard for a text field (also opens by itself when one is selected). */
  openKeyboard(input: HTMLInputElement | HTMLTextAreaElement): void;
  on(e: "state", f: (s: StateEvent) => void): () => void;
  on(e: "gaze", f: (g: { x: number; y: number; fixation: boolean } | null) => void): () => void;
  on(e: "select", f: (s: { element: Element; label: string }) => void): () => void;
  /** The user chose "Call for help" (and confirmed). Notify a caregiver your own way. */
  on(e: "emergency", f: (e: { time: number }) => void): () => void;
  /** Shows the help alert (as if chosen from the menu). */
  emergency(): void;
  /** Accuracy grade and a 3-target practice (also in the menu as Practice). */
  practice(): void;
  /** Talk (AAC): phrase boards that speak, Quick, Yes / No, Said before. */
  openTalk(page?: string): void;
}
export const GazeCtl: GazeCtlApi;
/** Caregiver view data, kept on this device: use per day and accuracy per calibration. */
export function stats(): { days: Record<string, { selections: number; minutes: number; help: number }>; cal: Array<{ t: number; px: number }> };
/** Settings as a short code ("GZ1-…") a caregiver can send by any messenger. */
export function exportSettings(): string;
/** Applies a code from exportSettings(); returns the setting names applied. */
export function importSettings(code: string): string[];
/** This package's version. */
export const VERSION: string;
/** [eye movement, what happens] rows, as shown on the Controls page. */
export const CONTROLS: Array<[string, string]>;
/** Every menu tile id, in menu order. */
export const MENU_IDS: MenuId[];
export class GazeCtlToggle extends HTMLElement { toggle(): Promise<void> }
export function collectTargets(root?: ParentNode): Array<{ el: Element; x: number; y: number; w: number; h: number; label: string; risky: boolean }>;
