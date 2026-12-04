const $ = (id) => document.getElementById(id);
const send = (msg) => chrome.runtime.sendMessage(msg);

// 24-hour clock regardless of the browser's locale
const dateFmt = new Intl.DateTimeFormat(undefined, {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

let gameOpen = false;
let intervalMin = 0;
let lastUpload = 0;

function spanText(min) {
  const total = min * 10;
  return total < 60 ? `about ${total} minutes` : `about ${+(total / 60).toFixed(1)} hours`;
}

function ago(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return dateFmt.format(new Date(t));
}

function setStatus(text, kind) {
  const el = $('status');
  el.textContent = text;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

// Two-click confirm: first click arms the button, second click runs it.
function armed(btn, label, warning) {
  if (btn.dataset.armed === '1') {
    btn.dataset.armed = '';
    btn.textContent = btn.dataset.label;
    return true;
  }
  btn.dataset.armed = '1';
  btn.dataset.label = btn.textContent;
  btn.textContent = label;
  if (warning) setStatus(warning, 'warn');
  setTimeout(() => { if (btn.dataset.armed) { btn.dataset.armed = ''; btn.textContent = btn.dataset.label; } }, 4000);
  return false;
}

// ---------- tabs ----------

document.querySelectorAll('.tab').forEach((tab) => {
  tab.onclick = () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    for (const name of ['recent', 'favs', 'settings']) $('tab-' + name).hidden = name !== tab.dataset.tab;
    if (tab.dataset.tab === 'settings') loadSettings();
  };
});

// ---------- status ----------

async function refreshStatus() {
  const r = await send({ type: 'status' });
  const st = (r && r.status) || {};
  gameOpen = !!r.gameOpen;
  intervalMin = r.intervalMin || 0;
  lastUpload = r.lastUpload || 0;
  $('recentHint').textContent = intervalMin
    ? `Your 10 newest saves, ${intervalMin} min apart (${spanText(intervalMin)} of history). Older ones are deleted. ★ a save to keep it forever.`
    : 'Your 10 newest saves. Older ones are deleted. ★ a save to keep it forever.';
  $('connect').hidden = !st.needsAuth && !!(st.lastSave || st.connected);
  $('connect').textContent = st.connected ? 'Reconnect Google Drive' : 'Connect Google Drive';
  $('saveNow').disabled = !gameOpen;
  $('saveNow').title = gameOpen ? 'Save the game and upload it' : 'Open Cookie Clicker first';

  if (st.needsAuth) setStatus('Not connected to Google Drive. Click Connect.', 'warn');
  else if (st.error && (!st.lastSave || st.error.time > st.lastSave.time)) setStatus(`Last upload failed: ${st.error.msg}`, 'err');
  else if (st.lastSave) {
    let text = `Last cloud save ${ago(st.lastSave.time)} ✓`;
    if (intervalMin && gameOpen) {
      const left = Math.ceil((lastUpload + intervalMin * 60000 - Date.now()) / 60000);
      text += left > 1 ? ` · next in ~${left} min` : ' · next at the next game save';
    }
    setStatus(text, 'ok');
  }
  else setStatus(gameOpen ? 'Waiting for the game to save…' : 'Open Cookie Clicker to start saving.');
}

// ---------- save lists ----------

const isFav = (f) => !!(f.appProperties && f.appProperties.fav === '1');

function saveRow(f) {
  const props = f.appProperties || {};
  const when = dateFmt.format(new Date(f.createdTime));
  const custom = props.custom === '1';
  const device = props.device || 'unknown device';

  const li = document.createElement('li');

  const star = document.createElement('button');
  star.className = 'icon star' + (isFav(f) ? ' on' : '');
  star.textContent = isFav(f) ? '★' : '☆';
  star.title = isFav(f) ? 'Remove from favourites' : 'Add to favourites (never deleted)';
  star.onclick = async () => {
    if (isFav(f) && !armed(star, '?', 'Remove from favourites? If it is older than your 10 newest saves, it will be deleted at the next save. Click ? to confirm.')) return;
    star.disabled = true;
    const r = await send({ type: 'favourite', id: f.id, fav: !isFav(f) });
    if (!r.ok) setStatus(`Could not update: ${r.error}`, 'err');
    else setStatus(isFav(f) ? 'Removed from favourites' : 'Added to favourites ★', 'ok');
    refreshLists();
  };

  const info = document.createElement('div');
  info.className = 'info';
  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = custom ? f.name.replace(/\.txt$/i, '') : when;
  const who = document.createElement('div');
  who.className = 'who';
  who.textContent = custom ? `${when} · ${device}` : `${props.bakery || 'Bakery'} · ${device}`;
  who.title = who.textContent;
  info.append(title, who);

  const pen = document.createElement('button');
  pen.className = 'icon';
  pen.textContent = '✎';
  pen.title = 'Rename';
  pen.onclick = () => {
    const input = document.createElement('input');
    input.className = 'rename';
    input.maxLength = 100;
    input.value = custom ? title.textContent : '';
    input.placeholder = 'Name this save, then press Enter';
    title.replaceWith(input);
    input.focus();
    let done = false;
    const finish = async (save) => {
      if (done) return;
      done = true;
      if (save && input.value.trim()) {
        const r = await send({ type: 'rename', id: f.id, name: input.value });
        if (!r.ok) setStatus(`Could not rename: ${r.error}`, 'err');
        else setStatus('Renamed ✓', 'ok');
        refreshLists();
      } else {
        input.replaceWith(title);
      }
    };
    input.onkeydown = (e) => { if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); };
    input.onblur = () => finish(true);
  };

  const load = document.createElement('button');
  load.className = 'fancy small';
  load.textContent = 'Load';
  load.disabled = !gameOpen;
  load.title = gameOpen ? 'Load this save into the open game' : 'Open Cookie Clicker first';
  load.onclick = async () => {
    if (!armed(load, 'Sure?', 'Loading replaces your current progress. Click "Sure?" to confirm.')) return;
    load.disabled = true;
    const r = await send({ type: 'loadSave', id: f.id });
    setStatus(r.ok ? 'Save loaded into the game ✓' : `Load failed: ${r.error}`, r.ok ? 'ok' : 'err');
    load.disabled = false;
  };

  li.append(star, info, pen, load);
  return li;
}

function fill(list, files, emptyText) {
  list.textContent = '';
  if (!files.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = emptyText;
    list.append(li);
    return;
  }
  files.forEach((f) => list.append(saveRow(f)));
}

async function refreshLists() {
  const r = await send({ type: 'list' });
  if (!r.ok) {
    const text = r.needsAuth ? 'Connect to see your saves' : 'Could not load saves';
    fill($('recentList'), [], text);
    fill($('favList'), [], text);
    return;
  }
  fill($('recentList'), r.files.filter((f) => !isFav(f)).slice(0, r.keep), 'No cloud saves yet');
  fill($('favList'), r.files.filter(isFav), 'No favourites yet. Click ☆ on a save.');
}

// ---------- settings ----------

let folderUrl = null;

function intervalHint(min) {
  $('intervalHint').textContent = min
    ? `Your 10 newest saves will cover ${spanText(min)}, so you can go further back (handy for gardening). Save now always uploads straight away. Progress since the last backup isn't in Drive yet.`
    : 'Every autosave (about once a minute), Ctrl+S and Save now is uploaded. Your 10 newest saves cover about the last 10 minutes.';
}

async function loadSettings() {
  const st = await send({ type: 'status' });
  $('deviceInput').value = st.deviceName || '';
  $('intervalSelect').value = String(st.intervalMin || 0);
  intervalHint(st.intervalMin || 0);
  const r = await send({ type: 'folderInfo' });
  if (r.ok) { $('folderInput').value = r.folder.name; folderUrl = r.folder.url; }
}

$('folderSave').onclick = async () => {
  $('folderSave').disabled = true;
  setStatus('Updating folder…');
  const r = await send({ type: 'setFolder', path: $('folderInput').value });
  $('folderSave').disabled = false;
  if (!r.ok) return setStatus(r.error, 'err');
  $('folderInput').value = r.folder.name;
  folderUrl = r.folder.url;
  setStatus(`Saves now go to "${r.folder.name}" ✓`, 'ok');
};
$('folderInput').onkeydown = (e) => { if (e.key === 'Enter') $('folderSave').click(); };

$('openFolder').onclick = async () => {
  if (!folderUrl) {
    const r = await send({ type: 'folderInfo' });
    if (!r.ok) return setStatus(r.error, 'err');
    folderUrl = r.folder.url;
  }
  chrome.tabs.create({ url: folderUrl });
};

$('intervalSelect').onchange = async () => {
  const minutes = Number($('intervalSelect').value);
  const r = await send({ type: 'setInterval', minutes });
  if (!r.ok) return setStatus(r.error, 'err');
  intervalHint(r.intervalMin);
  setStatus(r.intervalMin ? `Backing up at most every ${r.intervalMin} min ✓` : 'Backing up on every game save ✓', 'ok');
};

$('deviceSave').onclick = async () => {
  const r = await send({ type: 'setDevice', name: $('deviceInput').value });
  $('deviceInput').value = r.deviceName;
  setStatus(`New saves will be marked "${r.deviceName}" ✓`, 'ok');
};
$('deviceInput').onkeydown = (e) => { if (e.key === 'Enter') $('deviceSave').click(); };

// ---------- buttons ----------

$('connect').onclick = async () => {
  setStatus('Connecting…');
  const r = await send({ type: 'connect' });
  if (!r.ok) setStatus(`Could not connect: ${r.error}`, 'err');
  else { await refreshStatus(); setStatus('Connected to Google Drive ✓', 'ok'); }
  refreshLists();
};

$('saveNow').onclick = async () => {
  $('saveNow').disabled = true;
  const r = await send({ type: 'saveNow' });
  if (!r.ok) { setStatus(r.error, 'err'); $('saveNow').disabled = false; return; }
  setStatus('Saving…');
  // if nothing changed in the game, no upload happens; reset the view anyway
  setTimeout(refreshStatus, 6000);
};

// keep everything live while the popup is open
chrome.storage.onChanged.addListener((changes) => {
  if (!changes.status) return;
  refreshStatus();
  if (!document.querySelector('.rename')) refreshLists(); // don't wipe a rename in progress
});

(async () => {
  await refreshStatus();
  refreshLists();
})();
