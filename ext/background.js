// Background service worker: uploads saves to Google Drive, keeps the newest
// 10 (favourites are kept forever), and handles rename / favourite / folder.

const KEEP = 10;
const DEFAULT_FOLDER = 'Cookie Clicker Cloud Saves';
const GAME_URL = 'https://orteil.dashnet.org/cookieclicker/*';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,createdTime';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const ROOT_MARK = "appProperties has { key='ccsRoot' and value='1' }";
// How often to upload: on every game save, at most every n minutes, or on every n-th game save.
const LIMITS = { minutes: [1, 1440], saves: [1, 1000] };

function cleanBackup(b) {
  const mode = b && LIMITS[b.mode] ? b.mode : 'every';
  if (mode === 'every') return { mode, n: 1 };
  const [lo, hi] = LIMITS[mode];
  const n = Math.round(Number(b.n));
  if (!(n >= lo && n <= hi)) throw new Error(`Type a number from ${lo} to ${hi}`);
  return { mode, n };
}

async function getBackup() {
  const { backup } = await chrome.storage.local.get('backup');
  try { return cleanBackup(backup); } catch (e) { return { mode: 'every', n: 1 }; }
}

// The next game save uploads even if the interval hasn't passed (Save now, Load).
const forceNextUpload = () => chrome.storage.local.set({ forceUntil: Date.now() + 30000 });

// ---------- auth ----------

class AuthError extends Error {}

async function getToken(interactive) {
  try {
    const r = await chrome.identity.getAuthToken({ interactive });
    const token = typeof r === 'string' ? r : r && r.token;
    if (!token) throw new Error('no token');
    return token;
  } catch (e) {
    throw new AuthError(interactive ? (e.message || 'Sign-in failed') : 'Not connected to Google Drive');
  }
}

// fetch with the Drive token; on 401 drop the cached token and retry once.
async function drive(url, opts = {}, interactive = false) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getToken(interactive);
    const res = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + token } });
    if (res.status === 401 && attempt === 0) {
      await chrome.identity.removeCachedAuthToken({ token });
      continue;
    }
    if (res.status === 401) throw new AuthError('Google Drive access expired');
    if (!res.ok) {
      const err = new Error(`Drive error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      err.status = res.status;
      throw err;
    }
    return res;
  }
}

const json = (body) => ({ method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

async function findFiles(q, fields = 'files(id,name)') {
  const url = `${API}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(fields)}&spaces=drive&pageSize=10`;
  return (await (await drive(url)).json()).files || [];
}

// ---------- small helpers ----------

// Drive limits each appProperty to 124 bytes (key + value, UTF-8).
function fitBytes(str, maxBytes) {
  const enc = new TextEncoder();
  let s = String(str || '');
  while (enc.encode(s).length > maxBytes) s = s.slice(0, -1);
  return s;
}

const cleanName = (s) => String(s || '').replace(/[\\/:*?"<>|]/g, '').trim();

function stamp(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}`;
}

async function getDeviceName() {
  const { deviceName } = await chrome.storage.local.get('deviceName');
  if (deviceName) return deviceName;
  const platform = (navigator.userAgentData && navigator.userAgentData.platform) || 'this computer';
  return `Chrome on ${platform}`;
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- one queue for every Drive change (prevents prune races) ----------

let chain = Promise.resolve();
function serial(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

// ---------- folder ----------
// The save folder is tagged with appProperties ccsRoot=1, so every device finds
// the same folder even after it was renamed or moved.

async function getFolderId(interactive = false) {
  const { folderId } = await chrome.storage.local.get('folderId');
  if (folderId) return folderId;

  if (interactive) await getToken(true);
  let found = await findFiles(`${ROOT_MARK} and mimeType='${FOLDER_MIME}' and trashed=false`);
  let id = found[0] && found[0].id;

  if (!id) {
    // older versions made the folder without the tag
    found = await findFiles(`name='${DEFAULT_FOLDER}' and mimeType='${FOLDER_MIME}' and trashed=false`);
    id = found[0] && found[0].id;
    if (id) await drive(`${API}/files/${id}`, json({ appProperties: { ccsRoot: '1' } }));
  }
  if (!id) {
    const created = await (await drive(`${API}/files?fields=id`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: DEFAULT_FOLDER, mimeType: FOLDER_MIME, appProperties: { ccsRoot: '1' } })
    })).json();
    id = created.id;
  }
  await chrome.storage.local.set({ folderId: id });
  return id;
}

// Runs fn(folderId); if the cached folder is gone, find/create it again and retry once.
async function withFolder(fn, interactive = false) {
  try {
    return await fn(await getFolderId(interactive));
  } catch (e) {
    if (e.status !== 404) throw e;
    await chrome.storage.local.remove('folderId');
    return fn(await getFolderId(interactive));
  }
}

