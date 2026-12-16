# Yout-ube Redirect

A small Chrome extension (Manifest V3) that turns YouTube video and playlist links on `youtube.com` into [yout-ube.com](https://www.yout-ube.com/) links. When you click one, it opens in a new tab and leaves your YouTube tab where it is.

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

The extension rewrites links already on the page, keeps watching for links YouTube adds later, and opens them in a new tab on click. It also handles plain clicks, Ctrl/Cmd-clicks, middle-clicks, keyboard activation and "Open link in new tab" from the context menu, because the link itself is rewritten.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose this folder (the one that contains `manifest.json`).
5. Open `https://www.youtube.com/` and click a video or playlist. It opens on `https://www.yout-ube.com/` in a new tab.

After changing the extension files, click the reload button on the extension card in `chrome://extensions`, then refresh any open YouTube tabs.

## Permissions and privacy

- The extension only runs on `youtube.com` pages (declared in `manifest.json`).
- It requests no Chrome permissions beyond that site access.
- It collects no data and sends nothing to the developer.
- It does not host videos or block ads itself. It only sends you to yout-ube.com, a third-party site that is not affiliated with this extension. Whether a video plays without ads depends on yout-ube.com and YouTube.

## Files

- `manifest.json` — extension manifest (Manifest V3, content script on `*.youtube.com`).
- `content.js` — URL conversion, link rewriting and click handling. Has no dependencies.
- `icons/` — toolbar and Chrome Web Store icons.
