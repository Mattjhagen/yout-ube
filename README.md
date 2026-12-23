# Yout-ube Redirect

A small browser extension (Manifest V3) for Chrome and Safari that opens YouTube video and playlist links in a new tab. By default, a single video plays related videos after it ends, and playlists play in order and repeat as a list. It does not loop one video all night. You can turn this off to use yout-ube.com's original single-video loop. You can also add videos to your own queue with a **+ Queue** button on YouTube.

After installation, a welcome page opens with a short setup guide and an optional Venmo donation link. The donation link is also in the toolbar popup.

## Settings

Click the extension icon in Chrome's toolbar (or in Safari's toolbar or menu) to open its settings:

- **Redirect YouTube links** — turn the extension on or off. When it is off, YouTube links stay on YouTube. Existing links on open YouTube tabs are restored right away.
- **Play next video** — when on (default), a single video plays related videos after it ends. A playlist plays in order and repeats as a list. When off, the link goes to yout-ube.com and loops the same video, as before.
- **Open clicked links in** — choose **New tab** (opens in front of YouTube) or **Background tab** (opens behind your YouTube tab).
- **Donate via Venmo** — opens [account.venmo.com/u/mattjhagen](https://account.venmo.com/u/mattjhagen) in a new tab. Donations are optional.

Settings save automatically and sync through Chrome when you are signed in. In Safari, settings stay on that device.

## Queue

Each video and playlist card on `youtube.com`, `m.youtube.com` and `music.youtube.com` shows a small **+ Queue** button in the top-left corner of its thumbnail. Click it to add the video to your queue. The button changes to **✓ Queued**. Click it again to remove the video.

On a playlist card, **+ Queue** reads the playlist page from YouTube and adds its videos to your queue in order, up to the 50-video queue limit. Click **✓ Queued** on the playlist again to remove the videos from that playlist.

Open the extension popup to see your queue. You can remove single videos, click **Clear** to empty the queue, or click **Play queue** to play all queued videos in order and repeat the list. The queue is saved on this device with local browser storage, not synced to other devices.

## Queue Player app for Mac and iPhone

Open <https://yout-ube.mattjhagen.xyz/app/> in Safari or Chrome to use a web app that works on Mac and iPhone. You can install it from the browser: on iPhone use Share → **Add to Home Screen**; on Mac use **Install App** or **Add to Dock**.

It uses YouTube's official embedded player and adds a queue (add, reorder, remove), a sleep timer, resume where you stopped, auto-next, repeat queue, playback speed and skip 10 seconds buttons. You can add videos by link or ID. With a free YouTube Data API key saved in the app's Settings, you can also search YouTube and add playlists. The key and queue stay in local storage on your device. The app does not remove ads, download videos or bypass YouTube rules.

## Donate

Yout-ube Redirect is free. If you want to support it, you can send a donation through Venmo: [account.venmo.com/u/mattjhagen](https://account.venmo.com/u/mattjhagen). Donations are optional and do not unlock any extra features.

## What it opens

With **Play next video** on (default), the extension opens a player page at `yout-ube.mattjhagen.xyz/player.html`. That page holds YouTube's privacy-enhanced embed in an iframe. YouTube needs the referrer from a real web page; a direct link to `youtube-nocookie.com` has no referrer and shows error 153 on iPhone and some other browsers.

The player page works with the Chrome extension, the Safari extension and the Safari userscript. It adds controls below the video: previous and next, skip back and forward 10 seconds, play and pause, playback speed from 0.5x to 2x, and a sleep timer from 15 to 120 minutes. It saves your playback position for each player link and your speed setting in local storage on your device, so the next open resumes where you stopped.

| Link on `youtube.com` | Opens as |
| --- | --- |
| `https://www.youtube.com/watch?v=ID` | Player page with embed `ID` and a queue of related videos; the whole queue repeats |
| `https://www.youtube.com/watch?v=ID&list=PL...` | Player page with embed `ID` and `list=PL...` starting at that video; the whole playlist repeats |
| `https://www.youtube.com/playlist?list=PL...` | Player page with embed `videoseries?list=PL...`; the whole playlist repeats |
| `https://www.youtube.com/shorts/ID` | Player page with embed `ID` and related videos when available |
| `https://www.youtube.com/live/ID` | Player page with embed `ID` and related videos when available |
| `https://www.youtube.com/embed/ID` | Player page with embed `ID` and related videos when available |
| `https://youtu.be/ID` | Player page with embed `ID` and related videos when available |

If YouTube returns no related videos for a single video, the embed uses `loop=0`, so the video does not repeat.

With **Play next video** off, links open on `https://www.yout-ube.com/` with the old behavior.

Links on `m.youtube.com` and `music.youtube.com` use the same rules. Playlist IDs are kept for videos inside a playlist.

Other YouTube pages (home, search, channels, subscriptions and so on) stay on YouTube. Links inside the video player itself (end screens, cards, the Share button) are controlled by YouTube's player and are not changed.

The extension rewrites links already on the page and keeps watching for links YouTube adds later. On click it opens the target in a new tab. For a single video with Play next on, it first reads YouTube's watch page for related video IDs, then opens the full queue. Because the link itself is rewritten, middle-click, Ctrl/Cmd-click, keyboard activation and "Open link in new tab" also work, but a middle-click on a single video opens the no-loop single-video embed without the extra related queue.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose this folder (the one that contains `manifest.json`).
5. Open `https://www.youtube.com/` and click a video or playlist. It opens in a new tab. On a single video, related videos play after it ends.

After changing the extension files, click the reload button on the extension card in `chrome://extensions`, then refresh any open YouTube tabs. After loading a newer version over an older copy, reload the extension and refresh YouTube tabs so the new toolbar button and settings take effect.

## Safari without an Apple Developer account

The free option is a userscript for the **Userscripts** app on Safari (iPhone, iPad and Mac). It needs no Apple Developer Program membership and no Mac. It has the same redirect, Play next, on/off and background-tab controls in a small red **▶** panel on YouTube.

1. Install [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887) from the App Store.
2. Enable it in Settings → Safari → Extensions and allow it on `youtube.com`.
3. Open [yout-ube-redirect.user.js](https://raw.githubusercontent.com/Mattjhagen/yout-ube/main/userscript/yout-ube-redirect.user.js) in Safari and install it from the Userscripts popup.

See [userscript/README.md](userscript/README.md) for the full steps.

## Safari on iPhone (paid Apple Developer account)

The `safari/` folder contains a Safari Web Extension build with the same features. Apple's Safari Web Extension Packager in App Store Connect builds the iPhone app in the cloud, so you do not need a Mac. You need an Apple Developer Program membership ($99/year).

1. Create an iOS app record in App Store Connect.
2. In **Users and Access** → **Xcode Cloud** → **Safari Web Extension Packager**, upload `safari/yout-ube-redirect-safari-1.5.0.zip`.
3. Install the build through TestFlight on your iPhone.
4. Enable the extension in Settings → Safari → Extensions, allow it on `youtube.com`, then open its popup from Safari's toolbar or menu.

See [safari/README.md](safari/README.md) for the full steps and notes.

## Permissions and privacy

- Site access: the content script only runs on `youtube.com` pages, as declared in `manifest.json`.
- `storage`: saves the on/off, Play next and tab settings in `chrome.storage.sync`. If you are signed in to Chrome, Chrome syncs these settings with your account. The video queue is saved on this device in `chrome.storage.local`. These values are not sent to the developer.
- To find related videos, the content script may request a YouTube watch page from `youtube.com`. The request goes to YouTube, not to the developer.
- The extension collects no data.
- It does not host videos or block ads itself. With Play next on, it opens the project's player page at `yout-ube.mattjhagen.xyz`, which embeds YouTube's privacy-enhanced player from `youtube-nocookie.com`; with it off, it opens `yout-ube.com`, a third-party site that is not affiliated with this extension. Whether a video plays without ads depends on YouTube.

Read the full [privacy policy](https://yout-ube.mattjhagen.xyz/privacy.html) (source: [PRIVACY.md](PRIVACY.md)).

## Files

- `manifest.json` — extension manifest (Manifest V3), toolbar button, popup, storage permission and content script.
- `content.js` — URL conversion, related-video parsing, link rewriting, click handling and on/off support. Has no dependencies.
- `background.js` — service worker that opens the welcome page after install and opens target tabs in front or in the background.
- `popup.html`, `popup.css`, `popup.js` — toolbar settings popup with the Play next switch, queue list and Venmo donation link.
- `welcome.html`, `welcome.css` — page shown once after installation.
- `PRIVACY.md` — privacy policy.
- `player.html` — player page at <https://yout-ube.mattjhagen.xyz/player.html>. It embeds the YouTube player in an iframe so YouTube gets a valid referrer, and adds sleep timer, resume, speed, skip and previous/next controls.
- `privacy.html`, `privacy.css` — GitHub Pages privacy policy page at <https://yout-ube.mattjhagen.xyz/privacy.html>.
- `icons/` — toolbar icon, popup icon and favicon images.
- `store/` — Chrome Web Store listing copy, screenshots and upload package.
- `safari/` — Safari Web Extension build for iPhone, iPad and Mac, with the upload zip and setup guide.
- `userscript/` — free Safari userscript version for the Userscripts app, with iPhone and Mac setup steps.