async function getFolderInfo() {
  return withFolder(async (id) => {
    const f = await (await drive(`${API}/files/${id}?fields=id,name,trashed`)).json();
    if (f.trashed) { const e = new Error('trashed'); e.status = 404; throw e; }
    return { id, name: f.name, url: `https://drive.google.com/drive/folders/${id}` };
  });
}

// "Games/Cookie Clicker" -> folders the extension makes. A plain name only renames
// the folder and leaves it wherever it is (even inside the user's own folders).
async function setFolderPath(path) {
  const parts = String(path).split('/').map(cleanName).filter(Boolean);
  if (!parts.length) throw new Error('Type a folder name');
  const name = parts.pop();

  return withFolder(async (folderId) => {
    let url = `${API}/files/${folderId}?fields=id,name`;
    if (parts.length) {
      let parent = 'root';
      for (const seg of parts) {
        const q = `name='${seg.replace(/'/g, "\\'")}' and '${parent}' in parents and mimeType='${FOLDER_MIME}' and trashed=false`;
        const hit = (await findFiles(q))[0];
        parent = hit ? hit.id : (await (await drive(`${API}/files?fields=id`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: seg, mimeType: FOLDER_MIME, parents: [parent] })
        })).json()).id;
      }
      const cur = await (await drive(`${API}/files/${folderId}?fields=parents`)).json();
      const old = (cur.parents || []).filter((p) => p !== parent).join(',');
      url += `&addParents=${parent}` + (old ? `&removeParents=${old}` : '');
    }
    try {
      await drive(url, json({ name }));
    } catch (e) {
      if (e.status === 403) throw new Error("Drive didn't allow moving the folder out of its current place. Move it yourself in Google Drive, or type just a name to rename it.");
      throw e;
    }
    return getFolderInfo();
  });
}

// ---------- saves ----------

async function listSaves(folderId) {
  const files = [];
  let pageToken = '';
  do {
    const q = `'${folderId}' in parents and trashed=false and mimeType!='${FOLDER_MIME}'`;
    const url = `${API}/files?q=${encodeURIComponent(q)}&orderBy=createdTime desc&pageSize=200` +
      `&fields=nextPageToken,files(id,name,createdTime,appProperties)` + (pageToken ? `&pageToken=${pageToken}` : '');
    const data = await (await drive(url)).json(); // throws on failure -> no prune from a partial list
    files.push(...(data.files || []));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return files;
}

const isFav = (f) => !!(f.appProperties && f.appProperties.fav === '1');

async function uploadSave(code, bakery) {
  const device = await getDeviceName();
  const name = `${cleanName(bakery).slice(0, 40) || 'Bakery'} - ${stamp(new Date())}.txt`;
  return withFolder(async (folderId) => {
    const boundary = 'cookie' + Math.random().toString(36).slice(2);
    const meta = {
      name, parents: [folderId], mimeType: 'text/plain',
      appProperties: { bakery: fitBytes(bakery, 110), device: fitBytes(device, 110) }
    };
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
      `--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${code}\r\n--${boundary}--`;
    const file = await (await drive(UPLOAD, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body
    })).json();

    // Keep the newest KEEP non-favourite saves; delete the rest permanently.
    const old = (await listSaves(folderId)).filter((f) => !isFav(f)).slice(KEEP);
    for (const f of old) {
      try { await drive(`${API}/files/${f.id}`, { method: 'DELETE' }); }
      catch (e) { if (e.status !== 404) console.warn('prune failed', e); }
    }
    return file;
  });
}

// ---------- status + badge ----------

async function setStatus(patch) {
  const { status = {} } = await chrome.storage.local.get('status');
  await chrome.storage.local.set({ status: { ...status, ...patch } });
  if (patch.error) {
    chrome.action.setBadgeBackgroundColor({ color: '#c0392b' });
    chrome.action.setBadgeText({ text: '!' });
  } else if (patch.lastSave) {
    chrome.action.setBadgeBackgroundColor({ color: '#2e8b3a' });
    chrome.action.setBadgeText({ text: '✓' });
  }
}

// ---------- upload queue (only the newest waiting save is kept) ----------

let pending = null;
let waiting = false;

function queueSave(code, bakery) {
  pending = { code, bakery };
  if (waiting) return;
  waiting = true;
  serial(async () => {
    waiting = false;
    const job = pending;
    pending = null;
    if (!job) return;
    try {
      const { lastHash, lastUpload = 0, forceUntil = 0, savesSince = 0 } =
        await chrome.storage.local.get(['lastHash', 'lastUpload', 'forceUntil', 'savesSince']);
      const forced = Date.now() < forceUntil;
      const { mode, n } = await getBackup();
      const count = savesSince + 1; // game saves since the last upload, this one included
      if (!forced) {
        // Too soon: skip. A later game save (every ~60 s) uploads once it's due.
        // The 20 s slack stops a 60-s autosave from landing just short of e.g. 5 min.
        const due = mode === 'minutes' ? Date.now() - lastUpload >= n * 60000 - 20000
          : mode === 'saves' ? count >= n
          : true;
        if (!due) { await chrome.storage.local.set({ savesSince: count }); return; }
      }
      const hash = await sha256(job.code);
      if (hash === lastHash) return; // nothing changed since the last upload
      const file = await uploadSave(job.code, job.bakery);
      await chrome.storage.local.set({ lastHash: hash, lastUpload: Date.now(), forceUntil: 0, savesSince: 0 });
      await setStatus({ lastSave: { time: Date.now(), name: file.name }, error: null, needsAuth: false });
    } catch (e) {
      console.warn('[Cookie Cloud Saves] upload failed', e);
      await setStatus({ error: { time: Date.now(), msg: e.message }, needsAuth: e instanceof AuthError });
    }
  });
}

