/*
 * Yout-ube Redirect
 *
 * Rewrites YouTube video and playlist links on youtube.com to
 * https://www.yout-ube.com/ and asks the extension to open them in a new tab.
 */
(function initYoutUbeRedirect(globalScope) {
  'use strict';

  const YOUT_UBE_ORIGIN = 'https://www.yout-ube.com';
  const DEFAULT_SETTINGS = Object.freeze({ enabled: true, openInBackground: false });
  const YOUTUBE_DOMAIN = /(^|\.)youtube\.com$/i;
  const YOUTU_BE_DOMAIN = /^(www\.)?youtu\.be$/i;
  const VIDEO_ID = /^[A-Za-z0-9_-]+$/;
  const MAX_REDIRECT_DEPTH = 2;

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

  function normalizeSettings(stored) {
    const value = stored || {};
    return {
      enabled: value.enabled !== false,
      openInBackground: value.openInBackground === true
    };
  }

  // Node can load the converter for testing without a browser.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      convertUrl: convertUrl,
      normalizeSettings: normalizeSettings,
      YOUT_UBE_ORIGIN: YOUT_UBE_ORIGIN,
      DEFAULT_SETTINGS: DEFAULT_SETTINGS
    };
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Each rewritten anchor keeps its original attributes so they can be restored
  // when redirects are turned off or YouTube reuses the element for another link.
  const rewrittenAnchors = new WeakMap();
  let observer = null;
  let active = false;
  // Start as off until stored settings load, so a disabled extension never
  // touches the page.
  let settings = { enabled: false, openInBackground: DEFAULT_SETTINGS.openInBackground };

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
      // Undo our changes only when YouTube replaces the href we wrote.
      if (state && currentHref !== state.href) {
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
    const href = anchor.getAttribute('href');
    const converted = href === null ? null : convertUrl(href, pageBase());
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
          if (node.nodeType === 1) rewriteTree(node);
        }
      }
    }
  }

  function scanDocument() {
    if (active) rewriteTree(document);
  }

  function applyEnabledState(enabled) {
    if (enabled === active) return;

    if (enabled) {
      active = true;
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
      return;
    }

    active = false;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    document.removeEventListener('DOMContentLoaded', scanDocument);
    restoreAllAnchors();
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

  function clickTarget(anchor) {
    const href = anchor.getAttribute('href');
    if (href === null) return null;

    const converted = convertUrl(href, pageBase());
    if (converted) return converted;

    // The anchor is already rewritten to our yout-ube URL.
    const state = rewrittenAnchors.get(anchor);
    if (state && href === state.href) return state.href;
    return null;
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

    const target = clickTarget(anchor);
    if (!target) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    requestOpen(target);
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
      if (areaName !== 'sync') return;

      if (changes.enabled) {
        settings.enabled = changes.enabled.newValue !== false;
        applyEnabledState(settings.enabled);
      }
      if (changes.openInBackground) {
        settings.openInBackground = changes.openInBackground.newValue === true;
      }
    });
  }

  loadInitialSettings();
})(typeof globalThis !== 'undefined' ? globalThis : this);
