<p align="center">
  <img src="ext/icons/icon128.png" width="96" alt="">
</p>

<h1 align="center">Cookie Cloud Saves</h1>

<p align="center">
  A Chrome extension that backs up your <a href="https://orteil.dashnet.org/cookieclicker/">Cookie Clicker</a> save to your own Google Drive every time the game saves.
</p>

![Screenshot of the extension popup](store/screenshot-1280x800.png)

## Features

- **Automatic backups.** Your save is uploaded whenever the game saves. That's the autosave every 60 seconds, Ctrl+S, the Save button in Options, or **Save now** in the popup.
- **Keeps your 10 newest saves.** Older ones are cleaned up automatically, so the folder never grows.
- **Favourites.** Star a save to keep it forever. Favourites have their own tab and are never deleted.
- **Rename saves.** Give important saves a name like "Before first ascension". The name also shows in Google Drive.
- **See which device made each save.** Every save is tagged with a device name, which you can set yourself.
- **Choose the Drive folder.** Rename the folder, put it in a path like `Games/Cookie Clicker`, or drag it anywhere in your Drive.
- **One-click restore.** Load any backup straight back into the game.
- **Private by design.** Saves go straight from your browser to your own Drive. There's no server, no tracking, and the extension can only see the files it created.

## Install

**Chrome Web Store:** coming soon.

**From source:** see [Building from source](#building-from-source) below.

## How to use

1. Open [Cookie Clicker](https://orteil.dashnet.org/cookieclicker/) and click the cookie icon in Chrome's toolbar.
2. Click **Connect Google Drive** and allow access.
3. Play. Every time the game saves, a copy goes to a Drive folder called **Cookie Clicker Cloud Saves**.

The popup has three tabs:

| Tab | What it does |
|---|---|
| **Recent** | Your 10 newest saves. ☆ marks a favourite, ✎ renames a save, **Load** restores it. |
| **Favourites** | Starred saves. They are never deleted. |
| **Settings** | The Drive folder's name or location, and this device's name. |

Loading a save replaces your current progress, so the extension asks you to confirm first. You can also open any save file in Drive and paste its contents into the game's **Options → Import save**.

## Good to know

- Only the web version at `orteil.dashnet.org/cookieclicker` (including `/beta`) is supported, not the Steam version.
- Only Chrome is supported. Other Chromium browsers don't support Chrome's Google sign-in API (`chrome.identity.getAuthToken`).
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

To run your own copy you need your own Google OAuth client:

1. In [Google Cloud](https://console.cloud.google.com/), create a project and enable the **Google Drive API**.
2. Under **Google Auth Platform**, set up the consent screen as **External**. Add the scope `https://www.googleapis.com/auth/drive.file`, and add yourself as a test user.
3. Create an OAuth client of type **Chrome extension** with your extension's ID.
   - The `key` in `ext/manifest.json` fixes the unpacked ID to `pibhelemegjjbjlhkphfehdkhkmgaggo`.
   - Alternatively, remove `key` and use the ID Chrome gives you.
4. Put your client ID in `oauth2.client_id` in `ext/manifest.json`.
5. Go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select `ext/`.

The client ID in this repository belongs to the project maintainer. It only lets in the maintainer's test users, so use your own.

## Contributing

Issues and pull requests are welcome. Please keep the extension dependency-free and free of remote code.

## License

[MIT](LICENSE). This is a fan-made project and is not affiliated with Orteil or DashNet, the makers of Cookie Clicker.
