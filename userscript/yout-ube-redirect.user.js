// ==UserScript==
// @name         Yout-ube Redirect
// @namespace    https://yout-ube.mattjhagen.xyz/
// @version      1.2.0
// @description  Open YouTube video and playlist links on yout-ube.com in a new tab. Includes on/off and background-tab controls.
// @match        *://*.youtube.com/*
// @run-at       document-start
// @noframes
// @inject-into  content
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.openInTab
// @grant        GM.addStyle
// ==/UserScript==

/*
 * Yout-ube Redirect for the Userscripts app on Safari (iPhone, iPad and Mac).
 *
 * Rewrites YouTube video and playlist links on youtube.com to
 * https://www.yout-ube.com/ and opens them in a new tab.
 */
(function initYoutUbeRedirect(globalScope) {
  'use strict';

  const YOUT_UBE_ORIGIN = 'https://www.yout-ube.com';
  const DEFAULT_SETTINGS = Object.freeze({ enabled: true, openInBackground: false });
  const YOUTUBE_DOMAIN = /(^|\.)youtube\.com$/i;
  const YOUTU_BE_DOMAIN = /^(www\.)?youtu\.be$/i;
  const VIDEO_ID = /^[A-Za-z0-9_-]+$/;
  const MAX_REDIRECT_DEPTH = 2;
  const UI_ID = 'yout-ube-userscript-ui';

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

  const UI_CSS = [
    '#yout-ube-userscript-ui {',
    '  position: fixed;',
    '  right: 10px;',
    '  bottom: 92px;',
    '  z-index: 2147483647;',
    '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
    '  font-size: 14px;',
    '  line-height: 1.35;',
    '  color: #111;',
    '}',
    '#yout-ube-userscript-ui * { box-sizing: border-box; }',
    '#yout-ube-userscript-toggle {',
    '  width: 36px;',
    '  height: 36px;',
    '  border-radius: 50%;',
    '  border: 2px solid #fff;',
    '  background: #e6212f;',
    '  color: #fff;',
    '  font-size: 15px;',
    '  font-weight: 700;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);',
    '  cursor: pointer;',
    '  padding: 0;',
    '  opacity: 0.85;',
    '  -webkit-appearance: none;',
    '  appearance: none;',
    '}',
    '#yout-ube-userscript-toggle:active { transform: scale(0.96); }',
    '#yout-ube-userscript-panel {',
    '  display: none;',
    '  position: absolute;',
    '  right: 0;',
    '  bottom: 46px;',
    '  width: 230px;',
    '  padding: 12px;',
    '  border-radius: 12px;',
    '  background: #fff;',
    '  color: #111;',
    '  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.3);',
    '  border: 1px solid rgba(0, 0, 0, 0.12);',
    '}',
    '#yout-ube-userscript-panel.open { display: block; }',
    '#yout-ube-userscript-panel .yu-head {',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: space-between;',
    '  gap: 8px;',
    '  margin-bottom: 8px;',
    '}',
    '#yout-ube-userscript-panel .yu-head strong { font-size: 14px; }',
    '#yout-ube-userscript-close {',
    '  border: 0;',
    '  background: transparent;',
    '  color: #555;',
    '  font-size: 20px;',
    '  line-height: 1;',
    '  padding: 0 2px;',
    '  cursor: pointer;',
    '  -webkit-appearance: none;',
    '  appearance: none;',
    '}',
    '#yout-ube-userscript-panel .yu-row {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 8px;',
    '  padding: 6px 0;',
    '  cursor: pointer;',
    '}',
    '#yout-ube-userscript-panel .yu-row input {',
    '  width: 18px;',
    '  height: 18px;',
    '  margin: 0;',
    '  accent-color: #e6212f;',
    '}',
    '#yout-ube-userscript-panel .yu-note {',
    '  margin: 6px 0 8px;',
    '  font-size: 12px;',
    '  color: #666;',
    '}',
    '#yout-ube-userscript-panel .yu-donate {',
    '  display: inline-block;',
    '  color: #e6212f;',
    '  font-weight: 600;',
    '  text-decoration: none;',
    '}',
    '#yout-ube-userscript-panel .yu-donate:hover { text-decoration: underline; }',
    '@media (prefers-color-scheme: dark) {',
    '  #yout-ube-userscript-panel {',
    '    background: #212121;',
    '    color: #f1f1f1;',
    '    border-color: rgba(255, 255, 255, 0.16);',
    '  }',
    '  #yout-ube-userscript-close { color: #f1f1f1; }',
    '  #yout-ube-userscript-panel .yu-note { color: #aaa; }',
    '  #yout-ube-userscript-panel .yu-donate { color: #ff6b6b; }',
    '}'
  ].join('\n');

  // Each rewritten anchor keeps its original attributes so they can be restored
  // when redirects are turned off or YouTube reuses the element for another link.
  const rewrittenAnchors = new WeakMap();
  let observer = null;
  let active = false;
  let ui = null;
  // Start as off until stored settings load, so a disabled script never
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

  function isUiNode(node) {
    if (!ui || !node) return false;
    if (node === ui) return true;
    return typeof ui.contains === 'function' && ui.contains(node);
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
    if (!anchor || anchor.nodeType !== 1 || anchor.tagName !== 'A' || isUiNode(anchor)) return;
    const href = anchor.getAttribute('href');
    const converted = href === null ? null : convertUrl(href, pageBase());
    applyRewrite(anchor, converted);
  }

  function rewriteTree(root) {
    if (!root || isUiNode(root)) return;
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
          if (node.nodeType === 1 && !isUiNode(node)) rewriteTree(node);
        }
      }
    }
  }

  function scanDocument() {
    if (active) rewriteTree(document);
    mountUi();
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
    if (typeof GM !== 'undefined' && GM && typeof GM.openInTab === 'function') {
      try {
        const result = GM.openInTab(url, settings.openInBackground === true);
        if (result && typeof result.catch === 'function') {
          result.catch(function onOpenError() {
            window.open(url, '_blank', 'noopener,noreferrer');
          });
        }
        return;
      } catch (error) {
        // Fall back to window.open below.
      }
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function isInUi(event) {
    if (!ui) return false;
    if (typeof event.composedPath === 'function') {
      const path = event.composedPath();
      for (let i = 0; i < path.length; i += 1) {
        if (path[i] === ui) return true;
      }
    }
    return Boolean(event.target && typeof ui.contains === 'function' && ui.contains(event.target));
  }

  function handleClick(event) {
    if (!settings.enabled) return;
    if (event.button !== 0 || event.defaultPrevented) return;
    if (isInUi(event)) return;

    const anchor = findLink(event);
    if (!anchor) return;

    const target = clickTarget(anchor);
    if (!target) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    requestOpen(target);
  }

  function addStyles(css) {
    if (typeof GM !== 'undefined' && GM && typeof GM.addStyle === 'function') {
      try {
        GM.addStyle(css);
        return;
      } catch (error) {
        // Fall back to a style element below.
      }
    }

    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function readSetting(key, fallback) {
    if (typeof GM === 'undefined' || !GM || typeof GM.getValue !== 'function') {
      return Promise.resolve(fallback);
    }
    try {
      return GM.getValue(key, fallback).catch(function onReadError() {
        return fallback;
      });
    } catch (error) {
      return Promise.resolve(fallback);
    }
  }

  function writeSetting(key, value) {
    if (typeof GM === 'undefined' || !GM || typeof GM.setValue !== 'function') return;
    try {
      const result = GM.setValue(key, value);
      if (result && typeof result.catch === 'function') {
        result.catch(function onWriteError() {});
      }
    } catch (error) {
      // Ignore storage errors; the setting still applies for this page.
    }
  }

  function updateUi() {
    if (!ui) return;
    const enabledInput = ui.querySelector('#yout-ube-userscript-enabled');
    const backgroundInput = ui.querySelector('#yout-ube-userscript-background');
    if (enabledInput) enabledInput.checked = settings.enabled === true;
    if (backgroundInput) backgroundInput.checked = settings.openInBackground === true;
  }

  function syncUiVisibility() {
    if (!ui) return;
    ui.style.display = document.fullscreenElement ? 'none' : '';
  }

  function createUi() {
    if (ui || !document.body) return;

    addStyles(UI_CSS);

    const container = document.createElement('div');
    container.id = UI_ID;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'yout-ube-userscript-toggle';
    toggle.setAttribute('aria-label', 'Yout-ube settings');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = '\u25B6';

    const panel = document.createElement('div');
    panel.id = 'yout-ube-userscript-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Yout-ube Redirect settings');

    const head = document.createElement('div');
    head.className = 'yu-head';
    const title = document.createElement('strong');
    title.textContent = 'Yout-ube Redirect';
    const close = document.createElement('button');
    close.type = 'button';
    close.id = 'yout-ube-userscript-close';
    close.setAttribute('aria-label', 'Close settings');
    close.textContent = '\u00D7';
    head.appendChild(title);
    head.appendChild(close);

    const enabledLabel = document.createElement('label');
    enabledLabel.className = 'yu-row';
    const enabledInput = document.createElement('input');
    enabledInput.type = 'checkbox';
    enabledInput.id = 'yout-ube-userscript-enabled';
    const enabledText = document.createElement('span');
    enabledText.textContent = 'Redirect YouTube links';
    enabledLabel.appendChild(enabledInput);
    enabledLabel.appendChild(enabledText);

    const backgroundLabel = document.createElement('label');
    backgroundLabel.className = 'yu-row';
    const backgroundInput = document.createElement('input');
    backgroundInput.type = 'checkbox';
    backgroundInput.id = 'yout-ube-userscript-background';
    const backgroundText = document.createElement('span');
    backgroundText.textContent = 'Open in background tab';
    backgroundLabel.appendChild(backgroundInput);
    backgroundLabel.appendChild(backgroundText);

    const note = document.createElement('p');
    note.className = 'yu-note';
    note.textContent = 'Settings stay on this device.';

    const donate = document.createElement('a');
    donate.className = 'yu-donate';
    donate.href = 'https://account.venmo.com/u/mattjhagen';
    donate.target = '_blank';
    donate.rel = 'noopener noreferrer';
    donate.textContent = 'Donate via Venmo';

    panel.appendChild(head);
    panel.appendChild(enabledLabel);
    panel.appendChild(backgroundLabel);
    panel.appendChild(note);
    panel.appendChild(donate);
    container.appendChild(toggle);
    container.appendChild(panel);
    document.body.appendChild(container);
    ui = container;

    function setPanelOpen(open) {
      panel.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    toggle.addEventListener('click', function onToggleClick() {
      setPanelOpen(!panel.classList.contains('open'));
    });

    close.addEventListener('click', function onCloseClick() {
      setPanelOpen(false);
    });

    enabledInput.addEventListener('change', function onEnabledChange() {
      settings.enabled = enabledInput.checked;
      applyEnabledState(settings.enabled);
      writeSetting('enabled', settings.enabled);
    });

    backgroundInput.addEventListener('change', function onBackgroundChange() {
      settings.openInBackground = backgroundInput.checked;
      writeSetting('openInBackground', settings.openInBackground);
    });

    document.addEventListener('click', function onDocumentClick(event) {
      if (!panel.classList.contains('open')) return;
      if (container.contains(event.target)) return;
      setPanelOpen(false);
    }, false);

    document.addEventListener('keydown', function onDocumentKeydown(event) {
      if (event.key === 'Escape' && panel.classList.contains('open')) {
        setPanelOpen(false);
      }
    }, false);

    updateUi();
    syncUiVisibility();
  }

  function mountUi() {
    if (ui && !document.documentElement.contains(ui)) {
      ui = null;
    }
    if (ui || !document.body) return;
    createUi();
  }

  function loadInitialSettings() {
    Promise.all([
      readSetting('enabled', DEFAULT_SETTINGS.enabled),
      readSetting('openInBackground', DEFAULT_SETTINGS.openInBackground)
    ]).then(function onLoaded(values) {
      settings = normalizeSettings({ enabled: values[0], openInBackground: values[1] });
      applyEnabledState(settings.enabled);
      updateUi();
    });
  }

  window.addEventListener('click', handleClick, true);
  document.addEventListener('fullscreenchange', syncUiVisibility, false);
  document.addEventListener('webkitfullscreenchange', syncUiVisibility, false);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountUi, { once: true });
  } else {
    mountUi();
  }

  loadInitialSettings();
})(typeof globalThis !== 'undefined' ? globalThis : this);
