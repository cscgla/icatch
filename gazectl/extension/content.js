// Reports clickable elements (in screen coordinates) and executes clicks/typing.
(() => {
  const SELECTOR = [
    "a[href]", "button", "input:not([type=hidden])", "select", "textarea", "summary",
    "[role=button]", "[role=link]", "[role=tab]", "[role=menuitem]", "[role=option]",
    "[role=checkbox]", "[role=switch]", "[role=textbox]", "[role=row]", "[role=listitem]", "[role=treeitem]",
    // ^ rows matter: WhatsApp Web's chat list uses a roving tabindex (only one row
    //   has tabindex=0), so without role=row gaze could see just one chat (live-tested).
    "[contenteditable=true]", "[contenteditable='']", "[onclick]", "[tabindex]:not([tabindex='-1'])", "[data-gz-click]",
  ].join(",");
  const PAYMENT = /\b(pay|paynow|transfer|send money|checkout|check out|place order|buy|purchase|top ?up|withdraw|donate)\b/i;
  const RISKY = /\b(send|pay|buy|purchase|checkout|place order|delete|remove|transfer|confirm|post|publish|call)\b/i;
  const byId = new Map();
  let nextId = 1;

  // innerText forces layout and was the next-biggest scan cost; labels of buttons and
  // links rarely change within a couple of seconds, so cache them (not editables, whose
  // text is exactly what changes as the user types).
  const labelCache = new WeakMap();
  function label(el) {
    if (isEditable(el)) return computeLabel(el);
    const hit = labelCache.get(el), now = performance.now();
    if (hit && now - hit.t < 2000) return hit.v;
    const v = computeLabel(el);
    labelCache.set(el, { v, t: now });
    return v;
  }

  function computeLabel(el) {
    const img = el.querySelector && el.querySelector("img[alt]:not([alt='']), svg title, [aria-label], [title]");
    // Icon-only buttons (cart, logo, close) are common; borrow the icon's alt/title so
    // the AI and the screen reader-style "read aloud" have something to say.
    const inner = img ? (img.getAttribute("alt") || img.getAttribute("aria-label") || img.getAttribute("title") ||
                         img.textContent) : "";
    let s = (el.getAttribute("aria-label") || el.innerText || el.value || el.placeholder ||
             el.title || el.alt || el.name || inner || "").trim();
    // Thumbnail links (YouTube Shorts: 4 of 49 targets in live testing) have no text
    // of their own; the title sits in a sibling. Borrow a short ancestor caption.
    // Only for media links, and only from an ancestor holding no other target, or an
    // empty <input> would be named after the whole page (caught by the fixture test).
    if (!s && !isEditable(el) && el.querySelector && el.querySelector("img, picture, video, canvas, svg")) {
      for (let a = el.parentElement, k = 0; !s && a && k < 3; a = a.parentElement, k++) {
        const t = (a.innerText || "").trim();
        if (t && t.length <= 120 && a.querySelectorAll(SELECTOR).length <= 1) s = t;
      }
    }
    return s.replace(/\s+/g, " ").slice(0, 80);
  }

  function isEditable(el) {
    return el.isContentEditable || el.tagName === "TEXTAREA" ||
      (el.tagName === "INPUT" && !/^(button|submit|checkbox|radio|reset|image|file|range|color)$/i.test(el.type)) ||
      el.getAttribute("role") === "textbox";
  }

  // Convert viewport CSS px -> screen DIPs (what Qt calls logical px).
  // Chrome gives the window position in DIPs, page rects in CSS px; the ratio between
  // outer and inner width recovers the page zoom. The browser toolbar height is
  // whatever is left of outerHeight after the page.
  function toScreen() {
    const zoom = Math.max(0.25, window.outerWidth / window.innerWidth) || 1;
    const z = Math.abs(zoom - 1) < 0.03 ? 1 : zoom;  // window border makes this ~1.01 at 100%
    const border = Math.max(0, (window.outerWidth - window.innerWidth * z) / 2);
    const top = window.screenY + (window.outerHeight - window.innerHeight * z) - border;
    const left = window.screenX + border;
    return (r) => ({ x: left + r.left * z, y: top + r.top * z, w: r.width * z, h: r.height * z });
  }

  // A covering element that sits in the same small widget is decoration, not a
  // blocker: YouTube lays a placeholder <div> over its search <input>, and a naive
  // occlusion test hid the search box from gaze entirely (found in live testing).
  function sameWidget(el, top) {
    const p = el.parentElement, gp = p && p.parentElement;
    return (p && p.contains(top)) || (gp && gp.contains(top) && gp.getBoundingClientRect().height < 120);
  }

  // elementFromPoint sometimes returns a zero-size element (seen on YouTube: an empty
  // <div> "covering" the search box). Only count a hit as occluding if it really has
  // area at that point.
  function covers(top, x, y) {
    const r = top.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  // Only short, button-like labels count as risky. A Wikipedia link reading
  // "entrepot trading post" is not a Post button (another live-testing false positive).
  function isRisky(el, lbl) {
    const buttonish = el.tagName === "BUTTON" || el.getAttribute("role") === "button" ||
      (el.tagName === "INPUT" && /submit|button/i.test(el.type));
    return buttonish && lbl.split(" ").length <= 4 && RISKY.test(lbl);
  }

  // Text around a risky button (amount, recipient, scary words) for the desktop risk
  // check. Only for risky controls, only a few hundred characters, and it never leaves
  // the machine: it goes to 127.0.0.1, where the risk rules run offline.
  function riskContext(el) {
    const box = el.closest("form, dialog, [role=dialog], [role=alertdialog], main, section, article") || document.body;
    return (box.innerText || "").replace(/\s+/g, " ").slice(0, 600);
  }

  // Drop a target nested inside another target of about the same size (a <button>
  // inside an <a>): two overlapping targets make the dwell ring flicker between them.
  // Walks each element's ancestors (O(n x depth)) rather than comparing every pair:
  // the pairwise version was 160k contains() calls at the 400-target cap.
  function dedupe(els, items) {
    const idx = new Map(els.map((e, i) => [e, i]));
    return items.filter((it, i) => {
      for (let a = els[i].parentElement, k = 0; a && k < 12; a = a.parentElement, k++) {
        const j = idx.get(a);
        if (j !== undefined && j !== i) {
          const o = items[j];
          if (o.w * o.h <= it.w * it.h * 1.5) return false;
        }
      }
      return true;
    });
  }

  // Fallback for "div soup" that hook.js can't see (React and friends attach one
  // listener at the root and dispatch from there). Many sites (CNA's Search and Sign in, found in live testing) make a
  // <span> clickable with a JS listener and cursor:pointer, with no semantic marker the
  // selector can see. Probe a coarse grid of points and keep the outermost
  // cursor:pointer ancestor of each hit. ~600 probes cost a few ms on a laptop.
  function pointerTargets(seen) {
    const out = [];
    const cursorOf = new Map();
    // Finer grid in the top 160 px where small header icons (search, sign-in) live;
    // coarse below, where clickable things are usually bigger cards.
    const pts = [];
    for (let y = 8; y < Math.min(160, window.innerHeight); y += 16)
      for (let x = 12; x < window.innerWidth; x += 24) pts.push([x, y]);
    for (let y = 184; y < window.innerHeight; y += 56)
      for (let x = 28; x < window.innerWidth; x += 56) pts.push([x, y]);
    for (const [x, y] of pts) {
      {
        const hit = document.elementFromPoint(x, y);
        if (!hit || hit.closest(SELECTOR)) continue;
        let p = null;
        for (let a = hit, k = 0; a && a !== document.body && k < 6; a = a.parentElement, k++) {
          // Neighbouring probe points mostly hit the same few ancestors; caching the
          // style lookup was the bulk of the probe's 55-65 ms on Google/YouTube.
          let cur = cursorOf.get(a);
          if (cur === undefined) { cur = getComputedStyle(a).cursor; cursorOf.set(a, cur); }
          if (cur === "pointer") p = a; else if (p) break;
        }
        if (!p || seen.has(p)) continue;
        const r = p.getBoundingClientRect();
        if (r.width * r.height > window.innerWidth * window.innerHeight * 0.25) continue;  // a whole clickable card/background
        seen.add(p);
        out.push(p);
      }
    }
    return out;
  }

  // Intersection over the smaller rectangle: 1 when one sits inside the other.
  function overlap(a, b) {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w <= 0 || h <= 0 ? 0 : (w * h) / Math.min(a.w * a.h, b.w * b.h);
  }

  let probed = [];
  let probePending = false;
  let lastProbe = -1e9;
  let lastScanMs = 0;

  function scan() {
    const t0 = performance.now();
    if (document.visibilityState !== "visible") return;
    const conv = toScreen();
    const items = [];
    const els = [];
    const vw = window.innerWidth, vh = window.innerHeight;
    for (const el of document.querySelectorAll(SELECTOR)) {
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw) continue;
      // Skip elements hidden behind others (cookie banners, modals) - the user can't
      // see them, so snapping to them would feel like the cursor is haunted.
      const cx = Math.min(vw - 1, Math.max(0, r.left + r.width / 2));
      const cy = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
      const top = document.elementFromPoint(cx, cy);
      if (top && top !== el && !el.contains(top) && !top.contains(el) && !sameWidget(el, top) && covers(top, cx, cy)) continue;
      if (!el.dataset.gzId) el.dataset.gzId = "c" + nextId++;
      byId.set(el.dataset.gzId, el);
      const s = conv(r);
      const lbl = label(el);
      els.push(el);
      const risky = isRisky(el, lbl) || (PAYMENT.test(lbl) && lbl.split(" ").length <= 5);
      items.push({ id: el.dataset.gzId, ...s, label: lbl, role: el.getAttribute("role") || el.tagName.toLowerCase(),
                   editable: isEditable(el), risky, ctx: risky ? riskContext(el) : undefined });
      if (items.length >= 400) break;
    }
    // The probe costs 50-65 ms on Google/YouTube (measured live), far too long to run
    // inside every scan: it runs on its own, in idle time, at most every 3 s, and the
    // scan reuses its finds.
    if (performance.now() - lastProbe > 3000 && !probePending) {
      probePending = true;
      const seen = new Set(els);
      const run = () => {
        probePending = false;
        probed = pointerTargets(seen);
        lastProbe = performance.now();
      };
      (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(run, { timeout: 1000 });
    }
    const known = items.slice();
    const elSet = new Set(els);
    for (const el of probed.filter((e) => e.isConnected && !elSet.has(e))) {
      if (items.length >= 400) break;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      // YouTube wraps each video's <a> in a cursor:pointer renderer, so the probe
      // re-found every video as a second, overlapping target (live test). Two targets
      // on one thing make the picker ask needlessly; keep the semantic one.
      const s = conv(r);
      if (known.some((o) => overlap(o, s) > 0.5)) continue;
      if (!el.dataset.gzId) el.dataset.gzId = "c" + nextId++;
      byId.set(el.dataset.gzId, el);
      const lbl = label(el);
      els.push(el);
      items.push({ id: el.dataset.gzId, ...s, label: lbl, role: "pointer", editable: false, risky: false });
    }
    lastScanMs = performance.now() - t0;
    chrome.runtime.sendMessage({ type: "targets", focused: document.hasFocus(), url: location.href,
                                 title: document.title, dpr: window.devicePixelRatio,
                                 items: dedupe(els, items) }).catch(() => {});
  }

  // Rescan on anything that moves elements, throttled to ~2.5 Hz: scanning a big page
  // costs 5-20 ms and must not make scrolling janky.
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    // Back off on heavy pages: Gmail scans took ~330 ms in live testing, and scanning
    // every 400 ms would eat most of a CPU core. Keep scanning under ~25% of the time.
    setTimeout(() => { pending = false; scan(); }, Math.max(400, lastScanMs * 4));
  }
  ["scroll", "resize", "focus", "blur", "visibilitychange"].forEach((e) => window.addEventListener(e, schedule, true));
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true, attributes: true,
                                                                     attributeFilter: ["class", "style", "hidden"] });
  setInterval(schedule, 1500);  // window moved (no DOM event for that)
  schedule();

  // Click the *deepest* element at the target's centre with a full pointer/mouse
  // sequence. el.click() on an outer row doesn't reach listeners on its children, and
  // apps like WhatsApp Web open a chat on pointer/mouse-down, not on "click".
  function pressElement(el) {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    const t = hit && el.contains(hit) ? hit : el;
    const o = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 };
    el.focus({ preventScroll: true });
    t.dispatchEvent(new PointerEvent("pointerdown", o));
    t.dispatchEvent(new MouseEvent("mousedown", o));
    t.dispatchEvent(new PointerEvent("pointerup", o));
    t.dispatchEvent(new MouseEvent("mouseup", o));
    t.dispatchEvent(new MouseEvent("click", o));
  }

  function setText(el, text) {
    el.focus();
    if (el.isContentEditable) {
      // execCommand goes through the editor's own input pipeline, which is the only
      // thing React/Lexical editors (WhatsApp Web, Gmail) actually listen to.
      document.execCommand("selectAll", false, null);
      document.execCommand("insertText", false, text);
    } else {
      // Setting .value directly is ignored by React; use the native setter + input event.
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, text);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "rescan") return scan();
    if (msg.type === "click") {
      const el = byId.get(msg.id);
      if (!el) return;
      pressElement(el);
      schedule();
    } else if (msg.type === "set_text") {
      const el = (msg.id && byId.get(msg.id)) || document.activeElement;
      if (el) setText(el, msg.text);
    } else if (msg.type === "scroll") {
      window.scrollBy({ top: msg.dy, behavior: "smooth" });
    } else if (msg.type === "back") {
      history.back();
    }
  });
})();
