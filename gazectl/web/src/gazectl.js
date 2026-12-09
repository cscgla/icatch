// GazeCtl for web apps: eye control a user turns on or off from the page, like
// Windows Settings > Eye control. Camera frames are processed in this tab only
// (MediaPipe FaceLandmarker in WebAssembly) and never leave the browser.
//
//   import { GazeCtl } from "@gazectl/web";
//   GazeCtl.on("state", s => ...);  await GazeCtl.enable();  GazeCtl.disable();
//
// Or with no camera work in the page: source "desktop" uses the gazectl desktop app's
// local gaze stream (ws://127.0.0.1:8766/gaze), already calibrated there.
import { t, t as tr, t as t_, setLang, getLang } from "./i18n.js";
import { report } from "./metrics.js";
import * as care from "./caregiver.js";
import * as aac from "./aac.js";

// Users who asked their system for less motion get instant scrolls instead of smooth ones.
const smooth = () => (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
import { Predictor, KEY_GROUPS, ReadingScroller, crowded } from "./parity.js";
import { features, Calibration, grid, Median, Fixation, snap, Dwell, RISKY, screenToViewport, OnlineCorrection, PersonalHead, median, FatigueMonitor } from "./core.js";

const CANCELLED = new Error("cancelled");
export const VERSION = "0.7.0";
export { stats, exportSettings, importSettings } from "./caregiver.js";
const PREF = "gazectl.enabled", CAL = "gazectl.calibration", SRC = "gazectl.source", LEARN = "gazectl.learned";
// The eye model runs at most 10 times a second: the desktop measured no accuracy loss
// against every frame, and it keeps a laptop's fan quiet.
const EYE_HZ = 10;
const SELECTOR = [
  "a[href]", "button", "input:not([type=hidden])", "select", "textarea", "summary",
  "[role=button]", "[role=link]", "[role=tab]", "[role=menuitem]", "[role=option]", "[role=checkbox]",
  "[role=switch]", "[contenteditable=true]", "[onclick]", "[tabindex]:not([tabindex='-1'])", "[data-gaze-click]",
].join(",");
const DEFAULTS = {
  source: "auto",               // "auto" (desktop stream if running, else camera) | "camera" | "desktop"
  dwell: 1.0,                   // seconds
  wasmPath: "/gazectl/wasm",    // self-hosted @mediapipe/tasks-vision wasm folder
  modelPath: "/gazectl/face_landmarker.task",
  eyeModel: true,               // BlazeGaze eye model (assets/blazegaze.onnx + ort/ from copy-assets)
  eyeModelPath: "/gazectl",
  streamUrl: "ws://127.0.0.1:8766/gaze",
  dots: 12,
  scrollStrip: true,            // the ▲ ▼ tiles at the right edge
  controls: null,               // an element to hold Pause, Menu and ▲ ▼ (instead of fixed at the screen edge)
  menu: null,                   // ids of the menu tiles to show (MENU_IDS); null = all
  // Desktop features on the web, each measured with tools/sim.mjs (docs/IMPROVEMENTS.md):
  confirmRisky: true,           // Pay/Send/Delete... ask Confirm / Cancel (false pays 0.73 -> 0 /min)
  picker: true,                 // links too close together: "Which one?" big tiles (right 16% -> 70%)
  keyboard: true,               // gaze keyboard for text fields (one-step groups + prediction)
  reading: false,               // reading mode: scrolls when you read at the bottom (menu toggles it)
  speak: false,                 // say what was selected (speechSynthesis)
  worker: true,                 // run the tracker in a Web Worker (falls back to this thread)
  workerPath: "/gazectl/gazectl-worker.js",
  fatigue: true,
  emergency: true,
  tutorial: true,
  calibration: "pursuit",       // "pursuit": follow a moving star for 20 s; "dots": 12 dots (18 s)               // after the first calibration: accuracy grade + a 3-target practice              // "Call for help" menu tile: loud alert on screen + speech, and an "emergency" event                // tired eyes: slower selection + suggest a break (core.js FatigueMonitor)
  metricsUrl: null,             // opt-in anonymous accuracy numbers (src/metrics.js); also needs the user's consent
  lang: null,                   // "en" | "zh" | "ms" | "ta"; default: the page's <html lang>, else the browser's
};

/** Every eye movement and what the web version does with it, exactly as implemented
 *  here. Shown in the menu's Controls page and in the settings toggle. */
export const CONTROLS = [
  ["Look at a button or link and hold", "The ring fills (1 s), then it is clicked. A text box opens the gaze keyboard."],
  ["Look at Pay, Send, Delete, Buy…", "Asks first: look at Confirm to go ahead, or Cancel."],
  ["Look at small links close together", "“Which one?” shows them as big tiles; look at the one you want."],
  ["Look away before the ring is full", "Nothing is clicked; the ring starts again next time."],
  ["Eyes jump across the screen", "The ring waits: it only fills while your eyes rest."],
  ["Blink", "Ignored: the cursor stays where it was."],
  ["Look at ▼ or ▲ (right edge)", "Scrolls down or up; keeps scrolling every 0.4 s while you look."],
  ["Look at Menu (top right)", "Opens this menu: back, forward, top, bottom, reading mode, slower, faster, recalibrate…"],
  ["Look at Pause eye control", "Nothing reacts to your eyes until you look at Resume."],
  ["Face not seen (left the camera)", "Nothing can be clicked until your face is back."],
  ["Press Esc three times (keyboard)", "Turns eye control off at once and releases the camera."],
];

/** The menu's tiles, in order: the ids option `menu` takes. */
export const MENU_IDS = ["back", "reading", "forward", "top", "end", "arrows", "slower", "faster", "recalibrate", "talk", "practice", "controls", "help", "pause", "off", "close"];

class Emitter {
  constructor() { this.h = {}; }
  on(e, f) { (this.h[e] ??= new Set()).add(f); return () => this.h[e].delete(f); }
  emit(e, v) { for (const f of this.h[e] ?? []) try { f(v); } catch (err) { console.error(err); } }
}

/** Clickable, visible, not-covered elements in viewport px (from the extension's scan). */
export function collectTargets(root = document) {
  const out = [], vw = innerWidth, vh = innerHeight;
  for (const el of root.querySelectorAll(SELECTOR)) {
    if (el.closest("[data-gazectl-ui]") || el.disabled) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw) continue;
    const cx = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
    const top = document.elementFromPoint(cx, cy);
    // hidden under a modal, or under GazeCtl's own tiles (Pause, Menu, scroll arrows): there
    // our tile must win, or looking at Menu could click the page button beneath it instead
    if (top && top !== el && !el.contains(top) && !top.contains(el)) continue;
    const label = (el.getAttribute("aria-label") || el.innerText || el.value || el.title || "").trim().slice(0, 80);
    // data-gaze-risky marks an action the word list misses (e.g. "Transfer"); ="false" opts out
    const mark = el.getAttribute("data-gaze-risky");
    const riskyLabel = mark != null ? mark !== "false" : RISKY.test(label) && label.split(/\s+/).length <= 4;
    // with confirmRisky the Confirm tile is the guard, so the look itself is a normal one
    out.push({ id: el, el, x: r.left, y: r.top, w: r.width, h: r.height, label, riskyLabel, risky: riskyLabel && !GazeCtl.opts.confirmRisky });
    if (out.length >= 400) break;
  }
  return out;
}

