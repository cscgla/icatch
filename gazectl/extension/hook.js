// Runs in the PAGE's JavaScript world at document_start (manifest "world": "MAIN").
// Marks elements that get a click-type listener directly, so "div soup" buttons
// (a <span> with addEventListener('click') and no role) become visible to content.js.
// It only sets a data attribute; it never reads page data or changes behaviour.
(() => {
  const CLICKY = new Set(["click", "mousedown", "mouseup", "pointerdown", "pointerup"]);
  const orig = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    try {
      // document/body-level listeners are event delegation for the whole page, not a button.
      if (CLICKY.has(type) && this instanceof Element && this !== document.body && this !== document.documentElement) {
        this.setAttribute("data-gz-click", "");
      }
    } catch (e) { /* never break the page */ }
    return orig.call(this, type, fn, opts);
  };
})();
