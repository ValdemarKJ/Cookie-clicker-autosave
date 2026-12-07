<p align="center">
  <img src="ext/icons/icon128.png" width="96" alt="">
</p>

<h1 align="center">Cookie Cloud Saves</h1>

<p align="center">
  A Chrome extension that backs up your <a href="https://orteil.dashnet.org/cookieclicker/">Cookie Clicker</a> save to your own Google Drive every time the game saves, or as often as you choose.
</p>

<p align="center"><a href="https://chromewebstore.google.com/detail/dohjdnjonliflgebkeiakhlcpbifgkmh"><b>➜ Get it on the Chrome Web Store</b></a></p>

![Screenshot of the extension popup](store/screenshot-1280x800.png)

## Features

- **Automatic backups.** By default your save is uploaded whenever the game saves. That's the autosave every 60 seconds, Ctrl+S, the Save button in Options, or **Save now** in the popup.
- **Choose how often it backs up.** Every game save (about once a minute), at most every N minutes, or on every Nth game save. Longer gaps make your 10 saves reach further back, which helps when you only notice a problem (like a dead garden plant) later. **Save now** always uploads straight away.
- **Keeps your 10 newest saves.** Older ones are cleaned up automatically, so the folder never grows.
- **Favourites.** Star a save to keep it forever. Favourites have their own tab and are never deleted.
- **Rename saves.** Give important saves a name like "Before first ascension". The name also shows in Google Drive.
- **See which device made each save.** Every save is tagged with a device name, which you can set yourself.
- **Choose the Drive folder.** Rename the folder, put it in a path like `Games/Cookie Clicker`, or drag it anywhere in your Drive.
- **One-click restore.** Load any backup straight back into the game.
- **Private by design.** Saves go straight from your browser to your own Drive. There's no server, no tracking, and the extension can only see the files it created.

## Install

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/dohjdnjonliflgebkeiakhlcpbifgkmh)** (recommended). It's one click and updates automatically. Install it on every computer you play on, signed in with the same Google account.

You can also install it straight from this repository. It takes about two minutes, and Google sign-in works without any setup.

> **Install it on every computer you play on.** Each computer needs its own copy of the extension. All of them connect to the same Google account and share the same save folder, so a save made on one computer can be loaded on another.

### Option A: let an AI assistant do it

If you use an AI coding assistant that can run commands on your computer (for example Claude Code, Cursor or GitHub Copilot in agent mode), paste this prompt. **Run it on each computer you want to save from.**

```text
Install the Chrome extension "Cookie Cloud Saves" from https://github.com/ValdemarKJ/Cookie-clicker-autosave on this computer.

1. Check that git is installed. If it isn't, install it (on macOS: run `xcode-select --install`; on Windows: `winget install Git.Git`), or tell me how to.
2. Clone the repository into my Documents folder:
   git clone https://github.com/ValdemarKJ/Cookie-clicker-autosave.git ~/Documents/Cookie-clicker-autosave
   (on Windows: %USERPROFILE%\Documents\Cookie-clicker-autosave). If it's already there, run `git pull` in it instead.
3. Don't change any files. The extension must be loaded exactly as it is, or Google sign-in will stop working.
4. Then give me these steps, using the full path of the `ext` folder you cloned:
   - In Chrome, open chrome://extensions and turn on "Developer mode" (top right).
   - Click "Load unpacked" and select the `ext` folder inside Cookie-clicker-autosave.
   - Pin the cookie icon from the puzzle-piece menu.
   - Open https://orteil.dashnet.org/cookieclicker/, click the cookie icon, click "Connect Google Drive" and sign in.
   - Use the same Google account on every computer, so they share one save folder.
5. Tell me not to move or delete the Cookie-clicker-autosave folder, because Chrome loads the extension from it. To update later, run `git pull` in it and click the reload arrow on the extension in chrome://extensions.
```

### Option B: do it yourself

