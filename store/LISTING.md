# Store listing text (copy-paste into the Chrome Web Store dashboard)

## Store listing tab

**Name:** Cookie Cloud Saves

**Summary** (max 132 characters):
> Back up your Cookie Clicker save to Google Drive every time the game saves. Keeps your 10 newest saves.

**Category:** Fun

**Language:** English

**Description:**
> Never lose your bakery again.
>
> Cookie Cloud Saves copies your Cookie Clicker save to your own Google Drive every time the game saves: the 60-second autosave, Ctrl+S, or the Save button. Your 10 newest saves are kept, and older ones are cleaned up automatically.
>
> Features:
> • Automatic cloud backup on every save
> • Keeps your last 10 saves, deletes the rest
> • One-click restore: load any backup straight back into the game
> • "Save now" button
> • Simple popup styled like Cookie Clicker
>
> Privacy: saves go straight from your browser to your own Google Drive. The extension can only see the files it creates. There's no developer server and no tracking.
>
> Works with the web version of Cookie Clicker (orteil.dashnet.org/cookieclicker). This is a fan-made extension, not affiliated with Orteil or DashNet.

**Store icon:** `ext/icons/icon128.png`
**Screenshot:** `store/screenshot-1280x800.png`
**Small promo tile:** `store/promo-440x280.png`

## Privacy tab

**Single purpose:**
> Backs up the user's Cookie Clicker save file to their own Google Drive whenever the game saves, and lets them restore one of the last 10 backups.

**Permission justifications:**
- **identity:** Signs the user in to Google so the extension can upload their save to their own Google Drive.
- **storage:** Remembers the Drive folder ID, the time of the last upload and a fingerprint of the last save, so it doesn't upload duplicates.
- **Host permission (orteil.dashnet.org/cookieclicker/\*):** Reads the save when the game saves, and lets the user load a backup back into the game.

**Remote code:** No, I am not using remote code.

**Data usage.** Tick these:
- **Website content.** The save is game data from the Cookie Clicker page.

Then tick all three certifications: no selling, no unrelated use, no creditworthiness.

**Privacy policy URL:**
> https://github.com/ValdemarKJ/Cookie-clicker-autosave/blob/main/PRIVACY.md

## Distribution tab
Public, all regions, free.

## Test instructions tab (helps the reviewer)
> 1. Open https://orteil.dashnet.org/cookieclicker/
> 2. Click the extension icon, then Connect Google Drive, and sign in with any Google account.
> 3. Click "Save now". A new save appears in the list, and in Google Drive under "Cookie Clicker Cloud Saves".
> 4. Click Load and then "Sure?" on a save to restore it into the game.
