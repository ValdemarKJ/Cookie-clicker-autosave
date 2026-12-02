# Publishing to the Chrome Web Store

You only do this once. After it's published, people install the extension, click **Connect Google Drive**, and it works. They never touch Google Cloud.

Everything you paste in is in [LISTING.md](LISTING.md). The images are `screenshot-1280x800.png` and `promo-440x280.png` in this folder.

## 1. Register as a developer (one time, US$5)

Go to https://chrome.google.com/webstore/devconsole, sign in, accept the developer agreement, pay the one-time US$5 fee, and verify your contact email.

## 2. Upload a first version to get the store's ID

The store gives the extension a new ID, different from the development one. Google sign-in has to be tied to that new ID, so you need to get it first.

```powershell
.\store\build-store-zip.ps1
```

In the dashboard, click **New item** and upload `store\cookie-cloud-saves.zip`. **Don't submit it yet.** Copy the item ID: it's the 32-letter ID shown on the item and in the page URL.

## 3. Create a Google sign-in client for the store ID

Use the same Google Cloud project you made for testing.

1. Go to **Credentials → Create credentials → OAuth client ID**. Choose **Chrome Extension** and paste the store item ID. Copy the new Client ID.
2. Go to **OAuth consent screen / Google Auth Platform → Audience** and click **Publish app** (switch it to "In production"). Since the extension only uses `drive.file`, which Google lists as a non-sensitive permission, it doesn't need Google's app verification. Once it's in production, the 7-day sign-in expiry also stops.
3. Under **Branding**, add the privacy policy link: `https://github.com/ValdemarKJ/Cookie-clicker-autosave/blob/main/PRIVACY.md`

## 4. Build the real version and upload it

```powershell
.\store\build-store-zip.ps1 -ClientId "PASTE-THE-STORE-CLIENT-ID.apps.googleusercontent.com"
```

In the dashboard, open the item, go to **Package → Upload new package**, and pick the new zip.

## 5. Fill in the listing and submit

- **Store listing:** copy the text from LISTING.md and add the icon, screenshot and promo tile.
- **Privacy:** copy the single purpose, the permission justifications and the privacy policy URL from LISTING.md.
- **Distribution:** Public.
- Click **Submit for review**. Reviews usually take from a few days up to a couple of weeks. You'll get an email when it's live.

## Updating later

Raise `version` in `ext/manifest.json` (for example 1.0.0 to 1.0.1). Then run the build script with the same `-ClientId`, upload the zip under **Package**, and submit again.
