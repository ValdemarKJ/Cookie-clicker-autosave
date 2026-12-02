// Isolated content script: passes messages between the game page (hook.js)
// and the extension's background worker. May be injected twice (declared
// content script + injection into an already-open tab), so it runs once only.
(() => {
  if (window.__cookieCloudRelay) return;
  window.__cookieCloudRelay = true;

  const TAG = 'cookie-cloud-saves';

  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.source !== TAG || ev.data.dir !== 'to-ext') return;
    if (ev.data.type === 'save' && typeof ev.data.code === 'string') {
      chrome.runtime.sendMessage({ type: 'gameSaved', code: ev.data.code, bakery: ev.data.bakery }).catch(() => {});
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && (msg.type === 'saveNow' || msg.type === 'load')) {
      window.postMessage({ source: TAG, dir: 'to-page', type: msg.type, code: msg.code }, location.origin);
      sendResponse({ ok: true });
    }
  });
})();
