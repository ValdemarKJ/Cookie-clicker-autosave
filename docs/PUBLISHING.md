# Publishing to the Chrome Web Store (maintainers)

The store gives the extension its own ID, different from the development one fixed by `key` in the manifest. Google sign-in is tied to an extension ID, so a store release needs its own OAuth client.

Listing text lives in [store/LISTING.md](../store/LISTING.md). The images are in `store/`.

## First release

1. **Register** at https://chrome.google.com/webstore/devconsole. This is a one-time US$5 fee, plus accepting the developer agreement and verifying your contact email.
2. **Get the store ID.** Build a zip and upload it as a new item, but don't submit it yet:
   ```powershell
   .\store\build-store-zip.ps1
   ```
   Then click **New item** and upload `store\cookie-cloud-saves.zip`. Copy the 32-letter item ID.
3. **Create a store OAuth client.** In the Google Cloud project, go to **Google Auth Platform → Clients → Create client**. Choose type **Chrome extension** and enter the store item ID.
4. **Put the consent screen in production.**
   - Complete **Branding**: app name, support email, logo (optional), homepage and privacy policy links.
   - Then go to **Audience** and click **Publish app**.
   - The extension only uses `drive.file`, which Google lists as non-sensitive, so app verification isn't required.
5. **Build with the store client ID** and upload it under **Package → Upload new package**:
   ```powershell
   .\store\build-store-zip.ps1 -ClientId "STORE-CLIENT-ID.apps.googleusercontent.com"
   ```
6. **Fill in the listing and Privacy tabs** from LISTING.md, set distribution to Public, then click **Submit for review**.

## Updates

1. Raise `version` in `ext/manifest.json`.
2. Run the build script with the same `-ClientId`.
3. Upload the zip under **Package** and submit.

If you add a permission, add its justification to LISTING.md and the dashboard's Privacy tab too.
