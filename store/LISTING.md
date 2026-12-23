# Chrome Web Store Listing — Yout-ube Redirect 1.5.0

Use this file as the copy-and-paste guide for the Chrome Web Store Developer Dashboard at <https://chrome.google.com/webstore/devconsole>.

## Upload package

- File: `store/yout-ube-redirect-1.5.0.zip`
- `manifest.json` is at the root of the zip.
- Contains only runtime files: `manifest.json`, `background.js`, `content.js`, `popup.html`, `popup.css`, `popup.js`, `welcome.html`, `welcome.css`, and `icons/*`.

## Store listing tab

| Field | Value |
| --- | --- |
| Item name | `Yout-ube Redirect` |
| Summary (max 132 characters) | `Open YouTube links in a new tab. Plays related videos after a video ends and keeps playlists in order.` |
| Category | Entertainment |
| Language | English |
| Homepage URL (optional) | `https://yout-ube.mattjhagen.xyz/` |
| Support URL | `https://github.com/Mattjhagen/yout-ube/issues` |
| Store icon | Use `icons/icon128.png` from the package (128×128 PNG, 96×96 artwork with 16px transparent padding). Copy for reference: `store/assets/icon-128.png`. |
| Screenshots | Upload in order: `store/screenshots/01-open-youtube-links.png`, `store/screenshots/02-settings-and-controls.png`, `store/screenshots/03-welcome-and-donation.png` (1280×800 RGB PNG, square corners). Update screenshot 02 so it shows the Play next switch and queue controls before submitting 1.5.0. |
| Small promo tile | `store/assets/promo-small-440x280.png` (440×280 RGB PNG). Optional but recommended for better placement. |
| Marquee promo tile (optional) | `store/assets/marquee-1400x560.png` (1400×560 RGB PNG). |

### Detailed description

```text
Yout-ube Redirect opens YouTube video and playlist links in a new tab, while your YouTube tab stays where it is. It also fixes the all-night single-video loop: a single video plays related videos after it ends, and playlists play in order and repeat as a list.

Click a video or playlist on youtube.com and the extension opens the address in a new tab. Choose whether that tab opens in front of YouTube or quietly in the background.

Features
• Play next video: after a single video ends, play related videos. Playlists keep their list and play in order.
• Queue: click + Queue on video or playlist cards, then play your queued videos in order from the popup. A playlist adds its videos in order.
• Works with video, playlist, Shorts, live, embed and youtu.be links.
• On/off switch: turn redirects off and YouTube links stay on YouTube; existing links on open tabs are restored right away.
• New tab or background tab: pick where the player opens.
• Settings save automatically and sync with your Chrome profile.
• A short welcome page opens once after installation.
• Optional Venmo donation link in the popup and on the welcome page.

How it works
The extension runs only on youtube.com pages. It finds video and playlist links on the page and rewrites them. With Play next video on, it opens a small player page at yout-ube.mattjhagen.xyz that embeds YouTube's privacy-enhanced player with a related-video or playlist queue. If you turn Play next video off, links open on yout-ube.com with its original single-video loop. YouTube home, search, channel and subscription pages stay on YouTube because yout-ube.com only serves video and playlist pages. Links inside the video player (end screens, cards and the Share button) are controlled by YouTube and are not changed.

Privacy
No accounts, no analytics, no ads and no data collection. Your settings are stored with Chrome's sync storage and are not sent to the developer. To find related videos, the extension may request a YouTube watch page from youtube.com. That request goes to YouTube. Read the privacy policy: https://yout-ube.mattjhagen.xyz/privacy.html

Good to know
Yout-ube Redirect is free. Donations are optional and do not unlock extra features. Donate via Venmo: https://account.venmo.com/u/mattjhagen
This extension is not affiliated with YouTube or yout-ube.com. With Play next video on, video and playlist links open the project's player page at yout-ube.mattjhagen.xyz, which embeds YouTube's privacy-enhanced player from youtube-nocookie.com. With it off, they open yout-ube.com, a third-party site. Whether a video plays without ads depends on YouTube.
```

## Privacy practices tab

| Question | Answer / text |
| --- | --- |
| Single purpose | `Yout-ube Redirect has one purpose: open YouTube video and playlist links in a new tab with controls to turn redirects on or off, play next videos instead of looping one video, and choose foreground or background tabs.` |
| `storage` permission justification | `Saves the user's three preferences (redirects on/off, new tab/background tab, and Play next video on/off) in chrome.storage.sync so the popup and content script use the same settings. This is not personal data.` |
| Host permission justification (`*://*.youtube.com/*`) | `The content script runs only on youtube.com pages to find video and playlist links, rewrite them, and open the target when the user clicks a link. When Play next video is on, it may request a YouTube watch page from youtube.com to read related video IDs. No other sites are accessed by the content script.` |
| Remote code | **No**, I am not using remote code. All logic is included in the package. |
| Data collection | Select **None**. The extension does not collect or use any user data categories. |
| Certifications | Confirm: not selling or transferring user data; not using or transferring data for purposes unrelated to the single purpose; not using or transferring data to determine creditworthiness or for lending purposes. |
| Privacy policy URL | `https://yout-ube.mattjhagen.xyz/privacy.html` |

Optional notes for reviewers:
- A welcome page (`welcome.html`) opens once, only when `chrome.runtime.onInstalled` fires with `reason === "install"`.
- The Venmo link (`https://account.venmo.com/u/mattjhagen`) is an optional donation link in the popup and on the welcome page. It opens in a new tab and is not tied to any feature or data collection.
- The extension adds a + Queue button to video and playlist cards on youtube.com and saves the queue in local browser storage on the device. To queue a playlist, it reads the public YouTube playlist page. With Play next video on, it opens `https://yout-ube.mattjhagen.xyz/player.html?...`, a page that embeds `https://www.youtube-nocookie.com/embed/...` in an iframe. The page gives YouTube a valid referrer so the player does not show error 153. It uses a related-video queue for single videos and keeps playlist IDs for playlist links. With Play next video off, it opens `https://www.yout-ube.com/...` as in 1.2.0.

## Distribution tab

- Visibility: **Public**
- Pricing: **Free**
- Regions: All regions where the Chrome Web Store is available (or your preferred list)
- Payments: No in-extension purchases.

## Submission steps

1. Register as a Chrome Web Store developer and sign in at <https://chrome.google.com/webstore/devconsole>.
   - One-time USD 5 registration fee.
   - 2-Step Verification is required on the Google account.
   - The account email cannot be changed later.
   - A new publisher can publish up to 2 extensions at a time.
2. Click **Add new item** and upload `store/yout-ube-redirect-1.5.0.zip` (`manifest.json` at zip root).
3. Fill or update the **Store listing** tab with the values above and upload the screenshots and promo tile.
4. Fill the **Privacy practices** tab with the answers above.
5. Set **Distribution** to Public and free.
6. Save the draft, fix any dashboard warnings, then click **Submit for review**. Review usually takes a few days. Do not share the ZIP outside the store listing if you want to keep the version verified.

## Pre-submission checklist

- [ ] Developer account registered, fee paid, 2FA enabled.
- [ ] ZIP uploaded with `manifest.json` at the root.
- [ ] Store listing copy, category and language filled.
- [ ] 1280×800 screenshots uploaded (3); screenshot 02 shows the Play next switch.
- [ ] 440×280 small promo tile uploaded.
- [ ] Privacy policy URL is live: `https://yout-ube.mattjhagen.xyz/privacy.html` returns 200 and shows the updated policy.
- [ ] Single purpose, permission justifications and data collection answers filled.
- [ ] Visibility set to Public, then submitted for review.
