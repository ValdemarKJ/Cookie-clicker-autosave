// Runs in the game's own page (MAIN world). Wraps Game.WriteSave so every
// real save (autosave every 60 s, Ctrl+S, the Options "Save" button) is
// passed on to the extension. It never changes how the game saves.
(() => {
  if (window.__cookieCloudHook) return; // already running in this page
  window.__cookieCloudHook = true;
  const TAG = 'cookie-cloud-saves';

  function post(type, payload) {
    window.postMessage({ source: TAG, dir: 'to-ext', type, ...payload }, location.origin);
  }

  function install() {
    const G = window.Game;
    if (!G || typeof G.WriteSave !== 'function' || !G.ready) return false;
    if (G.WriteSave.__cloudWrapped) return true;

    const original = G.WriteSave;
    const wrapped = function (type) {
      const result = original.apply(this, arguments);
      // Only the default call (no type) is a real save; types 1-3 just build strings.
      if (type === undefined || type === 0) {
        try {
          const code = original.call(G, 1); // same escaped text as Options > Export save
          post('save', { code, bakery: String(G.bakeryName || 'Bakery') });
        } catch (e) {
          console.warn('[Cookie Cloud Saves] could not read save', e);
        }
      }
      return result;
    };
    wrapped.__cloudWrapped = true;
    G.WriteSave = wrapped;
    post('ready', {});
    return true;
  }

  // Messages from the extension (relay.js): load a save or save right now.
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.source !== TAG || ev.data.dir !== 'to-page') return;
    const G = window.Game;
    if (!G || !G.ready) return;
    try {
      if (ev.data.type === 'saveNow') {
        G.toSave = true; // picked up by the game's next logic tick, like Ctrl+S
      } else if (ev.data.type === 'load' && typeof ev.data.code === 'string') {
        const ok = G.ImportSaveCode ? G.ImportSaveCode(ev.data.code) : G.LoadSave(ev.data.code);
        if (ok !== false) {
          G.toSave = true; // write the loaded save to the browser too
          if (G.Notify) G.Notify('Cloud save loaded', 'Loaded from Google Drive.', '', 3);
        }
      }
    } catch (e) {
      console.warn('[Cookie Cloud Saves] action failed', e);
    }
  });

  if (!install()) {
    const timer = setInterval(() => { if (install()) clearInterval(timer); }, 500);
  }
})();