/** Nearest element that scrolls vertically under point p (ignoring our own UI). */
function scrollerAt(p) {
  if (!p) return null;
  for (const top of document.elementsFromPoint(p.x, p.y)) {
    if (top.closest("[data-gazectl-ui]")) continue;
    for (let el = top; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 4) return el;
    }
    return null;
  }
  return null;
}

class GazeCtlImpl extends Emitter {
  constructor() {
    super();
    this.opts = { ...DEFAULTS };
    this.state = "off";
    this.source = null;
    this.cal = null;
    this.targets = [];
    this.snapped = null;
    this.escs = [];
    this._onKey = (e) => this._key(e);
    // Back from another tab or window: what the eyes did elsewhere must not finish a dwell here.
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") { this.dwell?.reset(); this.fix?.reset(); this.snapped = null; }
    });
  }

  configure(o) { Object.assign(this.opts, o); return this; }
  isEnabled() { return this.state !== "off" && this.state !== "error"; }
  /** The user's saved choice (from the toggle); a page may call enable() on load when true. */
  get preferred() { try { return localStorage.getItem(PREF) === "1"; } catch { return false; } }
  get calibration() { return this.cal; }

  _set(s, detail) {
    this.state = s;
    // minutes of use, for the caregiver view (only counted while eye control is on)
    if (s === "on" && !this._minT) this._minT = setInterval(() => this.state === "on" && care.count("minutes"), 60000);
    if (s === "off" || s === "error") { clearInterval(this._minT); this._minT = null; }
    this.emit("state", { state: s, source: this.source, ...detail });
  }

  /** Throws when disable() (or a newer enable()) ran while we awaited: every await in the
   *  start-up checks this, so a user who turns it off during start-up never ends up with
   *  the camera running behind an "off" switch. */
  _check(gen) { if (gen !== this._gen) throw CANCELLED; }

  async enable(opts = {}) {
    if (this.isEnabled()) return this.state;
    this.configure(opts);
    setLang(this.opts.lang || document.documentElement.lang || navigator.language);
    const gen = (this._gen = (this._gen || 0) + 1);
    this._set("starting");
    // the Esc x3 off switch works from the first moment, also while the tracker loads
    addEventListener("keydown", this._onKey, true);
    try {
      let src = this.opts.source;
      if (src === "auto") src = (await this._tryStream(700)) ? "desktop" : "camera";
      else if (src === "desktop" && !(await this._tryStream(1500))) throw new Error("The gazectl desktop app's gaze stream is not running (turn on \"Gaze stream for web apps\" there).");
      this._check(gen);
      this.source = src;
      this._ui();
      if (this.opts.reading) this._setReading(true);
      if (src === "camera") await this._startCamera(gen);
      this._check(gen);
      try { localStorage.setItem(PREF, "1"); localStorage.setItem(SRC, src); } catch {}
      this._scan = setInterval(() => { if (!this.menuEl) this.targets = collectTargets(); }, 500);   // a panel covers the page: keep the last scan
      this.targets = collectTargets();
      if (src === "camera" && !this.cal) await this.calibrate();
      else this._set("on");
    } catch (e) {
      // Cancelled, or failed after a newer disable()/enable() took over: disable() already
      // released this start-up's camera and UI, and a newer enable() (React's dev double
      // effect, quick off/on) now owns the shared fields, so tear down only if nothing does.
      if (e === CANCELLED || gen !== this._gen) { if (this.state === "off") this._teardown(); return this.state; }
      this._teardown();
      this._set("error", { error: e.message || String(e) });
      throw e;
    }
    return this.state;
  }

  /** keepPreference: turn off for now without changing the user's saved choice (used
   *  while another eye-control system owns the page, see suspendGazeCtl in react.js). */
  disable({ keepPreference = false } = {}) {
    this._gen = (this._gen || 0) + 1;
    this._teardown();
    if (!keepPreference) try { localStorage.setItem(PREF, "0"); } catch {}
    this._set("off");
  }

  pause() { if (this.state === "on") { this._set("paused"); this.dwell.reset(); this._draw(); } }
  resume() { if (this.state === "paused") this._set("on"); }

  // ---------------------------------------------------------- sources
  _tryStream(timeoutMs) {
    return new Promise((resolve) => {
      let ws;
      try { ws = new WebSocket(this.opts.streamUrl); } catch { return resolve(false); }
      const done = (ok) => { clearTimeout(timer); if (!ok) { try { ws.close(); } catch {} } resolve(ok); };
      const timer = setTimeout(() => done(false), timeoutMs);
      ws.onerror = () => done(false);
      ws.onmessage = (m) => {
        let d; try { d = JSON.parse(m.data); } catch { return; }
        if (d.type === "hello") { this.ws = ws; ws.onmessage = (mm) => this._onStream(mm); ws.onclose = () => this._streamLost(); done(true); }
        else if (d.type === "denied") done(false);
      };
    });
  }

  /** The desktop app's stream dropped (app restarted, PC slept): try again every 2 s for a
   *  minute; with source "auto", fall back to the camera after 3 tries. */
  async _streamLost() {
    if (!this.isEnabled() || this.source !== "desktop") return;
    const gen = this._gen;
    this._set("reconnecting");
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      if (gen !== this._gen || this.state !== "reconnecting") return;
      if (await this._tryStream(1500)) { this.dwell?.reset(); return this._set("on"); }
      if (i === 2 && this.opts.source === "auto") {
        try { this.source = "camera"; await this._startCamera(gen); if (!this.cal) await this.calibrate(); else this._set("on"); return; }
        catch (e) { if (e === CANCELLED) return; this.source = "desktop"; }
      }
    }
    this._teardown(); this._set("error", { error: "The gazectl desktop app's gaze stream stopped." });
  }

  _onStream(m) {
    let d; try { d = JSON.parse(m.data); } catch { return; }
    if (d.type !== "gaze") return;
    if (d.x == null) return this._gaze(null, performance.now() / 1000, false);
    const p = screenToViewport(d.x, d.y, window);
    this._gaze(p, performance.now() / 1000, d.fixation);
  }

  async _startCamera(gen) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser cannot use the camera.");
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
    if (gen !== this._gen) { stream.getTracks().forEach((t) => t.stop()); throw CANCELLED; }
    this.stream = stream;
    const v = (this.video = document.createElement("video"));
    v.muted = true; v.playsInline = true; v.srcObject = this.stream;
    await v.play();
    if (gen !== this._gen) throw CANCELLED;   // disable() stopped this stream meanwhile
    // Camera unplugged or permission revoked: say so, and come back by itself when a
    // camera appears again (devicechange) instead of leaving a dead cursor on screen.
    stream.getVideoTracks()[0]?.addEventListener("ended", () => {
      if (this.stream !== stream || !this.isEnabled()) return;
      this._teardown(); this._set("error", { error: t("The camera was disconnected or blocked. Eye control will come back when it is available.") });
      const retry = async () => {
        navigator.mediaDevices.removeEventListener?.("devicechange", retry);
        if (this.state === "error" && this.preferred) this.enable().catch(() => navigator.mediaDevices.addEventListener?.("devicechange", retry));
      };
      navigator.mediaDevices.addEventListener?.("devicechange", retry);
    });
    this.med = new Median(5); this.fix = new Fixation(60); this.dwell = new Dwell(this.opts.dwell);
    // Preferred: the tracker in a Web Worker (main thread ~1 ms per frame instead of ~20,
    // tools/perf.mjs). Falls back to this thread if the browser or bundler can't.
    if (this.opts.worker && typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
      try { await this._startWorker(gen, v); return; } catch (e) { if (e === CANCELLED) throw e; console.warn("gazectl: worker off:", e.message); }
    }
    const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
    const fs = await FilesetResolver.forVisionTasks(this.opts.wasmPath);
    const lm = await FaceLandmarker.createFromOptions(fs, {
      baseOptions: { modelAssetPath: this.opts.modelPath, delegate: this.opts.delegate || "GPU" },
      runningMode: "VIDEO", numFaces: 1, outputFacialTransformationMatrixes: true,
    });
    if (gen !== this._gen) { lm.close(); throw CANCELLED; }
    this.lm = lm;
    // The eye model is optional: without it (old browser, assets missing) the landmark
    // features still work, only less accurately (docs/IMPROVEMENTS.md, web round).
    this.eye = null; this.eyeOut = null;
    if (this.opts.eyeModel) {
      try {
        const { BlazeGaze } = await import("./blazegaze.js");
        this.eye = await BlazeGaze.create(this.opts.eyeModelPath);
        this.eyeCanvas = new OffscreenCanvas(v.videoWidth || 640, v.videoHeight || 480);
      } catch (e) { console.warn("gazectl: eye model off:", e.message); }
      if (gen !== this._gen) throw CANCELLED;
    }
    this._loadCal(!!this.eye);
    let lastT = -1;
    const loop = () => {
      if (!this.lm) return;
      if (v.currentTime !== lastT && v.readyState >= 2) {
        lastT = v.currentTime;
        const t0 = performance.now();
        const r = this.lm.detectForVideo(v, t0);
        this._frame(r);
        this._stat(t0, true);
      }
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  _loadCal(haveEye) {
    this.cal = Calibration.fromJSON(JSON.parse(localStorage.getItem(CAL) || "null"));
    // a calibration that used the eye model can't run without it: calibrate again
    if (this.cal?.model.includes("cnn") && !haveEye) this.cal = null;
    this._loadLearned();
  }

  async _startWorker(gen, v) {
    // A prebuilt, self-contained file from the self-hosted assets (scripts/build-worker.mjs):
    // works the same under every bundler, and nothing is fetched from a CDN.
    const w = new Worker(new URL(this.opts.workerPath, location.href), { type: "module" });
    const ready = new Promise((res, rej) => {
      w.onmessage = (m) => (m.data.type === "ready" ? res(m.data) : m.data.type === "error" ? rej(new Error(m.data.message)) : null);
      w.onerror = (e) => rej(new Error(e.message || "worker failed to load"));
    });
    const o = this.opts;
    w.postMessage({ type: "init", origin: location.href, wasmPath: o.wasmPath, modelPath: o.modelPath, delegate: o.delegate, eyeModel: o.eyeModel, eyeModelPath: o.eyeModelPath });
    const info = await Promise.race([ready, new Promise((_, rej) => setTimeout(() => rej(new Error("worker start timed out")), 30000))]);
    if (gen !== this._gen) { w.terminate(); throw CANCELLED; }
    this.worker = w; this.lm = { close: () => w.terminate() }; this.eye = info.eye ? {} : null;
    this._loadCal(info.eye);
    let busy = false, lastT = -1; this.faceT = performance.now() / 1000;
    w.onmessage = (m) => {
      const d = m.data;
      if (d.type === "frame") { busy = false; const t0 = performance.now(); this._onFeatures(d.f, performance.now() / 1000); this._stat(t0); if (d.f?.cnn?.every(Number.isFinite)) this.eyeOut = { t: d.t }; }
      else if (d.type === "error") { busy = false; console.warn("gazectl worker:", d.message); }
    };
    const loop = () => {
      if (this.worker !== w) return;
      // Idle (no face for 2 s): 15 frames/s. The first frame with a face switches back to
      // every frame, so a returning user is never tracked at the slow rate (the desktop
      // dropped a CPU saver that also slowed tracking while paused: -2.9 pp clicks).
      const now = performance.now() / 1000, idle = !this.opts.noIdle && now - (this.faceT ?? now) > 2;
      if (!busy && v.currentTime !== lastT && v.readyState >= 2 && (!idle || now - (this.sentT ?? 0) >= 1 / 15)) {
        lastT = v.currentTime; busy = true; this.sentT = now;
        const t0 = performance.now();
        createImageBitmap(v).then((bitmap) => w.postMessage({ type: "frame", bitmap, t: performance.now() / 1000 }, [bitmap])).catch(() => (busy = false));
        this._stat(t0, true);
      }
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  /** Main-thread cost per camera frame, for tools/perf.mjs (GazeCtl.stats). */
  _stat(t0, frame = false) {
    const st = (this.stats ||= { frames: 0, mainMs: 0, maxMs: 0, eyeRuns: 0 }), ms = performance.now() - t0;
    if (frame) st.frames++;
    st.mainMs += ms; st.maxMs = Math.max(st.maxMs, ms);
  }

  _frame(r) {
    const t = performance.now() / 1000;
    const lms = r.faceLandmarks?.[0];
    if (!lms) return this._onFeatures(null, t);
    const W = this.video.videoWidth, H = this.video.videoHeight;
    const px = lms.map((p) => ({ x: p.x * W, y: p.y * H })), mat = r.facialTransformationMatrixes?.[0]?.data;
    const f = features(px, mat);
    this._eyeModel(px, mat, t);
    const fresh = this.eyeOut && t - this.eyeOut.t < 0.35;
    f.cnn = fresh ? this.eyeOut.out : [NaN, NaN]; f.hid = fresh ? this.eyeOut.hid : null;
    this._onFeatures(f, t);
  }

  /** Features of one camera frame (from this thread or the worker) -> cursor. */
  _onFeatures(f, t) {
    if (f) this.faceT = t;
    if (!f) { this.lastFeat = null; if (this.state === "on") this.emit("gaze", null); this._gaze(null, t, false); return; }
    this.lastFeat = f;
    if (this.state === "calibrating" || !this.cal) return;
    if (this.cal.earOpen && f.ear < this.cal.earOpen * 0.65) {   // blink: hold the cursor
      if (!this._inBlink) this.fatigue?.blink(t);
      this._inBlink = true; return;
    }
    this._inBlink = false;
    const raw = this.cal.predict(f);
    if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return;   // eye model not ready yet
    if (this.oc.tick(t)) { this.head.refit(this.oc); this._saveLearned(); }
    // learned from this user's clicks (OnlineCorrection, PersonalHead in core.js)
    const q = this.oc.apply(raw.x, raw.y), d = this.head.apply(f.hid), p = { x: q.x + d.x, y: q.y + d.y };
    this.raws.push({ t, raw, hid: f.hid }); while (this.raws.length && t - this.raws[0].t > 3) this.raws.shift();
    const m = this.med.push(p.x, p.y);
    const c = this.fix.update(m.x, m.y, t);
    this._tired(p, t, this.fix.fixating);
    this._gaze(c, t, this.fix.fixating);
  }

  /** Tired eyes (FatigueMonitor: shakier fixations, more blinks): selection slows by 0.3 s
   *  and a break is suggested; back to normal when the eyes recover. Measured with
   *  tools/sim.mjs fatigue: accidental selections while tired 8.3 -> 7.1 /min, at +0.3 s
   *  per click (docs/IMPROVEMENTS.md). */
  _tired(raw, t, fixating) {
    if (!this.opts.fatigue || this.state !== "on") return;
    this.fatigue ||= new FatigueMonitor();
    if (!this.fatigue.push(raw.x, raw.y, t, fixating)) return;
    // not saved: the user's own dwell setting is unchanged; this is for this tired spell only
    if (this.fatigue.tired) { this._fatigueSlow = 0.3; this.dwell.dwellS += 0.3; this._toast(t_("Your eyes may be tired. Selecting is slower now. Look at Pause to take a break.")); }
    else if (this._fatigueSlow) { this.dwell.dwellS -= this._fatigueSlow; this._fatigueSlow = 0; this._toast(t_("Selection speed is back to normal.")); }
  }

  /** Call for help: a full-screen alert and "I need help" spoken out loud (for people in
   *  the room, even with spoken feedback off), and an "emergency" event so the site can
   *  notify a caregiver its own way. GazeCtl itself sends nothing over the network.
   *  The alert closes when the user looks at "I'm OK" (or with a click / Esc). */
  emergency() {
    this.emit("emergency", { time: Date.now() }); care.count("help");
    const say = () => { if (typeof speechSynthesis !== "undefined") { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t_("I need help")); u.volume = 1; speechSynthesis.speak(u); } };
    say(); clearInterval(this._sosT); this._sosT = setInterval(say, 4000);
    this.openPanel("I need help", [[{ label: "I'm OK", run: () => clearInterval(this._sosT) }]], { cls: "gz-sos" });
    setTimeout(() => clearInterval(this._sosT), 120000);   // speech stops after 2 min; the alert stays
  }

  /** Talk (AAC): phrase boards that speak, Quick (most used), Yes / No, History.
   *  page: "home" | a board name | "quick" | "yesno" | "history". */
  openTalk(page = "home") {
    const L = getLang(), home = { label: "Back", keep: true, run: () => this.openTalk() }, close = { label: "Close" };
    const speak = (row) => ({ label: `${row[0]} ${aac.phrase(row, L)}`, keep: true, run: () => { const said = aac.say(row, L); this._announce(said); this.openTalk(page); } });
    if (page === "yesno") {
      // two half-screen tiles: usable with very poor accuracy
      const yn = (w) => ({ label: w, cls: "gz-yn", keep: true, run: () => { aac.say(t_(w), L); this.openTalk("yesno"); } });
      return this.openPanel("Yes / No", [[yn("Yes"), yn("No")], [home, close]], { cls: "gz-ynpage" });
    }
    if (page === "history") {
      const h = aac.history().slice(0, 8).map((e) => ({ label: e.text, keep: true, run: () => { aac.say(e.text, L); this.openTalk("history"); } }));
      return this.openPanel("Said before", [h.length ? h : [{ label: "Nothing yet", keep: true, run: () => {} }], [home, close]]);
    }
    if (page === "quick" || aac.BOARDS[page]) {
      const rows = page === "quick" ? aac.quick() : aac.BOARDS[page];
      const tiles = rows.length ? rows.map(speak) : [{ label: "Nothing yet", keep: true, run: () => {} }];
      return this.openPanel(page === "quick" ? "Quick" : page, [tiles, [home, close]]);
    }
    const go = (p) => ({ label: p, keep: true, run: () => this.openTalk(p) });
    return this.openPanel("Talk", [[go("quick"), ...Object.keys(aac.BOARDS).map(go)], [go("yesno"), go("history"), close]]
      .map((r) => r.map((it) => ({ ...it, label: { quick: "Quick", yesno: "Yes / No", history: "Said before" }[it.label] ?? it.label }))));
  }

  /** First-run tutorial and the menu's Practice: the accuracy as a plain grade, then three
   *  look-and-hold targets, then the result with what to do next. */
  practice({ intro = false } = {}) {
    const px = this.cal?.cvPx;
    const grade = px == null ? null : px < 80 ? "Good" : px < 140 ? "OK" : "Poor";
    const head = grade ? `${t_("Accuracy")}: ${t_(grade)} (~${Math.round(px)} px)` : "";
    const words = ["Sun", "Tree", "Boat"].map(t_), order = [1, 2, 0];
    let k = 0, right = 0; const t0 = performance.now();
    const step = () => {
      if (k === order.length) {
        const secs = ((performance.now() - t0) / 1000 / order.length).toFixed(1);
        const tips = right < 3 || grade === "Poor" ? [{ label: "Recalibrate", run: () => this.calibrate() }] : [];
        return this.openPanel(`${t_("Practice done")}: ${right} / 3, ${secs} s`, [[...tips, { label: "Done" }]], { header: head });
      }
      const want = words[order[k]];
      this.openPanel(`${t_("Look at")} ${want}`, [words.map((w) => ({ label: w, keep: true, run: () => { if (w === want) right++; k++; step(); } }))],
        { header: intro && k === 0 ? `${head} · ${t_("Look at a tile and hold until it is selected.")}` : head });
    };
    step();
  }

  /** A short visible message (also spoken / announced), gone after 6 s. Not a gaze target. */
  _toast(text) {
    this._say(text);
    if (!this.toastEl) return;
    this.toastEl.textContent = text; this.toastEl.hidden = false;
    clearTimeout(this._toastT); this._toastT = setTimeout(() => this.toastEl && (this.toastEl.hidden = true), 6000);
  }

  /** Run the eye model on the current frame, at most EYE_HZ, never two at once (the
   *  landmark loop must not wait for it: the cursor uses the latest finished result). */
  _eyeModel(px, mat, t) {
    if (!this.eye || this.eyeBusy || (this.eyeT && t - this.eyeT < 1 / EYE_HZ) || !mat) return;
    this.eyeBusy = true; this.eyeT = t;
    const c = this.eyeCanvas, x = c.getContext("2d", { willReadFrequently: true });
    if (c.width !== this.video.videoWidth) { c.width = this.video.videoWidth; c.height = this.video.videoHeight; }
    x.drawImage(this.video, 0, 0);
    const img = x.getImageData(0, 0, c.width, c.height);
    if (this.stats) this.stats.eyeRuns++;
    this.eye.run(img, px, Array.from(mat)).then((o) => { if (o) this.eyeOut = { ...o, t }; })
      .catch(() => {}).finally(() => { this.eyeBusy = false; });
  }

  // Click-learning state: kept per calibration (a new calibration starts it fresh, as
  // its raw outputs mean something else).
  _loadLearned() {
    this.oc = new OnlineCorrection(innerWidth, innerHeight); this.head = new PersonalHead(); this.raws = [];
    try {
      const d = JSON.parse(localStorage.getItem(LEARN) || "null");
      if (d && this.cal && d.key === JSON.stringify(this.cal.mx.w)) {
        this.oc.pairs = d.pairs || []; this.oc.refit();
        this.head.setCalibration(d.cal || []); (d.picks || []).forEach((r) => this.head.addPick(r)); this.head.refit(this.oc);
      }
    } catch {}
  }
  _saveLearned() {
    try { localStorage.setItem(LEARN, JSON.stringify({ key: JSON.stringify(this.cal.mx.w), pairs: this.oc.pairs, cal: this.head.cal, picks: this.head.picks })); } catch {}
  }
  /** A dwell click on a page element: the user was looking at its centre. */
  _learn(t, tgt) {
    if (!this.oc || this.source !== "camera") return;
    const since = this.raws.filter((r) => t - r.t <= this.dwell.dwellS);
    const target = { x: tgt.x + tgt.w / 2, y: tgt.y + tgt.h / 2 };
    if (!this.oc.add(since.map((r) => r.raw), target, { w: tgt.w, h: tgt.h }, t)) return;
    const hs = since.map((r) => r.hid).filter(Boolean);
    if (hs.length) this.head.addPick({ h: hs[0].map((_, j) => median(hs.map((h) => h[j]))),
      raw: { x: median(since.map((r) => r.raw.x)), y: median(since.map((r) => r.raw.y)) }, t: target });
  }

  // ---------------------------------------------------------- selection
  _gaze(p, t, fixating) {
    if (!this.dwell) { this.med = new Median(5); this.fix = new Fixation(60); this.dwell = new Dwell(this.opts.dwell); }
    this.gaze = p;
    this.emit("gaze", p && { x: p.x, y: p.y, fixation: fixating });
    if (this.state !== "on" && this.state !== "paused") return this._draw();
    const tiles = this.menuEl ? this.menuTargets()
      : this.state === "paused" ? [this.resumeTarget()]
      : [this.pauseTarget(), this.menuTarget(), ...this.scrollTargets(), ...this.targets];
    const radius = Math.max(60, Math.min(200, this.cal?.cvPx || 100));
    this.snapped = p ? snap(p.x, p.y, tiles, radius, this.snapped) : null;
    // where the user was last reading (not on our tiles): the scroll arrows scroll that
    if (p && fixating && !String(this.snapped?.id).startsWith("gz:")) this.scrollAt = { x: p.x, y: p.y };
    if (this.reader?.on && !this.menuEl && this.state === "on") {
      const px = this.reader.update(t, p && fixating ? p.y : null);
      if (px) (scrollerAt(this.scrollAt) ?? document.scrollingElement).scrollBy({ top: px, behavior: smooth() });
    }
    const hit = this.dwell.update(t, this.snapped, p?.x, p?.y, fixating);
    if (hit) this._select(hit);
    this._draw();
  }

  pauseTarget() { const r = this.pauseEl.getBoundingClientRect(); return { id: "gz:pause", x: r.left, y: r.top, w: r.width, h: r.height, label: "Pause" }; }
  menuTarget() { const r = this.menuBtn.getBoundingClientRect(); return { id: "gz:openmenu", el: this.menuBtn, x: r.left, y: r.top, w: r.width, h: r.height, label: "Menu" }; }
  resumeTarget() { const t = this.pauseTarget(); return { ...t, id: "gz:resume", label: "Resume" }; }
  /** The scroll strip (desktop IMPROVEMENTS #10): repeat=true, so keeping the eyes on an
   *  arrow scrolls again every 0.4 s - 2500 px took 31.7 s instead of 66.6 s via a menu. */
  scrollTargets() {
    if (this.stripEl.hidden) return [];
    return [["gz:up", this.upEl, "Scroll up"], ["gz:down", this.downEl, "Scroll down"]].map(([id, el, label]) => {
      const r = el.getBoundingClientRect();
      return { id, el, x: r.left, y: r.top, w: r.width, h: r.height, label, repeat: true };
    });
  }

  /** Scroll the scrollable area under the last reading point (a chat list, a panel), else
   *  the page, by 40% of its height. */
  scroll(dir) {
    const box = scrollerAt(this.scrollAt) ?? document.scrollingElement;
    const h = box === document.scrollingElement ? innerHeight : box.clientHeight;
    box.scrollBy({ top: dir * Math.round(h * 0.4), behavior: smooth() });
    this.emit("scroll", { dir, element: box });
  }

  _select(t) {
    if (!String(t.id).startsWith("gz:")) care.count("selections");
    if (t.id === "gz:pause") return this.pause();
    if (t.id === "gz:resume") return this.resume();
    if (t.id === "gz:up" || t.id === "gz:down") return this.scroll(t.id === "gz:up" ? -1 : 1);
    if (t.id === "gz:openmenu") return this.openMenu();
    if (String(t.id).startsWith("gz:menu:")) return this._menuPick(+t.id.slice(8));
    const el = t.el;
    // Links too close together for this gaze error: ask which one (sim: right 16% -> 70%)
    if (this.opts.picker && !t.picked) {
      const c = { x: t.x + t.w / 2, y: t.y + t.h / 2 }, near = crowded(c.x, c.y, this.targets, Math.max(60, Math.min(200, this.cal?.cvPx || 100)));
      if (near.length >= 2 && Math.min(t.w, t.h) < 48) return this.openPanel("Which one?", [near.map((n) => ({ label: n.label || n.el.tagName.toLowerCase(), run: () => this._select({ ...n, picked: true }) })), [{ label: "Close" }]]);
    }
    // Pay / Send / Delete...: a Confirm tile instead of only a longer look (false pays 0.73 -> 0 /min)
    if (this.opts.confirmRisky && t.riskyLabel && !t.confirmed)
      return this.openPanel(`${t.label}?`, [[{ label: `${tr("Confirm")}: ${t.label}`, run: () => this._select({ ...t, picked: true, confirmed: true }) }, { label: "Cancel" }]]);
    this._learn(performance.now() / 1000, t);
    this._say(t.label);
    this.emit("select", { element: el, label: t.label });
    el.focus?.({ preventScroll: true });
    const editable = el.matches("input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]), textarea, [contenteditable=true], select");
    if (!editable) el.click();
    else if (this.opts.keyboard && !el.matches("select")) this.openKeyboard(el);
  }

  /** Screen readers hear selections and panels (the live region), even with speech off. */
  _announce(text) { if (this.live) { this.live.textContent = ""; setTimeout(() => this.live && (this.live.textContent = text), 30); } }

  _say(text) {
    this._announce(text);
    if (!this.opts.speak || !text || typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(String(text).slice(0, 120)));
  }

  /** A panel of big gaze tiles over the page (menu, pickers, confirm, keyboard).
   *  rows: [[{label, run, keep, cls}]]; a tile without run just closes the panel. */
  openPanel(title, rows, { header = "", page = "panel", cls = "" } = {}) {
    if (!this.ui) return;
    this.closeMenu();
    const m = (this.menuEl = document.createElement("div"));
    m.className = "gz-menu " + cls; m.setAttribute("role", cls === "gz-sos" ? "alertdialog" : "dialog"); m.setAttribute("aria-label", title);
    this.menu = rows.flat().map((it) => ({ run: () => {}, ...it }));
    let i = 0;
    const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    m.innerHTML = `<h2>${esc(t(title))}</h2>${header ? `<p class="gz-typed" aria-live="polite">${esc(t(header))}</p>` : ""}` +
      rows.map((r) => `<div class="gz-tiles gz-row">${r.map((it) => `<button type="button" data-i="${i++}" class="${it.cls || ""}">${esc(t(it.label))}</button>`).join("")}</div>`).join("");
    m.setAttribute("aria-label", t(title)); this._announce(t(title));
    m.querySelectorAll("button[data-i]").forEach((b) => (b.onclick = () => this._menuPick(+b.dataset.i)));
    this.ui.append(m);
    this.menuPage = page; this.snapped = null; this.dwell?.reset();
    this.emit("menu", { open: true, page });
  }

  // ---------------------------------------------------------- keyboard
  /** One-step group keyboard (desktop app's measured layout): each look at a letter group
   *  adds it to the word and the word is decoded from the groups, as on a phone keypad;
   *  predictions learn the user's own words and phrases. Sim, 10 held-out phrases:
   *  2.76 wpm (plain letter keys) -> 4.35 wpm, false selections 13.6 -> 9.6 /min;
   *  repeated phrases with learning 4.13 -> 5.65 wpm. */
  openKeyboard(el, state = null) {
    this.predictor ||= new Predictor({ get: () => { try { return JSON.parse(localStorage.getItem("gazectl.words") || "null"); } catch { return null; } },
      set: (o) => { try { localStorage.setItem("gazectl.words", JSON.stringify(o)); } catch {} } });
    const P = this.predictor, k = (this.kb = state || { el, text: el.value ?? el.textContent ?? "", seq: [], spell: null });
    const redraw = () => this.openKeyboard(el, k), typed = k.text;
    const accept = (w) => { k.text = typed.replace(/[\w']*$/, "") + w + " "; k.seq = []; redraw(); };
    const opts = k.seq.length ? P.decode(typed, k.seq) : [...P.suggestPhrases(typed).map((p) => "“" + p + "”"), ...P.suggest(typed)].slice(0, 4);
    const pred = opts.map((w) => ({ label: w, keep: true, cls: "gz-pred", run: () => w.startsWith("“") ? (k.text = w.slice(1, -1) + " ", k.seq = [], redraw()) : accept(w) }));
    const back = { label: "⌫", keep: true, run: () => { if (k.seq.length) k.seq.pop(); else k.text = typed.slice(0, -1); redraw(); } };
    let groups;
    if (k.spell) groups = [[...k.spell].map((c) => ({ label: c.toUpperCase(), keep: true, run: () => { k.text += c; k.spell = null; redraw(); } }))];
    else {
      const g = KEY_GROUPS.map((gr) => ({ label: gr.toUpperCase().split("").join(" "), keep: true, run: () => { if (k.spelling) { k.spell = gr; } else k.seq.push(gr); redraw(); } }));
      groups = [g.slice(0, 3), g.slice(3)];
    }
    const best = k.seq.length ? P.decode(typed, k.seq, 1)[0] || "?".repeat(k.seq.length) : "";
    const done = () => {
      const text = k.text.trim();
      if ("value" in el) { el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
      else el.textContent = text;
      if (text) P.learn(text);
      this.kb = null; this._say(text);
    };
    this.openPanel("Keyboard", [pred.concat(back), ...groups, [
      { label: "space", keep: true, run: () => { k.text = typed + (k.seq.length ? (P.decode(typed, k.seq, 1)[0] || "") : "") + " "; k.seq = []; redraw(); } },
      { label: k.spelling ? "Words" : "Spell…", keep: true, run: () => { k.spelling = !k.spelling; k.seq = []; k.spell = null; redraw(); } },
      { label: "Done", run: done }, { label: "Close", run: () => (this.kb = null) },
    ]], { header: (typed + best || tr("Type with your eyes…")) + "▏", page: "keyboard" });
  }

  // ---------------------------------------------------------- menu
  /** Everything else a mouse or keyboard would do, as big gaze tiles. */
  menuItems() {
    const se = document.scrollingElement, only = this.opts.menu;
    return [
      ["back", "Back", () => { this.oc?.cancel(); history.back(); }],   // a click undone is not learned
      ["reading", this.reader?.on ? "Reading mode off" : "Reading mode on", () => this._setReading(!this.reader?.on)],
      ["forward", "Forward", () => history.forward()],
      ["top", "Top of page", () => se.scrollTo({ top: 0, behavior: smooth() })],
      ["end", "End of page", () => se.scrollTo({ top: se.scrollHeight, behavior: smooth() })],
      ["arrows", this.stripEl?.hidden ? "Show scroll arrows" : "Hide scroll arrows", () => { this.opts.scrollStrip = !!this.stripEl.hidden; this.stripEl.hidden = !this.opts.scrollStrip; }],
      ["slower", "Slower", () => this._setDwell(+0.3), false, false, ` (${this.dwell?.dwellS.toFixed(1)} s)`],
      ["faster", "Faster", () => this._setDwell(-0.3), false, false, ` (${this.dwell?.dwellS.toFixed(1)} s)`],
      ["recalibrate", "Recalibrate", () => this.calibrate(), this.source !== "camera" && this.source !== "desktop"],
      ["talk", "Talk", () => this.openTalk(), false, true],
      ["practice", "Practice", () => this.practice(), false, true],
      ["controls", "Controls", () => this.openMenu("controls"), false, true],
      ["help", "Call for help", () => this.openPanel("Call for help?", [[{ label: `${t_("Confirm")}: ${t_("Call for help")}`, run: () => this.emergency() }, { label: "Cancel" }]]), !this.opts.emergency, true],
      ["pause", "Pause eye control", () => this.pause()],
      ["off", "Turn eye control off", () => this.disable()],
      ["close", "Close menu", () => {}],
    ].filter((i) => !i[3] && (!only || only.includes(i[0])))
      .map(([id, label, run, , keep, suffix]) => ({ id, label, run, keep, suffix }));
  }

  /** Reading mode (desktop #11, sim: 15.4 s of not-reading per 120 lines -> 0): the page
   *  scrolls a third of a screen after the gaze rests 0.8 s in the bottom third. */
  _setReading(on) { (this.reader ||= new ReadingScroller(innerHeight)).on = on; this.reader.h = innerHeight; this.opts.reading = on; }

  _setDwell(d) {
    const v = Math.min(3, Math.max(0.5, Math.round(((this.dwell?.dwellS ?? 1) + d) * 10) / 10));
    if (this.dwell) this.dwell.dwellS = v;
    this.opts.dwell = v;
    try { localStorage.setItem("gazectl.dwell", String(v)); } catch {}
  }

  /** page: "main" (the tiles) or "controls" (what each eye movement does). */
  openMenu(page = "main") {
    if (!this.ui || (this.state !== "on" && this.state !== "paused")) return;
    if (this.state === "paused") this.resume();
    this.closeMenu();
    const m = (this.menuEl = document.createElement("div"));
    m.className = "gz-menu"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", page === "controls" ? "Eye control: controls" : "Eye control menu");
    if (page === "controls") {
      m.innerHTML = `<h2>${t("What your eyes can do")}</h2><table>${CONTROLS.map(([a, b]) => `<tr><th scope="row">${t(a)}</th><td>${t(b)}</td></tr>`).join("")}</table>
        <div class="gz-tiles gz-row"><button type="button" data-i="0">${t("Back to menu")}</button><button type="button" data-i="1">${t("Close")}</button></div>`;
      this.menu = [{ label: "Back to menu", run: () => this.openMenu("main"), keep: true }, { label: "Close", run: () => {} }];
    } else {
      this.menu = this.menuItems();
      m.innerHTML = `<h2>${t("Menu")}</h2><div class="gz-tiles">${this.menu.map((it, i) => `<button type="button" data-i="${i}">${t(it.label)}${it.suffix || ""}</button>`).join("")}</div>`;
    }
    m.querySelectorAll("button[data-i]").forEach((b) => (b.onclick = () => this._menuPick(+b.dataset.i)));
    this.ui.append(m);
    this.menuPage = page;
    this.snapped = null; this.dwell?.reset();
    this.emit("menu", { open: true, page });
  }

  closeMenu() {
    if (!this.menuEl) return;
    this.menuEl.remove(); this.menuEl = null; this.menu = null;
    this.emit("menu", { open: false });
  }

  _menuPick(i) {
    const it = this.menu?.[i];
    if (!it) return;
    if (!it.keep) this.closeMenu();
    it.run();
  }

  menuTargets() {
    return [...this.menuEl.querySelectorAll("button[data-i]")].map((el) => {
      const r = el.getBoundingClientRect();
      return { id: "gz:menu:" + el.dataset.i, el, x: r.left, y: r.top, w: r.width, h: r.height, label: el.textContent };
    });
  }

  // ---------------------------------------------------------- calibration
  /** Dots across the page; look at each until it shrinks. Saved per browser. */
  async calibrate() {
    if (this.source !== "camera") {   // the desktop app owns calibration in desktop mode
      this.ws?.send(JSON.stringify({ command: "calibrate" }));
      return;
    }
    this._set("calibrating");
    const layer = document.createElement("div");
    layer.dataset.gazectlUi = "";
    layer.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(10,12,20,.92);color:#fff;font:600 22px system-ui;display:flex;align-items:center;justify-content:center;text-align:center";
    const pursuit = this.opts.calibration !== "dots";
    layer.innerHTML = `<p style="max-width:28em">${t(pursuit ? "Follow the star with your eyes." : "Look at each dot until it disappears.")}<br><small style="font-weight:400">${t("Keep your head still and comfortable. Esc three times turns eye control off.")}</small></p>`;
    const dot = document.createElement("div");
    dot.style.cssText = "position:fixed;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:#ffd400;box-shadow:0 0 0 6px rgba(255,212,0,.35);transition:transform .9s ease-in";
    layer.append(dot); document.body.append(layer);
    this.calLayer = layer;
    const cols = this.opts.dots >= 12 ? 4 : 3, rows = 3;
    const pts = grid(innerWidth, innerHeight, cols, rows);
    const samples = [];
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(1500);
    layer.querySelector("p").style.opacity = "0.25";
    if (pursuit) {
      // Moving star (prompt 9): one 3:2 Lissajous loop over the screen in 20 s. Each frame
      // is labelled with where the star was 0.1 s before (smooth pursuit lags about that).
      // Offline (tools/pursuit_eval.mjs) it matches the dots: 2.74 vs 2.82 deg after moving.
      const DUR = 20, LAG = 0.1, at = (u) => ({ x: innerWidth * (0.5 + 0.42 * Math.sin(2 * Math.PI * 3 * u)), y: innerHeight * (0.5 + 0.42 * Math.sin(2 * Math.PI * 2 * u + Math.PI / 2)) });
      dot.textContent = "★"; dot.style.cssText += ";background:none;box-shadow:none;color:#ffd400;font:40px/28px system-ui;text-align:center;transition:none";
      const p0 = at(0); dot.style.left = p0.x + "px"; dot.style.top = p0.y + "px";
      await wait(1000);                                  // eyes find the star before it moves
      const t0 = performance.now();
      for (let u = 0; u < 1; u = (performance.now() - t0) / 1000 / DUR) {
        if (this.state !== "calibrating") return;
        const p = at(u); dot.style.left = p.x + "px"; dot.style.top = p.y + "px";
        if (this.lastFeat && u * DUR > 0.5) { const q = at(u - LAG / DUR); samples.push({ f: this.lastFeat, x: q.x, y: q.y, g: "s" + Math.floor(u * 12) }); }
        await wait(33);
      }
    }
    for (const p of pursuit ? [] : pts) {
      if (this.state !== "calibrating") return;
      dot.style.transition = "none"; dot.style.transform = "scale(1)";
      dot.style.left = p.x + "px"; dot.style.top = p.y + "px";
      await wait(500);                        // eyes travel and settle: not sampled
      dot.style.transition = "transform .9s ease-in"; dot.style.transform = "scale(.3)";
      const t0 = performance.now();
      while (performance.now() - t0 < 900) {
        if (this.lastFeat) samples.push({ f: this.lastFeat, x: p.x, y: p.y });
        await wait(33);
      }
    }
    layer.remove(); this.calLayer = null;
    if (this.state !== "calibrating") return;
    try {
      const firstTime = !localStorage.getItem(CAL);
      this.cal = Calibration.fit(samples);
      localStorage.setItem(CAL, JSON.stringify(this.cal));
      if (firstTime && this.opts.tutorial) setTimeout(() => this.state === "on" && this.practice({ intro: true }), 300);
      // the personal head starts from 8 frames per dot, as measured (desktop personal.py)
      const per = {}; for (const s of samples) if (s.f.hid) (per[s.g ?? s.x + "," + s.y] ||= []).push(s);
      this._loadLearned();
      this.head.setCalibration(Object.values(per).flatMap((a) => a.slice(-8)).map((s) => ({ h: s.f.hid, raw: this.cal.predict(s.f), t: { x: s.x, y: s.y } })));
      this._saveLearned();
      this._set("on", { accuracyPx: Math.round(this.cal.cvPx) });
      care.calibrated(this.cal.cvPx);
      report(this.opts.metricsUrl, { sdk: VERSION, source: this.source, model: this.cal.model, eyeModel: samples.some((s) => s.f.hid),
        accuracyPx: this.cal.cvPx, screenW: innerWidth, screenH: innerHeight, dwellS: this.dwell?.dwellS,
        learnedClicks: this.head?.picks?.length ?? 0, lang: getLang() });
    } catch (e) {
      this._set("error", { error: e.message });
    }
  }

  forgetCalibration() { this.cal = null; try { localStorage.removeItem(CAL); } catch {} }

  // ---------------------------------------------------------- UI
  _ui() {
    const ui = (this.ui = document.createElement("div"));
    ui.dataset.gazectlUi = "";
    ui.innerHTML = `
      <div class="gz-cursor" aria-hidden="true"></div>
      <div class="gz-top"><button class="gz-menubtn" type="button" aria-haspopup="dialog">${t("☰ Menu")}</button><button class="gz-pause" type="button">${t("Pause eye control")}</button></div>
      <div class="gz-strip"><button class="gz-up" type="button" aria-label="${t("Scroll up")}">▲</button><button class="gz-down" type="button" aria-label="${t("Scroll down")}">▼</button></div>
      <div class="gz-live" role="status" aria-live="polite" style="position:absolute;left:-9999px"></div>
      <div class="gz-toast" hidden></div>
      <style>
        [data-gazectl-ui] .gz-cursor{position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;pointer-events:none;z-index:2147483647;display:none;
          box-shadow:0 0 0 2px #fff,0 0 0 4px rgba(11,31,75,.55)}
        [data-gazectl-ui] .gz-cursor::before{content:"";position:absolute;inset:0;border-radius:50%;
          background:conic-gradient(#1F4FD8 calc(var(--p,0)*1turn),rgba(11,31,75,.35) 0);-webkit-mask:radial-gradient(circle,transparent 13px,#000 14px);mask:radial-gradient(circle,transparent 13px,#000 14px)}
        [data-gazectl-ui] .gz-cursor::after{content:"";position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#1F4FD8;box-shadow:0 0 0 2px #fff}
        [data-gazectl-ui] .gz-top{position:fixed;top:12px;right:12px;z-index:2147483645;display:flex;gap:20px}
        [data-gazectl-ui] .gz-pause{min-width:180px;min-height:96px;padding:12px 18px;border-radius:16px;border:3px solid #fff;
          background:#1d2b4f;color:#fff;font:700 20px system-ui;cursor:pointer}
        [data-gazectl-ui] .gz-pause.gz-paused{background:#7a4a00}
        [data-gazectl-ui] .gz-pause:focus-visible{outline:4px solid #ffd400;outline-offset:2px}
        [data-gazectl-ui] .gz-menubtn{min-width:150px;min-height:96px;padding:12px 18px;border-radius:16px;border:3px solid #fff;background:#1d2b4f;color:#fff;font:700 20px system-ui;cursor:pointer}
        [data-gazectl-ui] .gz-menu{position:fixed;inset:0;z-index:2147483646;background:rgba(8,12,24,.95);color:#fff;font:18px/1.4 system-ui;padding:24px 32px;overflow:auto}
        [data-gazectl-ui] .gz-menu h2{margin:0 0 16px;font-size:30px}
        [data-gazectl-ui] .gz-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px}
        [data-gazectl-ui] .gz-tiles button{min-height:clamp(64px,13vh,120px);border-radius:18px;border:3px solid #fff;background:#2b3a55;color:#fff;font:700 clamp(18px,3.2vh,24px) system-ui;cursor:pointer}
        [data-gazectl-ui] .gz-tiles.gz-row{margin-top:20px}
        [data-gazectl-ui] .gz-typed{font:600 28px system-ui;background:#fff;color:#111;padding:10px 16px;border-radius:10px;margin:0 0 8px}
        [data-gazectl-ui] .gz-tiles button.gz-pred{background:#2b5a3a}
        [data-gazectl-ui] .gz-menu table{border-collapse:collapse;width:100%;font-size:20px}
        [data-gazectl-ui] .gz-menu th,[data-gazectl-ui] .gz-menu td{text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid #fff3}
        [data-gazectl-ui] .gz-menu th{width:38%;color:#ffd400}
        [data-gazectl-ui] .gz-strip{position:fixed;right:12px;top:50%;transform:translateY(-50%);z-index:2147483645;display:flex;flex-direction:column;gap:18px}
        [data-gazectl-ui] .gz-strip[hidden]{display:none}
        [data-gazectl-ui] .gz-strip button{width:120px;height:150px;border-radius:18px;border:3px solid #fff;background:#1d2b4fdd;color:#fff;font:700 44px system-ui;cursor:pointer}
        [data-gazectl-ui] .gz-strip button:focus-visible{outline:4px solid #ffd400;outline-offset:2px}
        .gz-hot{outline:4px solid #1F4FD8 !important;outline-offset:2px !important}
        [data-gazectl-ui] .gz-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483645;max-width:min(90vw,40em);padding:14px 20px;border-radius:14px;background:#1d2b4f;color:#fff;font:600 20px/1.35 system-ui;pointer-events:none;box-shadow:0 4px 20px #0006}
        [data-gazectl-ui] .gz-toast[hidden]{display:none}
        [data-gazectl-ui] .gz-ynpage .gz-tiles:first-of-type{grid-template-columns:1fr 1fr}
        [data-gazectl-ui] .gz-tiles button.gz-yn{min-height:52vh;font-size:clamp(40px,9vh,96px)}
        [data-gazectl-ui] .gz-menu.gz-sos{background:#b00020} [data-gazectl-ui] .gz-sos h2{font-size:64px;text-align:center;margin:12vh 0 6vh}
        [data-gazectl-ui].gz-rtl .gz-top{right:auto;left:12px;flex-direction:row-reverse}
        [data-gazectl-ui].gz-rtl .gz-strip{right:auto;left:12px} [data-gazectl-ui].gz-rtl .gz-menu{direction:rtl} [data-gazectl-ui].gz-rtl .gz-menu th,[data-gazectl-ui].gz-rtl .gz-menu td{text-align:right}
        [data-gazectl-ui].gz-docked,[data-gazectl-ui].gz-docked .gz-strip{display:contents}
        [data-gazectl-ui].gz-docked .gz-pause,[data-gazectl-ui].gz-docked .gz-menubtn,[data-gazectl-ui].gz-docked .gz-strip button{position:static;transform:none;min-width:0;min-height:0;width:100%;height:100%;padding:8px;font-size:18px}
        [data-gazectl-ui].gz-docked .gz-strip button{font-size:32px}
        [data-gazectl-ui].gz-docked [hidden]{display:none !important}
        @media (prefers-reduced-motion: reduce){[data-gazectl-ui] *{transition:none !important;animation:none !important}}
      </style>`;
    // Right-to-left pages: the controls move to the left edge, where such a page's own
    // navigation does not sit, and menu text runs right to left.
    if (getComputedStyle(document.documentElement).direction === "rtl") ui.classList.add("gz-rtl");
    document.body.append(ui);
    this.cursor = ui.querySelector(".gz-cursor");
    this.pauseEl = ui.querySelector(".gz-pause");
    this.live = ui.querySelector(".gz-live");
    this.toastEl = ui.querySelector(".gz-toast");
    this.pauseEl.onclick = () => (this.state === "paused" ? this.resume() : this.pause());
    this.menuBtn = ui.querySelector(".gz-menubtn");
    this.menuBtn.onclick = () => this.openMenu();
    this.stripEl = ui.querySelector(".gz-strip");
    this.upEl = ui.querySelector(".gz-up"); this.downEl = ui.querySelector(".gz-down");
    this.upEl.onclick = () => this.scroll(-1); this.downEl.onclick = () => this.scroll(1);
    // option scrollStrip: false hides it for pages that never scroll
    this.stripEl.hidden = this.opts.scrollStrip === false;
    // option controls: Pause, Menu and ▲ ▼ go into the page's element (its layout places
    // them; each fills its grid or flex cell) instead of fixed at the screen edge.
    if (this.opts.controls) {
      const dock = (this.dock = document.createElement("div"));
      dock.dataset.gazectlUi = ""; dock.className = "gz-docked";
      dock.append(this.pauseEl, this.menuBtn, this.stripEl);
      this.opts.controls.append(dock);
    }
    this._offState = this.on("state", ({ state }) => {
      if (!this.pauseEl) return;
      this.stripEl.hidden = state === "paused" || this.opts.scrollStrip === false;
      this.menuBtn.hidden = state === "paused";
      if (state !== "on") this.closeMenu();
      this.pauseEl.textContent = t(state === "paused" ? "Resume eye control" : "Pause eye control");
      this.pauseEl.classList.toggle("gz-paused", state === "paused");
      this.live.textContent = t({ on: "Eye control on", paused: "Eye control paused", calibrating: "Calibrating" }[state] ?? "");
    });
  }

  _draw() {
    if (!this.cursor) return;
    const p = this.gaze;
    this.cursor.style.display = p && (this.state === "on" || this.state === "paused") ? "block" : "none";
    if (p) this.cursor.style.transform = `translate(${p.x}px,${p.y}px)`;
    this.cursor.style.setProperty("--p", this.dwell?.progress ?? 0);
    const hot = this.snapped?.el ?? (this.snapped ? this.pauseEl : null);   // scroll tiles carry their el
    if (hot !== this.hotEl) { this.hotEl?.classList.remove("gz-hot"); hot?.classList.add("gz-hot"); this.hotEl = hot; }
  }

  _key(e) {
    if (e.key !== "Escape") return;
    const now = performance.now();
    this.escs = [...this.escs.filter((t) => now - t < 1500), now];
    if (this.escs.length >= 3) { this.escs = []; this.disable(); }   // a carer's always-works off switch
  }

  _teardown() {
    cancelAnimationFrame(this.raf); clearInterval(this._scan);
    removeEventListener("keydown", this._onKey, true);
    this.lm?.close?.(); this.lm = null; this.worker = null;
    this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.video = null;
    try { this.ws?.close(); } catch {} this.ws = null;
    this.hotEl?.classList.remove("gz-hot"); this.hotEl = null;
    this._offState?.(); this.ui?.remove(); this.dock?.remove(); this.dock = null; this.ui = this.cursor = this.pauseEl = this.stripEl = this.upEl = this.downEl = this.menuBtn = this.toastEl = null;
    this.fatigue = null; this._fatigueSlow = 0;   // a new session gets a new baseline
    this.menuEl = null; this.menu = null;
    this.calLayer?.remove(); this.calLayer = null;
    this.snapped = null; this.gaze = null; this.dwell = null; this.source = null;
  }
}

export const GazeCtl = new GazeCtlImpl();