// ---------- page scripts ----------

async function findGameTab() {
  const tabs = await chrome.tabs.query({ url: GAME_URL });
  return tabs.find((t) => t.active) || tabs[0] || null;
}

// Chrome only adds content scripts to pages loaded after the extension, so a
// game tab that was already open gets the scripts injected here instead.
async function injectInto(tabId) {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['hook.js'], world: 'MAIN' });
  await chrome.scripting.executeScript({ target: { tabId }, files: ['relay.js'] });
}

async function sendToGame(tabId, msg) {
  try {
    return await chrome.tabs.sendMessage(tabId, msg);
  } catch (e) {
    await injectInto(tabId);
    await new Promise((r) => setTimeout(r, 600)); // let the hook find Game
    return chrome.tabs.sendMessage(tabId, msg);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  for (const tab of await chrome.tabs.query({ url: GAME_URL })) {
    injectInto(tab.id).catch(() => {});
  }
});

// ---------- messages ----------

async function handle(msg) {
  switch (msg.type) {
    case 'gameSaved':
      queueSave(msg.code, msg.bakery || 'Bakery');
      return { ok: true };

    case 'status': {
      const { status = {} } = await chrome.storage.local.get('status');
      const { lastUpload = 0, savesSince = 0 } = await chrome.storage.local.get(['lastUpload', 'savesSince']);
      return {
        ok: true, status, gameOpen: !!(await findGameTab()), deviceName: await getDeviceName(),
        backup: await getBackup(), lastUpload, savesSince
      };
    }

    case 'connect': {
      await getToken(true);
      await getFolderId(true);
      await setStatus({ needsAuth: false, error: null, connected: true });
      chrome.action.setBadgeText({ text: '' });
      return { ok: true };
    }

    case 'list': {
      const files = await withFolder((id) => listSaves(id));
      return { ok: true, files, keep: KEEP };
    }

    case 'favourite':
      return serial(async () => {
        await drive(`${API}/files/${encodeURIComponent(msg.id)}`, json({ appProperties: { fav: msg.fav ? '1' : null } }));
        return { ok: true };
      });

    case 'rename':
      return serial(async () => {
        const name = cleanName(msg.name).slice(0, 100);
        if (!name) throw new Error('Type a name');
        await drive(`${API}/files/${encodeURIComponent(msg.id)}`, json({ name: name + '.txt', appProperties: { custom: '1' } }));
        return { ok: true };
      });

    case 'folderInfo':
      return { ok: true, folder: await getFolderInfo() };

    case 'setFolder':
      return serial(async () => ({ ok: true, folder: await setFolderPath(msg.path) }));

    case 'setDevice': {
      const name = String(msg.name || '').trim().slice(0, 40);
      if (name) await chrome.storage.local.set({ deviceName: name });
      else await chrome.storage.local.remove('deviceName');
      return { ok: true, deviceName: await getDeviceName() };
    }

    case 'setBackup': {
      const backup = cleanBackup(msg.backup);
      await chrome.storage.local.set({ backup });
      return { ok: true, backup };
    }

    case 'saveNow': {
      const tab = await findGameTab();
      if (!tab) throw new Error('Open Cookie Clicker first');
      await forceNextUpload();
      await sendToGame(tab.id, { type: 'saveNow' });
      return { ok: true };
    }

    case 'loadSave': {
      const tab = await findGameTab();
      if (!tab) throw new Error('Open Cookie Clicker first');
      const code = (await (await drive(`${API}/files/${encodeURIComponent(msg.id)}?alt=media`)).text()).trim();
      // the game re-saves right after loading: upload it even if it matches the
      // last upload or the interval hasn't passed (set before the game re-saves)
      await chrome.storage.local.remove('lastHash');
      await forceNextUpload();
      await sendToGame(tab.id, { type: 'load', code });
      return { ok: true };
    }
  }
  return { ok: false, error: 'unknown message' };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  handle(msg || {})
    .then(sendResponse)
    .catch((e) => {
      if (e instanceof AuthError) setStatus({ needsAuth: true });
      sendResponse({ ok: false, error: e.message, needsAuth: e instanceof AuthError });
    });
  return true; // async response
});
