const $ = (id) => document.getElementById(id);
const send = (msg) => chrome.runtime.sendMessage(msg);

function ago(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(t).toLocaleDateString();
}

function setStatus(text, kind) {
  const el = $('status');
  el.textContent = text;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

async function refreshStatus() {
  const r = await send({ type: 'status' });
  const st = (r && r.status) || {};
  $('connect').hidden = !st.needsAuth && !!(st.lastSave || st.connected);
  $('connect').textContent = st.connected ? 'Reconnect Google Drive' : 'Connect Google Drive';
  $('saveNow').disabled = !r.gameOpen;
  $('saveNow').title = r.gameOpen ? 'Save the game and upload it' : 'Open Cookie Clicker first';

  if (st.needsAuth) setStatus('Not connected to Google Drive. Click Connect.', 'warn');
  else if (st.error && (!st.lastSave || st.error.time > st.lastSave.time)) setStatus(`Last upload failed: ${st.error.msg}`, 'err');
  else if (st.lastSave) setStatus(`Last cloud save ${ago(st.lastSave.time)} ✓`, 'ok');
  else setStatus(r.gameOpen ? 'Waiting for the game to save…' : 'Open Cookie Clicker to start saving.');
  return st;
}

async function refreshList() {
  const list = $('list');
  const r = await send({ type: 'list' });
  list.textContent = '';
  if (!r.ok) {
    list.innerHTML = '<li class="empty"></li>';
    list.firstChild.textContent = r.needsAuth ? 'Connect to see your saves' : 'Could not load saves';
    return;
  }
  if (!r.files.length) {
    list.innerHTML = '<li class="empty">No cloud saves yet</li>';
    return;
  }
  const gameOpen = !$('saveNow').disabled;
  r.files.forEach((f, i) => {
    const li = document.createElement('li');
    if (i === 0) li.className = 'newest';
    const info = document.createElement('div');
    info.className = 'info';
    const when = document.createElement('div');
    when.className = 'when';
    when.textContent = new Date(f.createdTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
    const who = document.createElement('div');
    who.className = 'who';
    who.textContent = (f.appProperties && f.appProperties.bakery) || f.name;
    info.append(when, who);

    const btn = document.createElement('button');
    btn.className = 'fancy small';
    btn.textContent = 'Load';
    btn.disabled = !gameOpen;
    btn.title = gameOpen ? 'Load this save into the open game' : 'Open Cookie Clicker first';
    btn.onclick = async () => {
      // two-click confirm: first click asks, second click loads
      if (btn.dataset.armed !== '1') {
        btn.dataset.armed = '1';
        btn.textContent = 'Sure?';
        setStatus('Loading replaces your current progress. Click "Sure?" to confirm.', 'warn');
        setTimeout(() => { btn.dataset.armed = ''; btn.textContent = 'Load'; }, 4000);
        return;
      }
      btn.dataset.armed = '';
      btn.textContent = 'Load';
      btn.disabled = true;
      const res = await send({ type: 'loadSave', id: f.id });
      setStatus(res.ok ? 'Save loaded into the game ✓' : `Load failed: ${res.error}`, res.ok ? 'ok' : 'err');
      btn.disabled = false;
    };
    li.append(info, btn);
    list.append(li);
  });

  const link = await send({ type: 'folderLink' });
  if (link.url) {
    $('openFolder').hidden = false;
    $('openFolder').onclick = () => chrome.tabs.create({ url: link.url });
  }
}

$('connect').onclick = async () => {
  setStatus('Connecting…');
  const r = await send({ type: 'connect' });
  if (!r.ok) setStatus(`Could not connect: ${r.error}`, 'err');
  else { await refreshStatus(); setStatus('Connected to Google Drive ✓', 'ok'); }
  refreshList();
};

$('saveNow').onclick = async () => {
  $('saveNow').disabled = true;
  const r = await send({ type: 'saveNow' });
  if (!r.ok) { setStatus(r.error, 'err'); $('saveNow').disabled = false; return; }
  setStatus('Saving…');
  // the game saves on its next tick; give the upload a moment, then refresh
  setTimeout(async () => { await refreshStatus(); refreshList(); }, 3500);
};

// keep the status line live while the popup is open
chrome.storage.onChanged.addListener((changes) => {
  if (changes.status) { refreshStatus(); refreshList(); }
});

(async () => {
  await refreshStatus();
  refreshList();
})();
