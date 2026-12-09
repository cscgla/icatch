// Owns the single WebSocket to the desktop app.
// Why here and not in the content script: one connection for the whole browser
// instead of one per tab, and page Content-Security-Policies can't block it.
const URL_ = "ws://127.0.0.1:8765";
let ws = null;
let activeTabId = null;

function connect() {
  try {
    ws = new WebSocket(URL_);
  } catch (e) {
    setTimeout(connect, 3000);
    return;
  }
  ws.onmessage = async (ev) => {
    // Commands from the app (click / set_text / scroll / back) go to the visible tab only.
    const msg = JSON.parse(ev.data);
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab) chrome.tabs.sendMessage(tab.id, msg).catch(() => {});
  };
  ws.onclose = () => { ws = null; setTimeout(connect, 3000); };  // app may start after Chrome
  ws.onerror = () => {};
}
connect();

// Keep-alive: MV3 service workers sleep after ~30 s idle; WebSocket traffic keeps
// them awake (Chrome 116+), so ping while connected.
setInterval(() => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: "ping" })); }, 20000);

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!ws || ws.readyState !== 1) return;
  // Only forward targets from the tab the user can actually see; background tabs
  // would put invisible snap targets on top of the visible page.
  if (msg.type === "targets" && sender.tab && sender.tab.id !== activeTabId) return;
  ws.send(JSON.stringify(msg));
});

async function refreshActive() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  activeTabId = tab ? tab.id : null;
  if (tab) chrome.tabs.sendMessage(tab.id, { type: "rescan" }).catch(() => {});
}
chrome.tabs.onActivated.addListener(refreshActive);
chrome.windows.onFocusChanged.addListener((winId) => {
  if (winId === chrome.windows.WINDOW_ID_NONE && ws && ws.readyState === 1) {
    // Chrome lost focus to another app: tell the desktop to stop snapping to web elements.
    ws.send(JSON.stringify({ type: "targets", focused: false, items: [] }));
  } else refreshActive();
});
refreshActive();
