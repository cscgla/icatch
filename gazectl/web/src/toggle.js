// <gazectl-toggle>: the on/off control a web app puts in its settings, modelled on
// Windows Settings > Accessibility > Eye control: one switch, a plain explanation of
// what turning it on does (camera, stays on this device), a status line, and the
// ways back out. Operable by mouse, keyboard and - once on - by gaze itself.
import { GazeCtl, CONTROLS } from "./gazectl.js";
import { t, setLang } from "./i18n.js";
import { stats, exportSettings, importSettings } from "./caregiver.js";

const STATUS = {
  off: "Off",
  starting: "Starting… allow the camera when the browser asks",
  calibrating: "Calibrating: look at each dot",
  on: "On: look at a button to select it",
  paused: "Paused: look at Resume to continue",
  reconnecting: "Reconnecting to the gazectl desktop app…",
  error: "Could not start",
};

const FLAGS = [
  ["confirmRisky", "Ask before Pay, Send, Delete…"], ["picker", "“Which one?” for links close together"],
  ["keyboard", "Gaze keyboard for text fields"], ["reading", "Reading mode (scroll while reading)"], ["speak", "Speak what is selected"],
];
const FLAG_DEFAULT = { confirmRisky: true, picker: true, keyboard: true, reading: false, speak: false, metrics: false };
function flag(k) { try { const v = localStorage.getItem("gazectl.opt." + k); return v == null ? FLAG_DEFAULT[k] : v === "1"; } catch { return FLAG_DEFAULT[k]; } }

// Server-side rendering (Next.js) evaluates this module where HTMLElement does not
// exist; the element is only defined in the browser (customElements check below).
const Base = typeof HTMLElement === "undefined" ? class {} : HTMLElement;

export class GazeCtlToggle extends Base {
  static get observedAttributes() { return ["source", "dwell"]; }

