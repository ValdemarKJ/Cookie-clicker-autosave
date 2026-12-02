# Privacy Policy: Cookie Cloud Saves

_Last updated: 2 December 2026_

Cookie Cloud Saves is a Chrome extension that backs up your Cookie Clicker save to your own Google Drive.

## What the extension accesses

- **Your Cookie Clicker save.** This is the save text the game itself makes, the same text as the game's "Export save" button. It's read only on `orteil.dashnet.org/cookieclicker`, and only when the game saves.
- **Google Drive, limited access.** The extension uses the `drive.file` permission. That lets it create, read, rename, move and delete only the files and folders it made itself. It cannot see any other file in your Drive.

## What it stores, and where

**In your own Google Drive:**
- Your save files.
- With each save: your bakery name, the device name and, if you set them, a custom name and a "favourite" mark. These are stored as file properties.

**In your browser, in the extension's local storage:**
- The Drive folder ID.
- The time and result of the last upload.
- A fingerprint (hash) of the last save, so duplicates are skipped.
- The device name you chose.

The device name is text you can edit in Settings. By default it's something like "Chrome on Windows". The extension doesn't read any hardware or account identifier.

## Where your data goes

Your data goes only to **your own Google Drive**, directly from your browser over HTTPS. There's no server belonging to the developer. The developer never receives, sees or stores your data. Nothing is sold, shared, or used for advertising, analytics or anything unrelated to backing up your game.

## Deleting your data

- The extension keeps your 10 newest saves and permanently deletes older ones, except saves you mark as favourites.
- You can delete the extension's folder in Google Drive at any time.
- To revoke Drive access, go to https://myaccount.google.com/connections and remove "Cookie Cloud Saves".
- Uninstalling the extension removes its local settings.

## Contact

Questions or concerns: open an issue at https://github.com/ValdemarKJ/Cookie-clicker-autosave/issues
