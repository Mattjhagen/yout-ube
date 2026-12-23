/*
 * Yout-ube Redirect
 *
 * Rewrites YouTube video and playlist links on youtube.com and opens them
 * in a new tab. By default it plays related videos after a single video and
 * plays playlists in order instead of looping one video all night. Turn off
 * "Play next video" to use yout-ube.com's original single-video loop.
 */
(function initYoutUbeRedirect(globalScope) {
  'use strict';

  const YOUT_UBE_ORIGIN = 'https://www.yout-ube.com';
  const PLAYER_PAGE_ORIGIN = 'https://yout-ube.mattjhagen.xyz';
  const YOUTUBE_NOCOOKIE_ORIGIN = 'https://www.youtube-nocookie.com';
  const DEFAULT_SETTINGS = Object.freeze({ enabled: true, openInBackground: false, playNext: true });
  const YOUTUBE_DOMAIN = /(^|\.)youtube\.com$/i;
  const YOUTU_BE_DOMAIN = /^(www\.)?youtu\.be$/i;
  const VIDEO_ID = /^[A-Za-z0-9_-]+$/;
  const LIST_ID = /^[A-Za-z0-9_-]+$/;
  const MAX_REDIRECT_DEPTH = 2;
  const RELATED_LIMIT = 20;
  const RELATED_TIMEOUT_MS = 2500;
  const PLAYLIST_TIMEOUT_MS = 6000;
  const QUEUE_LIMIT = 50;
  const CARD_SELECTOR = [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-grid-video-renderer',
    'ytd-compact-video-renderer',
    'ytd-playlist-video-renderer',
    'ytd-reel-item-renderer',
    'yt-lockup-view-model',
    'ytm-video-with-context-renderer',
    'ytm-compact-video-renderer',
    'ytm-rich-item-renderer',
    'ytm-reel-item-renderer',
    'ytm-shorts-lockup-view-model',
    'ytm-playlist-video-renderer'
  ].join(',');
  const QUEUE_CSS = [
    '.yout-ube-add-btn { position: absolute; top: 6px; left: 6px; z-index: 30; display: inline-flex; align-items: center; justify-content: center; min-height: 26px; padding: 4px 9px; border: 0; border-radius: 999px; background: rgba(0, 0, 0, 0.8); color: #fff; font: 600 12px/1.2 Roboto, Arial, sans-serif; cursor: pointer; opacity: 0.92; -webkit-appearance: none; appearance: none; }',
    '.yout-ube-add-btn:hover, .yout-ube-add-btn:focus-visible { background: #e6212f; opacity: 1; }',
    '.yout-ube-add-btn.queued { background: #e6212f; }',
    '[data-yout-ube-card="1"] { position: relative !important; }'
  ].join('\n');

  function cleanPath(pathname) {
    if (!pathname || pathname === '/') return '/';
    return pathname.replace(/\/+$/, '') || '/';
  }

  function hasValue(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  function youtUbeUrl(path, url) {
    return YOUT_UBE_ORIGIN + path + url.search + url.hash;
  }

  function convertParsedUrl(url, depth) {
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

    const host = url.hostname.toLowerCase();
    const path = cleanPath(url.pathname);

    // Short links: https://youtu.be/VIDEO_ID -> https://www.yout-ube.com/watch?v=VIDEO_ID
    if (YOUTU_BE_DOMAIN.test(host)) {
      const match = path.match(/^\/([^/]+)$/);
      if (!match || !VIDEO_ID.test(match[1])) return null;

      const params = new URLSearchParams();
      params.set('v', match[1]);
      url.searchParams.forEach(function copyParam(value, key) {
        if (key !== 'v') params.append(key, value);
      });
      return YOUT_UBE_ORIGIN + '/watch?' + params.toString() + url.hash;
    }

    // Only links that point at YouTube itself are converted.
    if (!YOUTUBE_DOMAIN.test(host)) return null;

    // Videos, including videos inside a playlist.
    if (path === '/watch') {
      if (hasValue(url.searchParams.get('v'))) {
        return youtUbeUrl('/watch', url);
      }
      if (hasValue(url.searchParams.get('list'))) {
        return youtUbeUrl('/embed/videoseries', url);
      }
      return null;
    }

    // Playlists. yout-ube redirects /playlist to its home page, so use its
    // playlist embed path instead.
    if (path === '/playlist' || path === '/embed/videoseries') {
      if (!hasValue(url.searchParams.get('list'))) return null;
      return youtUbeUrl('/embed/videoseries', url);
    }

    // Shorts, live streams and embeds keep their path on yout-ube.
    const idPath = path.match(/^\/(shorts|live|embed)\/([^/]+)$/);
    if (idPath && idPath[2] !== 'videoseries' && VIDEO_ID.test(idPath[2])) {
      return youtUbeUrl(path, url);
    }

    // YouTube sometimes wraps links in a redirect or attribution URL.
    if (depth < MAX_REDIRECT_DEPTH && (path === '/redirect' || path === '/attribution_link')) {
      const wrapped = url.searchParams.get(path === '/redirect' ? 'q' : 'u');
      if (!hasValue(wrapped)) return null;
      return convertUrl(wrapped, 'https://www.youtube.com/', depth + 1);
    }

    // Every other YouTube page (home, search, channels, etc.) stays on YouTube.
    return null;
  }

  function convertUrl(rawUrl, baseUrl, depth) {
    if (typeof rawUrl !== 'string') return null;
    const value = rawUrl.trim();
    if (!value) return null;

    let url;
    try {
      url = baseUrl ? new URL(value, baseUrl) : new URL(value);
    } catch (error) {
      return null;
    }

    return convertParsedUrl(url, typeof depth === 'number' ? depth : 0);
  }

  // Finds the video or playlist a YouTube link points at. This keeps playlist
  // IDs that yout-ube.com drops when it redirects a /watch link.
  function resolveParsedLink(url, depth) {
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

    const host = url.hostname.toLowerCase();
    const path = cleanPath(url.pathname);

    if (YOUTU_BE_DOMAIN.test(host)) {
      const match = path.match(/^\/([^/]+)$/);
      if (!match || !VIDEO_ID.test(match[1])) return null;
      const link = { type: 'video', videoId: match[1] };
      if (hasValue(url.searchParams.get('list'))) {
        link.list = url.searchParams.get('list');
      }
      return link;
    }

    if (!YOUTUBE_DOMAIN.test(host)) return null;

    if (path === '/watch') {
      const videoId = url.searchParams.get('v');
      const list = url.searchParams.get('list');
      if (hasValue(videoId)) {
        const link = { type: 'video', videoId: videoId };
        if (hasValue(list)) link.list = list;
        return link;
      }
      if (hasValue(list)) {
        return { type: 'playlist', list: list };
      }
      return null;
    }

    if (path === '/playlist' || path === '/embed/videoseries') {
      const list = url.searchParams.get('list');
      if (!hasValue(list)) return null;
      return { type: 'playlist', list: list };
    }

    const idPath = path.match(/^\/(shorts|live|embed)\/([^/]+)$/);
    if (idPath && idPath[2] !== 'videoseries' && VIDEO_ID.test(idPath[2])) {
      return { type: 'video', videoId: idPath[2] };
    }

    if (depth < MAX_REDIRECT_DEPTH && (path === '/redirect' || path === '/attribution_link')) {
      const wrapped = url.searchParams.get(path === '/redirect' ? 'q' : 'u');
      if (!hasValue(wrapped)) return null;
      return resolveLink(wrapped, 'https://www.youtube.com/', depth + 1);
    }

    return null;
  }

  function resolveLink(rawUrl, baseUrl, depth) {
    if (typeof rawUrl !== 'string') return null;
    const value = rawUrl.trim();
    if (!value) return null;

    let url;
    try {
      url = baseUrl ? new URL(value, baseUrl) : new URL(value);
    } catch (error) {
      return null;
    }

    return resolveParsedLink(url, typeof depth === 'number' ? depth : 0);
  }

  // Opens an HTTPS page that embeds the player in an iframe. A direct link to
  // youtube-nocookie.com has no HTTP Referer, so YouTube blocks it with error 153.
  function playerPageUrl(videoId, params) {
    if (videoId) params.set('v', videoId);
    return PLAYER_PAGE_ORIGIN + '/player.html?' + params.toString();
  }

  function playlistEmbedUrl(list) {
    const params = new URLSearchParams();
    params.set('list', list);
    params.set('autoplay', '1');
    params.set('iv_load_policy', '3');
    params.set('loop', '1');
    return playerPageUrl(null, params);
  }

  function videoEmbedUrl(link, relatedIds) {
    const params = new URLSearchParams();
    params.set('autoplay', '1');
    params.set('iv_load_policy', '3');

    if (hasValue(link.list)) {
      // Start at this video, then play the rest of the playlist in order.
      params.set('list', link.list);
      params.set('loop', '1');
    } else {
      const related = [];
      const candidates = Array.isArray(relatedIds) ? relatedIds : [];
      for (let i = 0; i < candidates.length; i += 1) {
        const id = candidates[i];
        if (id !== link.videoId && VIDEO_ID.test(id) && related.indexOf(id) === -1) {
          related.push(id);
        }
      }

      if (related.length > 0) {
        // Include the current video in the queue. YouTube needs it repeated in
        // the playlist parameter when a video path is also present.
        params.set('playlist', [link.videoId].concat(related).join(','));
        params.set('loop', '1');
      } else {
        // Do not loop the same video. Playback stops at the end if no related
        // videos were available.
        params.set('loop', '0');
      }
    }

    return playerPageUrl(link.videoId, params);
  }

  function embedUrlForLink(link, relatedIds) {
    if (!link) return null;
    if (link.type === 'playlist') return playlistEmbedUrl(link.list);
    return videoEmbedUrl(link, relatedIds || []);
  }

  function targetUrl(rawUrl, baseUrl, settings, relatedIds) {
    if (!settings || settings.playNext === false) {
      return convertUrl(rawUrl, baseUrl);
    }
    return embedUrlForLink(resolveLink(rawUrl, baseUrl), relatedIds);
  }

  function normalizeQueue(value) {
    const items = [];
    if (!Array.isArray(value)) return items;
    for (let i = 0; i < value.length && items.length < QUEUE_LIMIT; i += 1) {
      const item = value[i];
      const id = typeof item === 'string' ? item : item && typeof item === 'object' ? item.id : null;
      if (typeof id !== 'string' || !VIDEO_ID.test(id)) continue;
      let duplicate = false;
      for (let j = 0; j < items.length; j += 1) {
        if (items[j].id === id) {
          duplicate = true;
          break;
        }
      }
      if (duplicate) continue;
      const rawTitle = item && typeof item === 'object' && typeof item.title === 'string' ? item.title : '';
      const entry = { id: id, title: rawTitle.replace(/\s+/g, ' ').trim().slice(0, 140) || 'Video' };
      const rawList = item && typeof item === 'object' && typeof item.list === 'string' ? item.list : '';
      if (LIST_ID.test(rawList)) entry.list = rawList;
      items.push(entry);
    }
    return items;
  }

  function queuePlayUrl(value) {
    const items = normalizeQueue(value);
    if (items.length === 0) return null;
    const ids = [];
    for (let i = 0; i < items.length; i += 1) ids.push(items[i].id);
    const params = new URLSearchParams();
    params.set('autoplay', '1');
    params.set('iv_load_policy', '3');
    params.set('playlist', ids.join(','));
    params.set('loop', '1');
    return playerPageUrl(ids[0], params);
  }

  function relatedFromData(data, currentId, limit) {
    const ids = [];
    const max = typeof limit === 'number' ? limit : RELATED_LIMIT;

    function add(id) {
      if (ids.length >= max) return;
      if (typeof id !== 'string' || !VIDEO_ID.test(id)) return;
      if (id === currentId || ids.indexOf(id) !== -1) return;
      ids.push(id);
    }

    function walk(node) {
      if (!node || typeof node !== 'object' || ids.length >= max) return;

      if (Array.isArray(node)) {
        for (let i = 0; i < node.length && ids.length < max; i += 1) {
          walk(node[i]);
        }
        return;
      }

      if (node.lockupViewModel) {
        if (node.lockupViewModel.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
          add(node.lockupViewModel.contentId);
        }
        return;
      }
      if (node.compactVideoRenderer) {
        add(node.compactVideoRenderer.videoId);
        return;
      }
      if (node.videoRenderer) {
        add(node.videoRenderer.videoId);
        return;
      }
      if (node.gridVideoRenderer) {
        add(node.gridVideoRenderer.videoId);
        return;
      }
      if (node.reelShelfRenderer || node.shortsLockupViewModel) return;

      const keys = Object.keys(node);
      for (let i = 0; i < keys.length && ids.length < max; i += 1) {
        walk(node[keys[i]]);
      }
    }

    const secondary = data && data.contents &&
      data.contents.twoColumnWatchNextResults &&
      data.contents.twoColumnWatchNextResults.secondaryResults &&
      data.contents.twoColumnWatchNextResults.secondaryResults.secondaryResults &&
      data.contents.twoColumnWatchNextResults.secondaryResults.secondaryResults.results;

    if (Array.isArray(secondary)) {
      for (let i = 0; i < secondary.length && ids.length < max; i += 1) {
        walk(secondary[i]);
      }
    }

    return ids;
  }

  function extractJsonObject(html, name) {
    const markers = [
      'var ' + name + ' = ',
      'window["' + name + '"] = ',
      "window['" + name + "'] = ",
      '"' + name + '":'
    ];

    for (let m = 0; m < markers.length; m += 1) {
      let from = 0;
      while (from < html.length) {
        const markerIndex = html.indexOf(markers[m], from);
        if (markerIndex === -1) break;
        const start = html.indexOf('{', markerIndex + markers[m].length);
        if (start === -1) break;

        let depth = 0;
        let inString = false;
        let escaped = false;
        for (let i = start; i < html.length; i += 1) {
          const char = html[i];
          if (inString) {
            if (escaped) {
              escaped = false;
            } else if (char === '\\') {
              escaped = true;
            } else if (char === '"') {
              inString = false;
            }
            continue;
          }
          if (char === '"') {
            inString = true;
          } else if (char === '{') {
            depth += 1;
          } else if (char === '}') {
            depth -= 1;
            if (depth === 0) {
              try {
                return JSON.parse(html.slice(start, i + 1));
              } catch (error) {
                break;
              }
            }
          }
        }
        from = markerIndex + markers[m].length;
      }
    }
    return null;
  }

  function extractInitialData(html) {
    if (typeof html !== 'string') return null;

    const script = html.match(/<script[^>]*\bid=["']yt-initial-data["'][^>]*>([\s\S]*?)<\/script>/i);
    if (script) {
      try {
        return JSON.parse(script[1]);
      } catch (error) {
        // Fall through to the older page format below.
      }
    }
    return extractJsonObject(html, 'ytInitialData');
  }

  function textFromRuns(value) {
    if (!value || typeof value !== 'object') return '';
    if (typeof value.simpleText === 'string') return value.simpleText;
    if (!Array.isArray(value.runs)) return '';
    let text = '';
    for (let i = 0; i < value.runs.length; i += 1) {
      const run = value.runs[i];
      if (run && typeof run.text === 'string') text += run.text;
    }
    return text;
  }

  function extractPlaylistVideos(html, limit) {
    if (typeof html !== 'string' || !html) return [];
    const max = typeof limit === 'number' ? limit : QUEUE_LIMIT;
    const items = [];

    function add(id, title) {
      if (items.length >= max) return;
      if (typeof id !== 'string' || !VIDEO_ID.test(id)) return;
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].id === id) return;
      }
      const clean = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim().slice(0, 140) : '';
      items.push({ id: id, title: clean || 'Video' });
    }

    const data = extractInitialData(html);
    if (!data) return items;

    function walk(node) {
      if (!node || typeof node !== 'object' || items.length >= max) return;

      if (Array.isArray(node)) {
        for (let i = 0; i < node.length && items.length < max; i += 1) {
          walk(node[i]);
        }
        return;
      }

      if (node.lockupViewModel) {
        const lockup = node.lockupViewModel;
        if (lockup.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
          let title = '';
          try {
            title = lockup.metadata.lockupMetadataViewModel.title.content;
          } catch (error) {
            title = '';
          }
          add(lockup.contentId, title);
        }
        return;
      }

      if (node.playlistVideoRenderer) {
        const renderer = node.playlistVideoRenderer;
        add(renderer.videoId, textFromRuns(renderer.title));
        return;
      }

      const keys = Object.keys(node);
      for (let k = 0; k < keys.length && items.length < max; k += 1) {
        walk(node[keys[k]]);
      }
    }

    walk(data);
    return items;
  }

  function extractRelatedVideoIds(html, currentId, limit) {
    if (typeof html !== 'string' || !html) return [];
    const max = typeof limit === 'number' ? limit : RELATED_LIMIT;

    const data = extractInitialData(html);
    const ids = data ? relatedFromData(data, currentId, max) : [];
    if (ids.length > 0) return ids;

    // Older or text-only responses may not have the JSON in a script element.
    // Fall back to watch links on the page.
    const fallback = [];
    const pattern = /"watchEndpoint":\{"videoId":"([A-Za-z0-9_-]+)"/g;
    let match = pattern.exec(html);
    while (match && fallback.length < max) {
      const id = match[1];
      if (id !== currentId && fallback.indexOf(id) === -1) fallback.push(id);
      match = pattern.exec(html);
    }
    return fallback;
  }

  function normalizeSettings(stored) {
    const value = stored || {};
    return {
      enabled: value.enabled !== false,
      openInBackground: value.openInBackground === true,
      playNext: value.playNext !== false
    };
  }

  // Node can load the converter for testing without a browser.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      convertUrl: convertUrl,
      resolveLink: resolveLink,
      playlistEmbedUrl: playlistEmbedUrl,
      videoEmbedUrl: videoEmbedUrl,
      embedUrlForLink: embedUrlForLink,
      targetUrl: targetUrl,
      extractInitialData: extractInitialData,
      extractRelatedVideoIds: extractRelatedVideoIds,
      extractPlaylistVideos: extractPlaylistVideos,
      normalizeSettings: normalizeSettings,
      normalizeQueue: normalizeQueue,
      queuePlayUrl: queuePlayUrl,
      YOUT_UBE_ORIGIN: YOUT_UBE_ORIGIN,
      PLAYER_PAGE_ORIGIN: PLAYER_PAGE_ORIGIN,
      YOUTUBE_NOCOOKIE_ORIGIN: YOUTUBE_NOCOOKIE_ORIGIN,
      DEFAULT_SETTINGS: DEFAULT_SETTINGS
    };
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Each rewritten anchor keeps its original attributes so they can be restored
  // when redirects are turned off or YouTube reuses the element for another link.
  const rewrittenAnchors = new WeakMap();
  const relatedCache = new Map();
  const playlistCache = new Map();
  let observer = null;
  let active = false;
  let queue = [];
  // Start as off until stored settings load, so a disabled extension never
  // touches the page.
  let settings = { enabled: false, openInBackground: DEFAULT_SETTINGS.openInBackground, playNext: DEFAULT_SETTINGS.playNext };

  function pageBase() {
    return document.baseURI || window.location.href;
  }

  function restoreAttribute(element, name, value) {
    if (value === null) {
      element.removeAttribute(name);
    } else {
      element.setAttribute(name, value);
    }
  }

  function applyRewrite(anchor, convertedUrl) {
    const currentHref = anchor.getAttribute('href');
    const state = rewrittenAnchors.get(anchor);

    if (!convertedUrl) {
      if (state) {
        if (currentHref === state.href) {
          restoreAttribute(anchor, 'href', state.originalHref);
        }
        restoreAttribute(anchor, 'target', state.originalTarget);
        restoreAttribute(anchor, 'rel', state.originalRel);
        rewrittenAnchors.delete(anchor);
      }
      return;
    }

    if (!state) {
      rewrittenAnchors.set(anchor, {
        href: convertedUrl,
        originalHref: currentHref,
        originalTarget: anchor.getAttribute('target'),
        originalRel: anchor.getAttribute('rel')
      });
    } else {
      if (currentHref !== state.href) {
        // YouTube pointed the same element at another video.
        state.originalHref = currentHref;
      }
      state.href = convertedUrl;
    }

    if (currentHref !== convertedUrl) {
      anchor.setAttribute('href', convertedUrl);
    }
    if (anchor.getAttribute('target') !== '_blank') {
      anchor.setAttribute('target', '_blank');
    }

    const relTokens = new Set((anchor.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    if (!relTokens.has('noopener') || !relTokens.has('noreferrer')) {
      relTokens.add('noopener');
      relTokens.add('noreferrer');
      anchor.setAttribute('rel', Array.from(relTokens).join(' '));
    }
  }

  function rewriteAnchor(anchor) {
    if (!anchor || anchor.nodeType !== 1 || anchor.tagName !== 'A') return;
    const currentHref = anchor.getAttribute('href');
    const state = rewrittenAnchors.get(anchor);
    const sourceHref = state && currentHref === state.href ? state.originalHref : currentHref;
    const converted = sourceHref === null ? null : targetUrl(sourceHref, pageBase(), settings, []);
    applyRewrite(anchor, converted);
  }

  function rewriteTree(root) {
    if (!root) return;
    if (root.nodeType === 1 && root.tagName === 'A') {
      rewriteAnchor(root);
    }
    // Skip leaf elements: they cannot contain descendant links.
    if (root.nodeType === 1 && !root.firstElementChild) return;
    if (typeof root.querySelectorAll !== 'function') return;

    const anchors = root.querySelectorAll('a[href]');
    for (let i = 0; i < anchors.length; i += 1) {
      rewriteAnchor(anchors[i]);
    }
  }

  function restoreAnchor(anchor) {
    const state = rewrittenAnchors.get(anchor);
    if (!state) return;

    if (anchor.getAttribute('href') === state.href) {
      restoreAttribute(anchor, 'href', state.originalHref);
    }
    restoreAttribute(anchor, 'target', state.originalTarget);
    restoreAttribute(anchor, 'rel', state.originalRel);
    rewrittenAnchors.delete(anchor);
  }

  function restoreAllAnchors() {
    const anchors = document.querySelectorAll('a');
    for (let i = 0; i < anchors.length; i += 1) {
      restoreAnchor(anchors[i]);
    }
  }

  function refreshAnchors() {
    if (!active) return;
    const anchors = document.querySelectorAll('a[href]');
    for (let i = 0; i < anchors.length; i += 1) {
      rewriteAnchor(anchors[i]);
    }
  }

  function ensureQueueStyles() {
    if (!document.documentElement || document.getElementById('yout-ube-queue-style')) return;
    const style = document.createElement('style');
    style.id = 'yout-ube-queue-style';
    style.textContent = QUEUE_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function isQueued(videoId) {
    for (let i = 0; i < queue.length; i += 1) {
      if (queue[i].id === videoId) return true;
    }
    return false;
  }

  function isPlaylistQueued(listId) {
    for (let i = 0; i < queue.length; i += 1) {
      if (queue[i].list === listId) return true;
    }
    return false;
  }

  function updateQueueButton(button) {
    if (!button) return;
    const id = button.getAttribute('data-yout-ube-queue-id') || '';
    const kind = button.getAttribute('data-yout-ube-kind') || 'video';
    if (button.getAttribute('data-yout-ube-busy') === '1') {
      button.textContent = 'Adding...';
      button.disabled = true;
      return;
    }
    button.disabled = false;
    const queued = kind === 'playlist' ? isPlaylistQueued(id) : isQueued(id);
    button.textContent = queued ? '\u2713 Queued' : '+ Queue';
    button.classList.toggle('queued', queued);
    button.setAttribute('aria-pressed', queued ? 'true' : 'false');
    const action = kind === 'playlist'
      ? (queued ? 'Remove playlist from queue' : 'Add playlist to queue')
      : (queued ? 'Remove from queue' : 'Add to queue');
    button.setAttribute('aria-label', action);
    button.title = action;
  }

  function refreshQueueButtons() {
    const buttons = document.querySelectorAll('.yout-ube-add-btn');
    for (let i = 0; i < buttons.length; i += 1) {
      updateQueueButton(buttons[i]);
    }
  }

  function saveQueue() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local ||
        typeof chrome.storage.local.set !== 'function') return;
    chrome.storage.local.set({ queue: queue });
  }

  function toggleQueue(videoId, title) {
    if (typeof videoId !== 'string' || !VIDEO_ID.test(videoId)) return;
    let found = -1;
    for (let i = 0; i < queue.length; i += 1) {
      if (queue[i].id === videoId) {
        found = i;
        break;
      }
    }
    if (found !== -1) {
      queue.splice(found, 1);
    } else {
      if (queue.length >= QUEUE_LIMIT) queue.shift();
      const clean = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim().slice(0, 140) : '';
      queue.push({ id: videoId, title: clean || 'Video' });
    }
    saveQueue();
    refreshQueueButtons();
  }

  function fetchPlaylistVideos(listId) {
    if (typeof listId !== 'string' || !LIST_ID.test(listId)) return Promise.resolve([]);
    if (playlistCache.has(listId)) return Promise.resolve(playlistCache.get(listId));

    let controller = null;
    let timer = null;
    if (typeof AbortController !== 'undefined') {
      controller = new AbortController();
      timer = setTimeout(function abortPlaylistFetch() {
        controller.abort();
      }, PLAYLIST_TIMEOUT_MS);
    }

    const options = {
      credentials: 'same-origin',
      headers: { Accept: 'text/html' }
    };
    if (controller) options.signal = controller.signal;

    return fetch('/playlist?list=' + encodeURIComponent(listId) + '&hl=en', options)
      .then(function readPlaylist(response) {
        if (!response.ok) throw new Error('YouTube playlist request failed');
        return response.text();
      })
      .then(function parsePlaylist(html) {
        const videos = extractPlaylistVideos(html, QUEUE_LIMIT);
        if (videos.length > 0) playlistCache.set(listId, videos);
        return videos;
      })
      .catch(function onPlaylistFetchError() {
        return [];
      })
      .then(function finishPlaylist(videos) {
        if (timer) clearTimeout(timer);
        return videos;
      });
  }

  function togglePlaylistQueue(listId, title, button) {
    if (typeof listId !== 'string' || !LIST_ID.test(listId)) return;

    if (isPlaylistQueued(listId)) {
      const remaining = [];
      for (let i = 0; i < queue.length; i += 1) {
        if (queue[i].list !== listId) remaining.push(queue[i]);
      }
      queue = remaining;
      saveQueue();
      refreshQueueButtons();
      return;
    }

    if (button) {
      button.setAttribute('data-yout-ube-busy', '1');
      updateQueueButton(button);
    }

    fetchPlaylistVideos(listId).then(function addPlaylist(videos) {
      if (button) button.removeAttribute('data-yout-ube-busy');
      if (!videos || videos.length === 0) {
        if (button) {
          button.disabled = true;
          button.textContent = 'Could not add';
          setTimeout(function resetQueueButton() {
            if (button) {
              button.disabled = false;
              updateQueueButton(button);
            }
          }, 1800);
        }
        return;
      }

      for (let i = 0; i < videos.length && queue.length < QUEUE_LIMIT; i += 1) {
        const video = videos[i];
        if (isQueued(video.id)) continue;
        queue.push({ id: video.id, title: video.title || 'Video', list: listId });
      }
      saveQueue();
      refreshQueueButtons();
    });
  }

  function cleanCardTitle(text) {
    return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  }

  function cardTitle(card, anchor) {
    const selectors = [
      '#video-title',
      'a#video-title-link',
      'yt-formatted-string#video-title',
      '.yt-lockup-metadata-view-model__title',
      'h3',
      'h2'
    ];
    for (let i = 0; i < selectors.length; i += 1) {
      const element = card.querySelector(selectors[i]);
      if (!element) continue;
      const text = cleanCardTitle(element.getAttribute('title') || element.textContent);
      if (text) return text;
    }
    const fallback = cleanCardTitle(anchor.getAttribute('aria-label') || anchor.getAttribute('title') || anchor.textContent);
    return fallback || 'Video';
  }

  function removeQueueButtons() {
    const buttons = document.querySelectorAll('.yout-ube-add-btn');
    for (let i = 0; i < buttons.length; i += 1) {
      if (buttons[i].parentNode) buttons[i].parentNode.removeChild(buttons[i]);
    }
    const cards = document.querySelectorAll('[data-yout-ube-card]');
    for (let j = 0; j < cards.length; j += 1) {
      cards[j].removeAttribute('data-yout-ube-card');
      cards[j].removeAttribute('data-yout-ube-video');
    }
  }

  function enhanceCard(card) {
    if (!card || card.nodeType !== 1) return;
    if (card.parentElement && typeof card.parentElement.closest === 'function' &&
        card.parentElement.closest(CARD_SELECTOR)) return;

    const anchors = card.querySelectorAll('a[href]');
    let anchor = null;
    let link = null;
    for (let i = 0; i < anchors.length; i += 1) {
      const href = anchors[i].getAttribute('href');
      const state = rewrittenAnchors.get(anchors[i]);
      const sourceHref = state && href === state.href ? state.originalHref : href;
      const candidate = sourceHref === null ? null : resolveLink(sourceHref, pageBase());
      if (candidate && (candidate.type === 'video' || candidate.type === 'playlist')) {
        anchor = anchors[i];
        link = candidate;
        break;
      }
    }
    if (!anchor || !link) return;

    const kind = link.type === 'playlist' ? 'playlist' : 'video';
    const itemId = link.type === 'playlist' ? link.list : link.videoId;
    const title = cardTitle(card, anchor);
    let button = card.querySelector('.yout-ube-add-btn');
    if (button) {
      card.setAttribute('data-yout-ube-card', '1');
      card.setAttribute('data-yout-ube-video', itemId);
      button.setAttribute('data-yout-ube-kind', kind);
      button.setAttribute('data-yout-ube-queue-id', itemId);
      button.setAttribute('data-yout-ube-queue-title', title);
      updateQueueButton(button);
      return;
    }

    button = document.createElement('button');
    button.type = 'button';
    button.className = 'yout-ube-add-btn';
    button.setAttribute('data-yout-ube-kind', kind);
    button.setAttribute('data-yout-ube-queue-id', itemId);
    button.setAttribute('data-yout-ube-queue-title', title);
    button.addEventListener('click', function onQueueButtonClick(event) {
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
      const id = button.getAttribute('data-yout-ube-queue-id');
      const itemTitle = button.getAttribute('data-yout-ube-queue-title');
      if (button.getAttribute('data-yout-ube-kind') === 'playlist') {
        togglePlaylistQueue(id, itemTitle, button);
      } else {
        toggleQueue(id, itemTitle);
      }
    }, true);
    card.setAttribute('data-yout-ube-card', '1');
    card.setAttribute('data-yout-ube-video', itemId);
    updateQueueButton(button);
    card.appendChild(button);
  }

  function enhanceCards(root) {
    if (!root || root.nodeType !== 1) return;
    const cards = [];
    if (typeof root.matches === 'function' && root.matches(CARD_SELECTOR)) cards.push(root);
    if (typeof root.querySelectorAll === 'function') {
      const found = root.querySelectorAll(CARD_SELECTOR);
      for (let i = 0; i < found.length; i += 1) cards.push(found[i]);
    }
    for (let i = 0; i < cards.length; i += 1) enhanceCard(cards[i]);
  }

  function handleMutations(mutations) {
    if (!active) return;

    for (let i = 0; i < mutations.length; i += 1) {
      const mutation = mutations[i];

      if (mutation.type === 'attributes') {
        const target = mutation.target;
        if (target && target.nodeType === 1 && target.tagName === 'A') {
          rewriteAnchor(target);
        }
        continue;
      }

      if (mutation.type === 'childList') {
        for (let j = 0; j < mutation.addedNodes.length; j += 1) {
          const node = mutation.addedNodes[j];
          if (node.nodeType === 1) {
            rewriteTree(node);
            enhanceCards(node);
          }
        }
      }
    }
  }

  function scanDocument() {
    if (!active) return;
    rewriteTree(document);
    enhanceCards(document.documentElement);
  }

  function applyEnabledState(enabled) {
    if (enabled === active) return;

    if (enabled) {
      active = true;
      ensureQueueStyles();
      observer = new MutationObserver(handleMutations);
      observer.observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['href']
      });
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scanDocument, { once: true });
      }
      rewriteTree(document);
      enhanceCards(document.documentElement);
      return;
    }

    active = false;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    document.removeEventListener('DOMContentLoaded', scanDocument);
    restoreAllAnchors();
    removeQueueButtons();
  }

  function findLink(event) {
    if (typeof event.composedPath === 'function') {
      const path = event.composedPath();
      for (let i = 0; i < path.length; i += 1) {
        const node = path[i];
        if (node && node.nodeType === 1 && node.tagName === 'A' && node.hasAttribute('href')) {
          return node;
        }
      }
    }

    let node = event.target;
    while (node && node.nodeType !== 1) node = node.parentNode;
    if (node && typeof node.closest === 'function') {
      return node.closest('a[href]');
    }
    return null;
  }

  function clickInfo(anchor) {
    const href = anchor.getAttribute('href');
    if (href === null) return null;

    const state = rewrittenAnchors.get(anchor);
    const sourceHref = state && href === state.href ? state.originalHref : href;
    const link = resolveLink(sourceHref, pageBase());
    if (!link) return null;

    return { sourceHref: sourceHref, link: link };
  }

  function extractRelatedFromCurrentPage(videoId) {
    try {
      if (cleanPath(window.location.pathname) !== '/watch') return [];
      if (!YOUTUBE_DOMAIN.test(window.location.hostname)) return [];
      const current = new URLSearchParams(window.location.search).get('v');
      if (current !== videoId) return [];

      const script = document.getElementById('yt-initial-data');
      if (!script || !script.textContent) return [];
      return relatedFromData(JSON.parse(script.textContent), videoId, RELATED_LIMIT);
    } catch (error) {
      return [];
    }
  }

  function fetchRelatedVideoIds(videoId) {
    if (relatedCache.has(videoId)) {
      return Promise.resolve(relatedCache.get(videoId));
    }

    const fromPage = extractRelatedFromCurrentPage(videoId);
    if (fromPage.length > 0) {
      relatedCache.set(videoId, fromPage);
      return Promise.resolve(fromPage);
    }

    let controller = null;
    let timer = null;
    if (typeof AbortController !== 'undefined') {
      controller = new AbortController();
      timer = setTimeout(function abortFetch() {
        controller.abort();
      }, RELATED_TIMEOUT_MS);
    }

    const options = {
      credentials: 'same-origin',
      headers: { Accept: 'text/html' }
    };
    if (controller) options.signal = controller.signal;

    return fetch('/watch?v=' + encodeURIComponent(videoId) + '&hl=en', options)
      .then(function readPage(response) {
        if (!response.ok) throw new Error('YouTube page request failed');
        return response.text();
      })
      .then(function parsePage(html) {
        const ids = extractRelatedVideoIds(html, videoId, RELATED_LIMIT);
        if (ids.length > 0) relatedCache.set(videoId, ids);
        return ids;
      })
      .catch(function onFetchError() {
        return [];
      })
      .then(function finish(ids) {
        if (timer) clearTimeout(timer);
        return ids;
      });
  }

  function requestOpen(url) {
    let messageSent = false;

    if (typeof chrome !== 'undefined' && chrome.runtime &&
        typeof chrome.runtime.sendMessage === 'function') {
      try {
        chrome.runtime.sendMessage({ type: 'open-yout-ube', url: url }, function onResponse(response) {
          if (chrome.runtime && chrome.runtime.lastError) {
            // The service worker did not answer; fall back to a foreground tab.
            window.open(url, '_blank', 'noopener,noreferrer');
            return;
          }
          if (response && response.ok === false && response.error === 'disabled') {
            settings.enabled = false;
            applyEnabledState(false);
          }
        });
        messageSent = true;
      } catch (error) {
        messageSent = false;
      }
    }

    if (!messageSent) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  function handleClick(event) {
    if (!settings.enabled) return;
    if (event.button !== 0 || event.defaultPrevented) return;

    const anchor = findLink(event);
    if (!anchor) return;

    const info = clickInfo(anchor);
    if (!info) return;

    const link = info.link;
    let target = null;
    let pending = null;

    if (!settings.playNext) {
      target = convertUrl(info.sourceHref, pageBase());
    } else if (link.type === 'playlist') {
      target = playlistEmbedUrl(link.list);
    } else if (hasValue(link.list)) {
      target = videoEmbedUrl(link, []);
    } else {
      pending = fetchRelatedVideoIds(link.videoId);
    }

    if (!target && !pending) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    if (target) {
      requestOpen(target);
      return;
    }

    pending.then(function openWithRelated(relatedIds) {
      requestOpen(videoEmbedUrl(link, relatedIds));
    });
  }

  function loadQueue() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) return;
    chrome.storage.local.get({ queue: [] }, function onQueueLoaded(stored) {
      if (chrome.runtime && chrome.runtime.lastError) return;
      queue = normalizeQueue(stored && stored.queue);
      refreshQueueButtons();
    });
  }

  function loadInitialSettings() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.sync) {
      settings = normalizeSettings(DEFAULT_SETTINGS);
      applyEnabledState(settings.enabled);
      return;
    }

    chrome.storage.sync.get(DEFAULT_SETTINGS, function onLoaded(stored) {
      if (chrome.runtime && chrome.runtime.lastError) {
        stored = DEFAULT_SETTINGS;
      }
      settings = normalizeSettings(stored);
      applyEnabledState(settings.enabled);
    });
  }

  window.addEventListener('click', handleClick, true);

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(function onStorageChanged(changes, areaName) {
      if (areaName === 'local') {
        if (changes.queue) {
          queue = normalizeQueue(changes.queue.newValue);
          refreshQueueButtons();
        }
        return;
      }
      if (areaName !== 'sync') return;

      if (changes.enabled) {
        settings.enabled = changes.enabled.newValue !== false;
        applyEnabledState(settings.enabled);
      }
      if (changes.openInBackground) {
        settings.openInBackground = changes.openInBackground.newValue === true;
      }
      if (changes.playNext) {
        settings.playNext = changes.playNext.newValue !== false;
        refreshAnchors();
      }
    });
  }

  loadQueue();
  loadInitialSettings();
})(typeof globalThis !== 'undefined' ? globalThis : this);