  /** Last 7 days of use and the accuracy at each recent calibration. */
  _usage() {
    const s = stats(), days = Object.keys(s.days).sort().slice(-7).reverse(), u = this.shadowRoot.getElementById("usage");
    const rows = days.map((d) => `<tr><th scope="row">${d}</th><td>${s.days[d].selections || 0}</td><td>${s.days[d].minutes || 0}</td><td>${s.days[d].help || 0}</td></tr>`).join("");
    const cal = s.cal.slice(-5).reverse().map((c) => `${new Date(c.t).toISOString().slice(0, 10)}: ~${c.px} px`).join(" · ");
    u.innerHTML = (rows ? `<table><caption>${t("Use, last 7 days")}</caption><tr><th scope="col">${t("Day")}</th><th scope="col">${t("Selections")}</th><th scope="col">${t("Minutes")}</th><th scope="col">${t("Help calls")}</th></tr>${rows}</table>` : `<p>${t("No use recorded yet.")}</p>`)
      + `<p>${t("Accuracy at recent calibrations (lower is better)")}: ${cal || "–"}</p>`;
  }

  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    setLang(this.getAttribute("lang") || GazeCtl.opts.lang || document.documentElement.lang || navigator.language);
    root.innerHTML = `
      <style>
        :host{display:block;font:16px/1.45 system-ui,sans-serif;color:inherit;max-width:40em}
        .row{display:flex;align-items:center;gap:14px}
        .sw{position:relative;width:64px;height:34px;flex:none;border-radius:17px;border:2px solid currentColor;background:transparent;cursor:pointer;padding:0}
        .sw::after{content:"";position:absolute;top:4px;left:4px;width:22px;height:22px;border-radius:50%;background:currentColor;transition:left .15s}
        .sw[aria-checked=true]{background:#0b5cd5;border-color:#0b5cd5;color:#fff}
        .sw[aria-checked=true]::after{left:34px}
        .sw:focus-visible{outline:3px solid #ffbf00;outline-offset:3px}
        .sw[disabled]{opacity:.5;cursor:progress}
        label{font-weight:650;font-size:1.1em;cursor:pointer}
        .st{font-size:.95em;opacity:.85}
        .st.err{color:#c62828;opacity:1}
        details{margin-top:10px} summary{cursor:pointer}
        .acts{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
        .acts button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer}
        select{font:inherit;padding:6px}
        table{border-collapse:collapse;margin-top:6px} th,td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid #8884} th{font-weight:600;width:42%}
      </style>
      <div class="row">
        <button class="sw" id="sw" role="switch" aria-checked="false" aria-labelledby="lbl" aria-describedby="st help"></button>
        <div><label id="lbl" for="sw">${t("Eye control")}</label><div class="st" id="st" role="status" aria-live="polite">${t("Off")}</div></div>
      </div>
      <p id="help">${t("Use your eyes to select buttons and links on this site: look at one and hold your gaze until the ring fills.")}
      ${t("Turning this on uses your camera. Video is processed only on this device and is never sent anywhere.")}
      ${t("To turn it off: this switch, the Pause eye control tile, or press Esc three times.")}</p>
      <div class="acts" id="acts" hidden><button id="recal" type="button">${t("Recalibrate")}</button><button id="menu" type="button">${t("Open menu")}</button></div>
      <details id="controls"><summary>${t("Controls: what your eyes can do")}</summary>
        <table>${CONTROLS.map(([a, b]) => `<tr><th scope="row">${t(a)}</th><td>${t(b)}</td></tr>`).join("")}</table></details>
      <details><summary>${t("Options")}</summary>
        <p><label for="src" style="font-weight:400;font-size:1em">${t("Eye tracker:")}</label>
        <select id="src">
          <option value="auto">Automatic (gazectl desktop app if running, else this camera)</option>
          <option value="camera">This browser and camera</option>
          <option value="desktop">gazectl desktop app</option>
        </select></p>
        <p><label for="dw" style="font-weight:400;font-size:1em">${t("Dwell time:")}</label>
        <select id="dw"><option>0.8</option><option selected>1.0</option><option>1.3</option><option>1.6</option><option>2.0</option></select> ${t("seconds")}</p>
        ${FLAGS.map(([k, label]) => `<p><label style="font-weight:400;font-size:1em"><input type="checkbox" data-flag="${k}"> ${t(label)}</label></p>`).join("")}
        ${GazeCtl.opts.metricsUrl ? `<p><label style="font-weight:400;font-size:1em"><input type="checkbox" data-flag="metrics"> ${t("Share anonymous accuracy numbers (no video, no face data)")}</label></p>` : ""}
      </details>
      <details id="care"><summary>${t("For caregivers")}</summary>
        <div id="usage"></div>
        <p><button type="button" id="copycode">${t("Copy settings code")}</button></p>
        <p><label for="code" style="font-weight:400;font-size:1em">${t("Paste a settings code:")}</label>
        <input id="code" size="28" autocomplete="off"> <button type="button" id="applycode">${t("Apply")}</button></p>
        <p id="codemsg" role="status" aria-live="polite"></p>
      </details>`;
    const $ = (id) => root.getElementById(id);
    this.sw = $("sw"); this.st = $("st"); this.acts = $("acts");
    try {
      $("src").value = localStorage.getItem("gazectl.source.choice") || this.getAttribute("source") || "auto";
      $("dw").value = localStorage.getItem("gazectl.dwell") || this.getAttribute("dwell") || "1.0";
    } catch {}
    // Caregiver settings: saved in this browser, applied at once and on every start.
    root.querySelectorAll("input[data-flag]").forEach((cb) => {
      const k = cb.dataset.flag;
      cb.checked = flag(k);
      cb.onchange = () => { try { localStorage.setItem("gazectl.opt." + k, cb.checked ? "1" : "0"); } catch {}
        GazeCtl.configure({ [k]: cb.checked }); if (k === "reading" && GazeCtl.isEnabled()) GazeCtl._setReading(cb.checked); };
    });
    $("src").onchange = (e) => { try { localStorage.setItem("gazectl.source.choice", e.target.value); } catch {} };
    $("dw").onchange = (e) => { try { localStorage.setItem("gazectl.dwell", e.target.value); } catch {} if (GazeCtl.dwell) GazeCtl.dwell.dwellS = +e.target.value; };
    $("recal").onclick = () => GazeCtl.calibrate();
    $("care").ontoggle = () => $("care").open && this._usage();
    $("copycode").onclick = async () => {
      const c = exportSettings(); $("code").value = c;
      try { await navigator.clipboard.writeText(c); $("codemsg").textContent = t("Copied. Send it to the user's device and paste it there."); }
      catch { $("codemsg").textContent = t("Copy the code from the box."); }
    };
    $("applycode").onclick = () => {
      try { const n = importSettings($("code").value); $("codemsg").textContent = `${t("Settings applied")}: ${n.length}. ${t("They take effect the next time eye control starts.")}`; }
      catch { $("codemsg").textContent = t("That is not a gazectl settings code."); }
    };
    $("menu").onclick = () => GazeCtl.openMenu();
    this.sw.onclick = () => this.toggle();
    this._off = GazeCtl.on("state", (s) => this._render(s));
    this._render({ state: GazeCtl.state });
    // Restore the user's choice: a page reload must not silently switch eye control off
    // for someone who depends on it (the camera prompt is remembered by the browser).
    this._src = $("src"); this._dw = $("dw");
    if (this.hasAttribute("restore") && GazeCtl.preferred && !GazeCtl.isEnabled()) this.toggle();
  }

  disconnectedCallback() { this._off?.(); }

  async toggle() {
    if (GazeCtl.isEnabled()) return GazeCtl.disable();
    try {
      await GazeCtl.enable({ source: this._src?.value || "auto", dwell: +(this._dw?.value || 1), ...Object.fromEntries(FLAGS.map(([k]) => [k, flag(k)])) });
    } catch { /* shown via the state event */ }
  }

  _render({ state, error, source }) {
    if (!this.sw) return;
    const on = state !== "off" && state !== "error";
    this.sw.setAttribute("aria-checked", String(on));
    this.sw.disabled = state === "starting";
    this.st.textContent = state === "error" ? `${t(STATUS.error)}: ${error}` : t(STATUS[state]) + (on && source === "desktop" ? " (desktop app)" : "");
    this.st.classList.toggle("err", state === "error");
    this.acts.hidden = !(state === "on" || state === "paused");
    this.dispatchEvent(new CustomEvent("change", { detail: { state, enabled: on } }));
  }
}

if (typeof customElements !== "undefined" && !customElements.get("gazectl-toggle")) customElements.define("gazectl-toggle", GazeCtlToggle);
