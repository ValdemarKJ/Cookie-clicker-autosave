# Cookie Cloud Saves

A Chrome extension that copies your Cookie Clicker save to Google Drive whenever the game saves. That covers the 60-second autosave, Ctrl+S and the Save button in Options. It keeps your 10 newest saves in a Drive folder called **Cookie Clicker Cloud Saves** and permanently deletes anything older.

It works with the web version at `https://orteil.dashnet.org/cookieclicker/`, including `/beta/`. It does not work with the Steam version.

## Files

| Path | What it is |
|---|---|
| `ext/` | The extension. This is the folder you load in Chrome. |
| `extension-key.pem` | The private key behind the fixed extension ID. Keep it and **don't** put it inside `ext/` or share it. |

## One-time setup (about 10 minutes)

This extension has a fixed ID set by the `key` in `manifest.json`:

```
pibhelemegjjbjlhkphfehdkhkmgaggo
```

Google needs that ID so it knows which extension may use your Drive.

1. **Create a Google Cloud project.** Go to https://console.cloud.google.com/, then **New project**, then name it something like "Cookie Cloud Saves".
2. **Turn on the Drive API.** Go to **APIs & Services → Library**, search for **Google Drive API** and click **Enable**.
3. **Set up the consent screen.** Go to **APIs & Services → OAuth consent screen** (it may be called **Google Auth Platform**).
   - User type: **External**. App name: Cookie Cloud Saves. Use your own email for both email fields.
   - Under **Data access** (Scopes), add `.../auth/drive.file`.
   - Under **Audience** (Test users), add your own Google account.
4. **Create the OAuth client.** Go to **Credentials → Create credentials → OAuth client ID**.
   - Application type: **Chrome Extension**.
   - Item ID: `pibhelemegjjbjlhkphfehdkhkmgaggo`
   - Copy the **Client ID** it gives you. It ends in `.apps.googleusercontent.com`.
5. **Add the Client ID to the extension.** Open `ext/manifest.json`, replace `PASTE_YOUR_CLIENT_ID.apps.googleusercontent.com` with your Client ID, and save the file.
6. **Load the extension.** Go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select the `ext` folder. Check that the ID shown there is `pibhelemegjjbjlhkphfehdkhkmgaggo`.

The `drive.file` permission only lets the extension see files it created itself. It cannot read anything else in your Drive.

## Test plan

1. Open (or reload) https://orteil.dashnet.org/cookieclicker/. Tabs that were already open before you loaded the extension need a reload.
2. Click the cookie icon in the toolbar, then **Connect Google Drive**, and approve the Google prompt. You'll see an "unverified app" warning because the app is in testing. Click **Continue**.
3. Click **Save now**. After a few seconds the status should read "Last cloud save just now ✓", the toolbar icon should get a green ✓, and the save should appear in the list.
4. Press **Ctrl+S** in the game, then open the popup again. You should see a new entry.
5. Wait about one minute without doing anything. The autosave should add another entry. Expect a new entry roughly every minute while the game is open, because every save includes the time it was made.
6. Make more than 10 saves. The list and the Drive folder should stay at 10, with the oldest removed.
7. **Load:** click **Load** on an older save, then **Sure?**. The game should jump back to that save and show "Cloud save loaded".
8. **Open folder** opens the Drive folder, where each save is a `.txt` file. You can also paste the contents into the game's **Options → Import save**.

## Good to know

- **Which Google account:** the extension uses the Google account you're signed into in Chrome (the profile at the top right), not whichever account is open in a Gmail tab. That account must be the test user you added in step 3. If the accounts don't match, connecting fails with a generic sign-in error.
- **10 saves is about 10 minutes.** The game autosaves every 60 seconds, so the 10 kept saves cover roughly the last 10 minutes of play. That's enough to recover from a lost browser save, but not to go back to a point from an hour ago.
- **A red ! before you've connected is normal.** If the game saves before you click Connect, that upload fails and the icon shows a red !.

- **Re-login after about 7 days.** While the consent screen is in "Testing", Google expires the permission after about a week. When that happens the icon shows a red **!**, and the popup says "Not connected". Click **Reconnect**. To stop this, publish the consent screen to "In production". For the `drive.file` scope that doesn't need Google's verification, though users will see the unverified warning.
- **Old saves are deleted permanently**, not moved to the Drive trash.
- **Chrome Web Store:** the store gives the extension its own ID and replaces the `key`. Before you publish, remove `key` from `manifest.json`, upload the extension, then create a second Chrome Extension OAuth client for the store's ID and put that Client ID in the version you upload.
- Uploads happen one at a time. If saves come in faster than they upload, only the newest waiting save is uploaded.
- Only Chrome is supported. `chrome.identity.getAuthToken` doesn't work in Edge or Brave.
