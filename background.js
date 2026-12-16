/*
 * Yout-ube Redirect service worker.
 *
 * Opens yout-ube.com URLs in a new tab, in front or in the background
 * depending on the saved settings.
 */
'use strict';

const YOUT_UBE_ORIGIN = 'https://www.yout-ube.com';
const DEFAULT_SETTINGS = Object.freeze({ enabled: true, openInBackground: false });

function normalizeSettings(stored) {
  const value = stored || {};
  return {
    enabled: value.enabled !== false,
    openInBackground: value.openInBackground === true
  };
}

function loadSettings() {
  return new Promise(function load(resolve) {
    chrome.storage.sync.get(DEFAULT_SETTINGS, function onLoaded(stored) {
      if (chrome.runtime.lastError) {
        resolve(normalizeSettings(DEFAULT_SETTINGS));
        return;
      }
      resolve(normalizeSettings(stored));
    });
  });
}

function isYoutUbeUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.origin === YOUT_UBE_ORIGIN;
  } catch (error) {
    return false;
  }
}

chrome.runtime.onInstalled.addListener(function handleInstalled(details) {
  if (!details || details.reason !== 'install') return;
  chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
});

chrome.runtime.onMessage.addListener(function handleMessage(message, sender, sendResponse) {
  if (!message || message.type !== 'open-yout-ube') return false;

  if (!isYoutUbeUrl(message.url)) {
    sendResponse({ ok: false, error: 'invalid-url' });
    return false;
  }

  loadSettings().then(function openTab(settings) {
    if (!settings.enabled) {
      sendResponse({ ok: false, error: 'disabled' });
      return;
    }

    chrome.tabs.create({
      url: message.url,
      active: !settings.openInBackground
    }, function onCreated() {
      if (chrome.runtime.lastError) {
        sendResponse({ ok: false, error: chrome.runtime.lastError.message });
        return;
      }
      sendResponse({ ok: true });
    });
  }).catch(function onError(error) {
    sendResponse({ ok: false, error: String(error) });
  });

  // Keep the message channel open for the async response.
  return true;
});
