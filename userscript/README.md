# Yout-ube Redirect for Safari without an Apple Developer account

This is a free userscript version for Safari on iPhone, iPad and Mac. It uses the free **Userscripts** app from the App Store. You do not need an Apple Developer Program membership, a Mac or Xcode.

It does the same job as the extension:

- Opens YouTube video and playlist links in a new tab.
- Plays related videos after a single video ends, so it does not loop one video all night. Playlists play in order and repeat as a list.
- Adds a **+ Queue** button to video cards and playlist cards on YouTube. A playlist adds its videos in order. Use **Play queue** in the red **▶** panel to play your queued videos in order.
- Opens clicked links in front or in the background.
- Has an on/off switch, the Play next switch, queue controls and a Venmo donation link in a small settings panel.
- Collects no data.

## Install on iPhone or iPad

1. Install **Userscripts** from the App Store: <https://apps.apple.com/us/app/userscripts/id1463298887>. It is free and open source.
2. Open the Userscripts app once. Newer versions set a scripts folder automatically. If asked, choose a folder (an iCloud Drive folder lets you share scripts with a Mac).
3. Enable the extension in Safari:
   - **iOS 18 and later:** Settings → **Apps** → **Safari** → **Extensions** → **Userscripts** → turn it on.
   - **Earlier iOS:** Settings → **Safari** → **Extensions** → **Userscripts** → turn it on.
   - Allow Userscripts on `youtube.com` (or **All Websites**).
4. In Safari, open this link:
   <https://raw.githubusercontent.com/Mattjhagen/yout-ube/main/userscript/yout-ube-redirect.user.js>
5. Tap the extensions button in Safari's address bar (or the **...** menu), open **Userscripts**, and tap the install prompt for **Yout-ube Redirect**.
   - You can also save `yout-ube-redirect.user.js` into the Userscripts folder in the Files app.
6. Open `https://www.youtube.com/` and tap a video or playlist. It should open in a new tab.

If the script does not run after you install or edit it, open the Userscripts popup once, then refresh the YouTube tab.

## Settings

On YouTube, tap the small red **▶** button near the bottom-right corner. The panel has:

- **Redirect YouTube links** — turn redirects on or off.
- **Play next videos instead of looping one video** — when on, a single video plays related videos after it ends, and playlists play in order. When off, yout-ube.com loops the video like before.
- **Open in background tab** — open the new tab behind your YouTube tab.
- **Queue** — tap **+ Queue** on a video or playlist card to add it to your queue. A playlist adds its videos in order. Tap **Play queue** to play all queued videos in order, or **Clear** to empty the queue.
- **Donate via Venmo** — opens <https://account.venmo.com/u/mattjhagen>. Donations are optional.

Settings stay on the device where you set them. Safari does not sync them between devices.

You can also turn the whole script off in the Userscripts popup, which lists the scripts that match the current page.

## Mac

The same Userscripts app works in Safari on macOS 12 or later. Install the app, enable it in Safari settings, and install the same script link. The red **▶** settings button works the same way.

## Notes

- Userscripts is a separate free app. It is not made by this project.
- With Play next on, the script opens a player page at `https://yout-ube.mattjhagen.xyz/player.html`, which embeds the YouTube player in an iframe. YouTube needs the referrer from a real page; a direct embed link shows error 153 on iPhone and some other browsers.
- To find related videos, the script may request a YouTube watch page from `youtube.com`. The request goes to YouTube, not to the developer.
- This userscript is an alternative to the Safari Web Extension package in [../safari/](../safari/). The extension package needs an Apple Developer Program membership ($99/year) for App Store Connect packaging and TestFlight.
- The script only runs on `youtube.com` pages. It does not run in the YouTube app.
- The script collects no data. Privacy policy: <https://yout-ube.mattjhagen.xyz/privacy.html> (source: [PRIVACY.md](../PRIVACY.md)).
