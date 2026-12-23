# Privacy Policy — Yout-ube Redirect

Last updated: December 23, 2026

Yout-ube Redirect does not collect, store, sell, or share personal information. It has no analytics, no advertising, no accounts, and no remote code.

## Settings

The extension saves three settings: whether redirects are on or off, whether links open in a new tab or a background tab, and whether single videos play related videos instead of looping. It also saves your video queue on this device in local browser storage. These values are stored with `chrome.storage.sync` and `chrome.storage.local`. If you are signed in to Chrome, Google syncs them across your signed-in browsers under your Google account. The developer cannot read them. In Safari, settings stay on that device.

## YouTube pages

A content script runs only on `youtube.com` pages. It reads link addresses on the page to find YouTube videos and playlists, rewrites those links, and opens them in a new tab when you click them. When Play next video is on, it may request a YouTube watch page to read the IDs of related videos. That request goes to YouTube. It does not collect page content, browsing history, or personal information, and it does not send data to the developer.

## Player page and Queue Player web app

The player page at `yout-ube.mattjhagen.xyz/player.html` stores your playback position for each player link and your speed setting in your browser's local storage on your device, so you can resume later. These values are not sent to the developer.

The Queue Player web app at `yout-ube.mattjhagen.xyz/app/` stores your queue, playback position, speed setting and optional YouTube Data API key in your browser's local storage on your device. They are not sent to the developer. Search and playlist requests go to Google's YouTube Data API with the key you provide. Playback uses YouTube's official embedded player.

## Other sites

When you click a video or playlist link with Play next video on, the extension opens the project's player page at `yout-ube.mattjhagen.xyz`, which embeds YouTube's privacy-enhanced player from `youtube-nocookie.com`. With Play next video off, it opens `yout-ube.com`. When you click a donation link, the extension opens `account.venmo.com`. Those sites are operated by third parties and have their own privacy policies. The extension does not send them any data beyond the normal web request your browser makes when it opens a page.

## Changes

If this policy changes, the updated version will be posted at this address.

## Contact

Questions or reports: open an issue at [github.com/Mattjhagen/yout-ube/issues](https://github.com/Mattjhagen/yout-ube/issues).
