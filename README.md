# Yout-ube Redirect

A small browser extension (Manifest V3) for Chrome and Safari that turns YouTube video and playlist links on `youtube.com` into [yout-ube.com](https://www.yout-ube.com/) links. When you click one, it opens in a new tab and leaves your YouTube tab where it is.

After installation, a welcome page opens with a short setup guide and an optional Venmo donation link. The donation link is also in the toolbar popup.

## Settings

Click the extension icon in Chrome's toolbar (or in Safari's toolbar or menu) to open its settings:

- **Redirect YouTube links** — turn the extension on or off. When it is off, YouTube links stay on YouTube. Existing links on open YouTube tabs are restored right away.
- **Open clicked links in** — choose **New tab** (opens in front of YouTube) or **Background tab** (opens behind your YouTube tab).
- **Donate via Venmo** — opens [account.venmo.com/u/mattjhagen](https://account.venmo.com/u/mattjhagen) in a new tab. Donations are optional.

Settings save automatically and sync through Chrome when you are signed in. In Safari, settings stay on that device.

## Donate

Yout-ube Redirect is free. If you want to support it, you can send a donation through Venmo: [account.venmo.com/u/mattjhagen](https://account.venmo.com/u/mattjhagen). Donations are optional and do not unlock any extra features.

## What it converts

| Link on `youtube.com` | Opens as |
| --- | --- |
| `https://www.youtube.com/watch?v=ID` | `https://www.yout-ube.com/watch?v=ID` |
| `https://www.youtube.com/watch?v=ID&list=PL...` | `https://www.yout-ube.com/watch?v=ID&list=PL...` |
| `https://www.youtube.com/playlist?list=PL...` | `https://www.yout-ube.com/embed/videoseries?list=PL...` |
| `https://www.youtube.com/shorts/ID` | `https://www.yout-ube.com/shorts/ID` |
| `https://www.youtube.com/live/ID` | `https://www.yout-ube.com/live/ID` |
| `https://www.youtube.com/embed/ID` | `https://www.yout-ube.com/embed/ID` |
| `https://youtu.be/ID` | `https://www.yout-ube.com/watch?v=ID` |

Links on `m.youtube.com` and `music.youtube.com` use the same rules. Query strings such as `list`, `index`, `t` and `si` are kept.

Playlist links use yout-ube's `/embed/videoseries?list=...` path because yout-ube redirects its `/playlist` path to its home page.

Other YouTube pages (home, search, channels, subscriptions and so on) stay on YouTube, because yout-ube.com only serves video and playlist pages. Links inside the video player itself (end screens, cards, the Share button) are controlled by YouTube's player and are not changed.

The extension rewrites links already on the page and keeps watching for links YouTube adds later. On click it opens the yout-ube.com URL in a new tab. Because the link itself is rewritten, middle-click, Ctrl/Cmd-click, keyboard activation and "Open link in new tab" from the context menu also go to yout-ube.com.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose this folder (the one that contains `manifest.json`).
5. Open `https://www.youtube.com/` and click a video or playlist. It opens on `https://www.yout-ube.com/` in a new tab.

After changing the extension files, click the reload button on the extension card in `chrome://extensions`, then refresh any open YouTube tabs. After loading a newer version over an older copy, reload the extension and refresh YouTube tabs so the new toolbar button and settings take effect.

## Safari without an Apple Developer account

The free option is a userscript for the **Userscripts** app on Safari (iPhone, iPad and Mac). It needs no Apple Developer Program membership and no Mac. It has the same redirect, on/off and background-tab controls in a small red **▶** panel on YouTube.

1. Install [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887) from the App Store.
2. Enable it in Settings → Safari → Extensions and allow it on `youtube.com`.
3. Open [yout-ube-redirect.user.js](https://raw.githubusercontent.com/Mattjhagen/yout-ube/main/userscript/yout-ube-redirect.user.js) in Safari and install it from the Userscripts popup.

See [userscript/README.md](userscript/README.md) for the full steps.

## Safari on iPhone (paid Apple Developer account)

The `safari/` folder contains a Safari Web Extension build with the same features. Apple's Safari Web Extension Packager in App Store Connect builds the iPhone app in the cloud, so you do not need a Mac. You need an Apple Developer Program membership ($99/year).

1. Create an iOS app record in App Store Connect.
2. In **Users and Access** → **Xcode Cloud** → **Safari Web Extension Packager**, upload `safari/yout-ube-redirect-safari-1.2.0.zip`.
3. Install the build through TestFlight on your iPhone.
4. Enable the extension in Settings → Safari → Extensions, allow it on `youtube.com`, then open its popup from Safari's toolbar or menu.

See [safari/README.md](safari/README.md) for the full steps and notes.

## Permissions and privacy

- Site access: the content script only runs on `youtube.com` pages, as declared in `manifest.json`.
- `storage`: saves the on/off and tab settings in `chrome.storage.sync`. If you are signed in to Chrome, Chrome syncs these settings with your account. They are not sent to the developer.
- The extension collects no data.
- It does not host videos or block ads itself. It only sends you to yout-ube.com, a third-party site that is not affiliated with this extension. Whether a video plays without ads depends on yout-ube.com and YouTube.

Read the full [privacy policy](https://yout-ube.mattjhagen.xyz/privacy.html) (source: [PRIVACY.md](PRIVACY.md)).

## Files

- `manifest.json` — extension manifest (Manifest V3), toolbar button, popup, storage permission and content script.
- `content.js` — URL conversion, link rewriting, click handling and on/off support. Has no dependencies.
- `background.js` — service worker that opens the welcome page after install and opens yout-ube.com tabs in front or in the background.
- `popup.html`, `popup.css`, `popup.js` — toolbar settings popup with the Venmo donation link.
- `welcome.html`, `welcome.css` — page shown once after installation.
- `PRIVACY.md` — privacy policy.
- `privacy.html`, `privacy.css` — GitHub Pages privacy policy page at <https://yout-ube.mattjhagen.xyz/privacy.html>.
- `icons/` — toolbar icon, popup icon and favicon images.
- `store/` — Chrome Web Store listing copy, screenshots and upload package.
- `safari/` — Safari Web Extension build for iPhone, iPad and Mac, with the upload zip and setup guide.
- `userscript/` — free Safari userscript version for the Userscripts app, with iPhone and Mac setup steps.
