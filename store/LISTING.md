# Chrome Web Store Listing — Yout-ube Redirect 1.2.0

Use this file as the copy-and-paste guide for the Chrome Web Store Developer Dashboard at <https://chrome.google.com/webstore/devconsole>.

## Upload package

- File: `store/yout-ube-redirect-1.2.0.zip`
- `manifest.json` is at the root of the zip.
- Contains only runtime files: `manifest.json`, `background.js`, `content.js`, `popup.html`, `popup.css`, `popup.js`, `welcome.html`, `welcome.css`, and `icons/*`.

## Store listing tab

| Field | Value |
| --- | --- |
| Item name | `Yout-ube Redirect` |
| Summary (max 132 characters) | `Open YouTube video and playlist links on yout-ube.com in a new tab. Includes on/off and background-tab controls.` |
| Category | Entertainment |
| Language | English |
| Homepage URL (optional) | `https://yout-ube.mattjhagen.xyz/` |
| Support URL | `https://github.com/Mattjhagen/yout-ube/issues` |
| Store icon | Use `icons/icon128.png` from the package (128×128 PNG, 96×96 artwork with 16px transparent padding). Copy for reference: `store/assets/icon-128.png`. |
| Screenshots | Upload in order: `store/screenshots/01-open-youtube-links.png`, `store/screenshots/02-settings-and-controls.png`, `store/screenshots/03-welcome-and-donation.png` (1280×800 RGB PNG, square corners). |
| Small promo tile | `store/assets/promo-small-440x280.png` (440×280 RGB PNG). Optional but recommended for better placement. |
| Marquee promo tile (optional) | `store/assets/marquee-1400x560.png` (1400×560 RGB PNG). |

### Detailed description

```text
Yout-ube Redirect keeps YouTube video and playlist links opening where you want them: on yout-ube.com in a new tab, while your YouTube tab stays where it is.

Click a video or playlist on youtube.com and the extension opens the yout-ube.com address in a new tab. Choose whether that tab opens in front of YouTube or quietly in the background.

Features
• Works with video, playlist, Shorts, live, embed and youtu.be links.
• Keeps playlist and timestamp parameters such as list, index, t and si.
• On/off switch: turn redirects off and YouTube links stay on YouTube; existing links on open tabs are restored right away.
• New tab or background tab: pick where yout-ube.com opens.
• Settings save automatically and sync with your Chrome profile.
• A short welcome page opens once after installation.
• Optional Venmo donation link in the popup and on the welcome page.

How it works
The extension runs only on youtube.com pages. It finds video and playlist links on the page and rewrites them to yout-ube.com. When you click one, it opens in a new tab. YouTube home, search, channel and subscription pages stay on YouTube because yout-ube.com only serves video and playlist pages. Links inside the video player (end screens, cards and the Share button) are controlled by YouTube and are not changed.

Privacy
No accounts, no analytics, no ads and no data collection. Your two settings are stored with Chrome's sync storage and are not sent to the developer. Read the privacy policy: https://yout-ube.mattjhagen.xyz/privacy.html

Good to know
Yout-ube Redirect is free. Donations are optional and do not unlock extra features. Donate via Venmo: https://account.venmo.com/u/mattjhagen
This extension is not affiliated with YouTube or yout-ube.com. Video and playlist links open on yout-ube.com, a third-party site; ad-free playback depends on that site and YouTube.
```

## Privacy practices tab

| Question | Answer / text |
| --- | --- |
| Single purpose | `Yout-ube Redirect has one purpose: open YouTube video and playlist links on yout-ube.com in a new tab, with controls to turn redirects on or off and choose foreground or background tabs.` |
| `storage` permission justification | `Saves the user's two preferences (redirects on/off and new tab/background tab) in chrome.storage.sync so the popup and content script use the same settings. This is not personal data.` |
| Host permission justification (`*://*.youtube.com/*`) | `The content script runs only on youtube.com pages to find video and playlist links, rewrite them to yout-ube.com, and open the yout-ube.com URL when the user clicks a link. No other sites are accessed.` |
| Remote code | **No**, I am not using remote code. All logic is included in the package. |
| Data collection | Select **None**. The extension does not collect or use any user data categories. |
| Certifications | Confirm: not selling or transferring user data; not using or transferring data for purposes unrelated to the single purpose; not using or transferring data to determine creditworthiness or for lending purposes. |
| Privacy policy URL | `https://yout-ube.mattjhagen.xyz/privacy.html` |

Optional notes for reviewers:
- A welcome page (`welcome.html`) opens once, only when `chrome.runtime.onInstalled` fires with `reason === "install"`.
- The Venmo link (`https://account.venmo.com/u/mattjhagen`) is an optional donation link in the popup and on the welcome page. It opens in a new tab and is not tied to any feature or data collection.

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
2. Click **Add new item** and upload `store/yout-ube-redirect-1.2.0.zip` (`manifest.json` at zip root).
3. Fill the **Store listing** tab with the values above and upload the screenshots and promo tile.
4. Fill the **Privacy practices** tab with the answers above.
5. Set **Distribution** to Public and free.
6. Save the draft, fix any dashboard warnings, then click **Submit for review**. Review usually takes a few days. Do not share the ZIP outside the store listing if you want to keep the version verified.

## Pre-submission checklist

- [ ] Developer account registered, fee paid, 2FA enabled.
- [ ] ZIP uploaded with `manifest.json` at the root.
- [ ] Store listing copy, category and language filled.
- [ ] 1280×800 screenshots uploaded (3).
- [ ] 440×280 small promo tile uploaded.
- [ ] Privacy policy URL is live: `https://yout-ube.mattjhagen.xyz/privacy.html` returns 200.
- [ ] Single purpose, permission justifications and data collection answers filled.
- [ ] Visibility set to Public, then submitted for review.
