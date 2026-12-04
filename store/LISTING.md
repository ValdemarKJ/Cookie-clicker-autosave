# Chrome Web Store listing

Copy-paste source for the Developer Dashboard. Keep this file in sync with the extension's features and permissions.

## Store listing tab

**Name:** Cookie Cloud Saves

**Summary** (max 132 characters):
> Back up your Cookie Clicker save to Google Drive on every save. Keep your 10 newest, star favourites, restore in one click.

**Category:** Fun

**Language:** English

**Description:**
> Never lose your bakery again.
>
> Cookie Cloud Saves copies your Cookie Clicker save to your own Google Drive every time the game saves: the 60-second autosave, Ctrl+S, or the Save button. Or back up less often, so your saves reach further back.
>
> Features:
> • Automatic cloud backup on every save
> • Choose how often: every save, every N minutes, or every N game saves
> • Keeps your 10 newest saves and cleans up older ones
> • Favourites: star a save to keep it forever
> • Rename saves, for example "Before first ascension"
> • See which device each save came from
> • Choose the folder in your Google Drive
> • One-click restore straight into the game
>
> Privacy: saves go straight from your browser to your own Google Drive. The extension can only see the files it creates. There's no developer server, no tracking and no ads.
>
> Works with the web version of Cookie Clicker (orteil.dashnet.org/cookieclicker). Open source: https://github.com/ValdemarKJ/Cookie-clicker-autosave
>
> This is a fan-made extension, not affiliated with Orteil or DashNet.

**Store icon:** `ext/icons/icon128.png`
**Screenshot:** `store/screenshot-1280x800.png`
**Small promo tile:** `store/promo-440x280.png`
**Homepage URL:** https://github.com/ValdemarKJ/Cookie-clicker-autosave
**Support URL:** https://github.com/ValdemarKJ/Cookie-clicker-autosave/issues

## Privacy tab

**Single purpose:**
> Backs up the user's Cookie Clicker save to their own Google Drive whenever the game saves, and lets them manage and restore those backups.

**Permission justifications:**
- **identity:** Signs the user in to Google, so the extension can save their game to their own Google Drive.
- **storage:** Remembers the Drive folder ID, the last upload's time and result, a fingerprint of the last save (to skip duplicates), and the device name the user chose.
- **scripting:** If a Cookie Clicker tab was already open when the extension was installed or updated, this adds the extension's save-watching script to that tab, so the user doesn't have to reload the game.
- **Host permission (orteil.dashnet.org/cookieclicker/\*):** Reads the save when the game saves, and loads a backup back into the game when the user asks.

**Remote code:** No, I am not using remote code.

**Data usage.** Tick these:
- **Website content:** the game save from the Cookie Clicker page.

Then tick all three certifications: not sold to third parties, not used for unrelated purposes, not used for creditworthiness or lending.

**Privacy policy URL:**
> https://github.com/ValdemarKJ/Cookie-clicker-autosave/blob/main/PRIVACY.md

## Distribution tab
Public, all regions, free.

## Test instructions tab (for the reviewer)
> 1. Open https://orteil.dashnet.org/cookieclicker/
> 2. Click the extension icon, then "Connect Google Drive", and sign in with any Google account.
> 3. Click "Save now". A save appears in the Recent tab, and in Google Drive under "Cookie Clicker Cloud Saves".
> 4. Click ☆ on a save to favourite it (Favourites tab), ✎ to rename it, and Load, then "Sure?", to restore it.
> 5. In the Settings tab you can rename the Drive folder and set the device name.
