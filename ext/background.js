// Background service worker: uploads saves to Google Drive and keeps the newest 10.

const KEEP = 10;
const FOLDER_NAME = 'Cookie Clicker Cloud Saves';
const GAME_URL = 'https://orteil.dashnet.org/cookieclicker/*';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,createdTime';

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

// ---------- folder ----------

async function getFolderId(interactive = false) {
  const { folderId } = await chrome.storage.local.get('folderId');
  if (folderId) return folderId;

  const q = `name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const found = await (await drive(`${API}/files?q=${encodeURIComponent(q)}&fields=files(id)&spaces=drive`, {}, interactive)).json();
  let id = found.files && found.files[0] && found.files[0].id;
  if (!id) {
    const created = await (await drive(`${API}/files?fields=id`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' })
    }, interactive)).json();
    id = created.id;
  }
  await chrome.storage.local.set({ folderId: id });
  return id;
}

// Runs fn(folderId); if the cached folder was deleted, recreate it and retry once.
async function withFolder(fn, interactive = false) {
  try {
    return await fn(await getFolderId(interactive));
  } catch (e) {
    if (e.status !== 404) throw e;
    await chrome.storage.local.remove('folderId');
    return fn(await getFolderId(interactive));
  }
}

// ---------- saves ----------

async function listSaves(folderId) {
  const q = `'${folderId}' in parents and trashed=false`;
  const url = `${API}/files?q=${encodeURIComponent(q)}&orderBy=createdTime desc&pageSize=100` +
    `&fields=files(id,name,createdTime,size,appProperties)`;
  const data = await (await drive(url)).json();
  return data.files || [];
}

function stamp(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}`;
}

async function uploadSave(code, bakery) {
  const name = `${bakery.replace(/[\\/:*?"<>|]/g, '').slice(0, 40) || 'Bakery'} - ${stamp(new Date())}.txt`;
  return withFolder(async (folderId) => {
    const boundary = 'cookie' + Math.random().toString(36).slice(2);
    const meta = { name, parents: [folderId], mimeType: 'text/plain', appProperties: { bakery: bakery.slice(0, 100) } };
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
      `--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${code}\r\n--${boundary}--`;
    const file = await (await drive(UPLOAD, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body
    })).json();

    // Keep only the newest KEEP saves; delete the rest permanently.
    const all = await listSaves(folderId);
    for (const old of all.slice(KEEP)) {
      try { await drive(`${API}/files/${old.id}`, { method: 'DELETE' }); }
      catch (e) { if (e.status !== 404) console.warn('prune failed', e); }
    }
    return file;
  });
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- status + badge ----------

async function setStatus(patch) {
  const { status = {} } = await chrome.storage.local.get('status');
  const next = { ...status, ...patch };
  await chrome.storage.local.set({ status: next });
  if (patch.error) {
    chrome.action.setBadgeBackgroundColor({ color: '#c0392b' });
    chrome.action.setBadgeText({ text: '!' });
  } else if (patch.lastSave) {
    chrome.action.setBadgeBackgroundColor({ color: '#2e8b3a' });
    chrome.action.setBadgeText({ text: '✓' });
  }
}

// ---------- upload queue (one at a time, only the newest waiting save is kept) ----------

let pending = null;
let running = false;

function queueSave(code, bakery) {
  pending = { code, bakery };
  if (!running) runQueue();
}

async function runQueue() {
  running = true;
  while (pending) {
    const { code, bakery } = pending;
    pending = null;
    try {
      const hash = await sha256(code);
      const { lastHash } = await chrome.storage.local.get('lastHash');
      if (hash === lastHash) continue; // nothing changed since the last upload
      const file = await uploadSave(code, bakery);
      await chrome.storage.local.set({ lastHash: hash });
      await setStatus({ lastSave: { time: Date.now(), name: file.name, bakery }, error: null, needsAuth: false });
    } catch (e) {
      console.warn('[Cookie Cloud Saves] upload failed', e);
      await setStatus({ error: { time: Date.now(), msg: e.message }, needsAuth: e instanceof AuthError });
    }
  }
  running = false;
}

// ---------- messages ----------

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

async function handle(msg) {
  switch (msg.type) {
    case 'gameSaved':
      queueSave(msg.code, msg.bakery || 'Bakery');
      return { ok: true };

    case 'status': {
      const { status = {} } = await chrome.storage.local.get('status');
      const tab = await findGameTab();
      return { ok: true, status, gameOpen: !!tab, busy: running };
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
      return { ok: true, files: files.slice(0, KEEP) };
    }

    case 'saveNow': {
      const tab = await findGameTab();
      if (!tab) throw new Error('Open Cookie Clicker first');
      await sendToGame(tab.id, { type: 'saveNow' });
      return { ok: true };
    }

    case 'loadSave': {
      const tab = await findGameTab();
      if (!tab) throw new Error('Open Cookie Clicker first');
      const code = (await (await drive(`${API}/files/${encodeURIComponent(msg.id)}?alt=media`)).text()).trim();
      await sendToGame(tab.id, { type: 'load', code });
      // the game re-saves right after loading; don't skip that upload as a duplicate
      await chrome.storage.local.remove('lastHash');
      return { ok: true };
    }

    case 'folderLink': {
      const { folderId } = await chrome.storage.local.get('folderId');
      return { ok: true, url: folderId ? `https://drive.google.com/drive/folders/${folderId}` : null };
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
