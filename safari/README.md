# Yout-ube Redirect for Safari (iPhone, iPad and Mac)

This folder is the Safari Web Extension build of Yout-ube Redirect. It has the same features as the Chrome extension:

- Opens YouTube video and playlist links in a new tab.
- Plays related videos after a single video ends, and plays playlists in order. With Play next video off, it uses yout-ube.com's original single-video loop.
- On/off switch, Play next switch, queue list and foreground/background tab setting in the popup. Each video and playlist card on YouTube also has a + Queue button. A playlist adds its videos in order.
- One-time welcome page with the Venmo donation link.
- No data collection.

The upload package is `yout-ube-redirect-safari-1.5.0.zip`. It contains the full extension with `manifest.json` at the root.

**No Apple Developer account?** Use the free userscript version in [../userscript/](../userscript/). It works in Safari on iPhone, iPad and Mac with the free Userscripts app and needs no Mac or paid account.

## Requirements

- An **Apple Developer Program** membership ($99/year). Apple's Safari Web Extension Packager in App Store Connect requires it.
- An iPhone, iPad or Mac signed in to the same Apple Account for TestFlight.
- No Mac or Xcode is needed for the App Store Connect packager route.

If you do not have a paid Apple Developer account, the free alternative needs a Mac with Xcode: `xcrun safari-web-extension-converter` / Xcode can install a development build on a connected iPhone, but the build expires after 7 days and must be reinstalled.

## Add it to your iPhone

### 1. Create an iOS app record

1. Sign in to [App Store Connect](https://appstoreconnect.apple.com/).
2. Open **Apps** and click **+** → **New App**.
3. Select **iOS** (and **macOS** too if you want the Mac version).
4. Enter:
   - **Name:** `Yout-ube Redirect`
   - **Primary Language:** English
   - **Bundle ID:** choose a unique reverse-domain ID, for example `xyz.mattjhagen.youtuberedirect` (create it first under Certificates, Identifiers & Profiles if it is not listed).
   - **SKU:** `yout-ube-redirect`
5. Click **Create**.

### 2. Package the extension in App Store Connect

1. In App Store Connect, open **Users and Access**. If you do not see it, click **More (...)** to show it.
2. Open the **Xcode Cloud** tab, select **Safari Web Extension Packager**, and click **Upload**.
3. Upload `yout-ube-redirect-safari-1.5.0.zip` from this folder. If the uploader asks for individual files instead, select all files in this folder except the zip and this README (`manifest.json`, the `.js`/`.html`/`.css` files, and the `icons` folder).
4. Wait for packaging to finish. You can watch the status in the Xcode Cloud tab. Packaging uses the 25 hours per month of Xcode Cloud included with the Apple Developer Program.
5. Review any compatibility warnings Apple reports. The packager assembles the iOS app and extension for you.

### 3. Install through TestFlight

1. In App Store Connect, open your app → **TestFlight** → **Internal Testing**.
2. Add yourself as an internal tester (or create an internal testing group that includes you).
3. Install **TestFlight** from the App Store on your iPhone, accept the invite, and install the Yout-ube Redirect build.
4. Open the app once if iOS asks. Then enable the extension in Safari:
   - **iOS 18 and later:** Settings → **Apps** → **Safari** → **Extensions** → **Yout-ube Redirect** → turn it on.
   - **Earlier iOS:** Settings → **Safari** → **Extensions** → **Yout-ube Redirect** → turn it on.
   - Allow the extension on `youtube.com` (or **All Websites**).
5. In Safari, open `https://www.youtube.com/`, tap the extensions button in the address bar (or the **...** menu) and open **Yout-ube Redirect** to see the popup settings.
6. Tap a YouTube video or playlist link. It should open in a new tab. A single video plays related videos after it ends.

TestFlight builds expire after 90 days. To keep using the extension after that, upload a new build and install it again, or submit the app to the App Store for review so it can be installed permanently.

## Safari notes

- Safari uses `background.scripts` with `persistent: false`, which iOS requires for background pages.
- `storage.sync` works on Safari as local storage, but Safari does not sync these settings between devices. Your settings stay on the device where you set them.
- Safari controls site access. If links on YouTube are not rewritten, check that the extension is enabled and allowed on `youtube.com`.
- The welcome page opens after install when Safari allows it. The popup is always available from Safari's toolbar or menu.
- With Play next video on, the extension opens a player page at `https://yout-ube.mattjhagen.xyz/player.html`, which embeds the YouTube player in an iframe so YouTube gets a valid referrer.
- To find related videos, the content script may request a YouTube watch page from `youtube.com`. The request goes to YouTube, not to the developer.
- The extension collects no data. Privacy policy: <https://yout-ube.mattjhagen.xyz/privacy.html> (source: [PRIVACY.md](../PRIVACY.md)).

## Files

- `manifest.json` — Safari Manifest V3 manifest (background scripts, popup, storage, YouTube content script, 512px icon).
- `background.js`, `content.js`, `popup.html`, `popup.css`, `popup.js`, `welcome.html`, `welcome.css` — same runtime files as the Chrome extension.
- `icons/` — Safari icon sizes: 16, 19, 32, 38, 48, 96, 128, 256 and 512 px.
- `yout-ube-redirect-safari-1.5.0.zip` — upload package for the Safari Web Extension Packager.

## Rebuild the upload zip

From this folder:

```sh
zip -q -r -D -X yout-ube-redirect-safari-1.5.0.zip \
  manifest.json background.js content.js popup.html popup.css popup.js \
  welcome.html welcome.css icons
```

The zip must keep `manifest.json` at its root, not inside a subfolder.