1. Download this repository: click the green **Code** button → **Download ZIP**, and unzip it somewhere you'll keep it, for example in Documents. Or, if you use git:
   ```
   git clone https://github.com/ValdemarKJ/Cookie-clicker-autosave.git
   ```
2. In Chrome, open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the **`ext`** folder inside the downloaded folder.
4. Click the puzzle-piece icon in Chrome's toolbar and pin **Cookie Cloud Saves**.
5. Open [Cookie Clicker](https://orteil.dashnet.org/cookieclicker/), click the cookie icon, then click **Connect Google Drive** and sign in.

Repeat this on every computer you play on, using the same Google account.

Notes:
- Don't move or delete the folder afterwards, because Chrome loads the extension from it.
- Don't edit the files in `ext/`. Google sign-in only works with the extension exactly as published here.
- **Updating:** download the new version (or run `git pull`), then click the reload arrow on Cookie Cloud Saves in `chrome://extensions`.

## How to use

1. Open [Cookie Clicker](https://orteil.dashnet.org/cookieclicker/) and click the cookie icon in Chrome's toolbar.
2. Click **Connect Google Drive** and allow access.
3. Play. Every time the game saves, a copy goes to a Drive folder called **Cookie Clicker Cloud Saves**. To back up less often, change **Back up to Drive** in the Settings tab.

The popup has three tabs:

| Tab | What it does |
|---|---|
| **Recent** | Your 10 newest saves. ☆ marks a favourite, ✎ renames a save, **Load** restores it. |
| **Favourites** | Starred saves. They are never deleted. |
| **Settings** | How often to back up (every game save, every N minutes, or every N game saves), the Drive folder's name or location, and this device's name. |

Loading a save replaces your current progress, so the extension asks you to confirm first. You can also open any save file in Drive and paste its contents into the game's **Options → Import save**.

## Good to know

- Only the web version at `orteil.dashnet.org/cookieclicker` (including `/beta`) is supported, not the Steam version.
- Only Chrome is supported. Other Chromium browsers don't support Chrome's Google sign-in API (`chrome.identity.getAuthToken`).
- If you back up less often than every game save, progress made since the last backup isn't in Drive yet. Click **Save now** before closing the game if you want it backed up.
- Saves pushed out of your 10 newest are deleted permanently, not moved to the Drive trash. Star anything you want to keep.
- If you remove a save from favourites and it's older than your 10 newest, it will be deleted at the next save.
- To remove the extension's access to your Drive, go to [Google Account → Third-party connections](https://myaccount.google.com/connections).

## Privacy

See [PRIVACY.md](PRIVACY.md). In short: your saves only ever go to your own Google Drive, and the extension uses the `drive.file` permission, which only covers files it created itself.

## Building from source

```
ext/                     the extension (load this folder in Chrome)
store/                   Chrome Web Store build script, listing text and images
docs/PUBLISHING.md       how releases are published to the Chrome Web Store
```

The extension has no build step: it's plain HTML, CSS and JavaScript (Manifest V3).

You can load `ext/` exactly as it is (see [Install](#install)). The `key` in the manifest fixes the extension's ID, and the OAuth client in the manifest is set up for that ID.

If you fork the project and change the extension's ID, you need your own Google OAuth client:

1. In [Google Cloud](https://console.cloud.google.com/), create a project and enable the **Google Drive API**.
2. Under **Google Auth Platform**, set up the consent screen as **External**. Add the scope `https://www.googleapis.com/auth/drive.file`, and add yourself as a test user.
3. Remove `key` from `ext/manifest.json`, load the extension unpacked, and note the ID Chrome gives it.
4. Create an OAuth client of type **Chrome extension** for that ID, and put its client ID in `oauth2.client_id` in `ext/manifest.json`.
5. Reload the extension in `chrome://extensions`.

## Contributing

Issues and pull requests are welcome. Please keep the extension dependency-free and free of remote code.

## License

[MIT](LICENSE). This is a fan-made project and is not affiliated with Orteil or DashNet, the makers of Cookie Clicker.
