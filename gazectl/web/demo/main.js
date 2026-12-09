import { GazeCtl } from "../src/index.js";
import "../src/toggle.js";   // defines <gazectl-toggle>

const settings = document.getElementById("settings"), open = document.getElementById("openSettings");
const show = (v) => { settings.hidden = !v; open.setAttribute("aria-expanded", String(v)); };
open.onclick = () => show(settings.hidden);
document.getElementById("closeSettings").onclick = () => show(false);

const log = document.getElementById("log");
document.querySelectorAll("[data-say]").forEach((b) => (b.onclick = () => (log.textContent = `Selected: ${b.dataset.say}`)));
document.getElementById("msg").onsubmit = (e) => { e.preventDefault(); log.textContent = "Message sent (demo)"; };
GazeCtl.on("state", (s) => { document.body.dataset.gazectl = s.state; });
window.GazeCtl = GazeCtl;   // for the Playwright test
import { BlazeGaze } from "../src/blazegaze.js";
window.__gazectlBlaze = BlazeGaze;   // eye-model test
