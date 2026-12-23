'use strict';

(function initPopup() {
  const DEFAULT_SETTINGS = Object.freeze({ enabled: true, openInBackground: false, playNext: true });
  const PLAYER_PAGE_ORIGIN = 'https://yout-ube.mattjhagen.xyz';
  const VIDEO_ID = /^[A-Za-z0-9_-]+$/;
  const LIST_ID = /^[A-Za-z0-9_-]+$/;
  const QUEUE_LIMIT = 50;
  const enabledInput = document.getElementById('enabled');
  const playNextInput = document.getElementById('playNext');
  const newTabInput = document.getElementById('newTab');
  const backgroundTabInput = document.getElementById('backgroundTab');
  const destinationOptions = document.getElementById('destinationOptions');
  const enabledHelp = document.getElementById('enabledHelp');
  const status = document.getElementById('status');
  const queueCount = document.getElementById('queueCount');
  const queueList = document.getElementById('queueList');
  const playQueueButton = document.getElementById('playQueue');
  const clearQueueButton = document.getElementById('clearQueue');
  const defaultStatus = status.textContent;
  let statusTimer = null;
  let queue = [];

  function normalizeSettings(stored) {
    const value = stored || {};
    return {
      enabled: value.enabled !== false,
      openInBackground: value.openInBackground === true,
      playNext: value.playNext !== false
    };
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
    params.set('v', ids[0]);
    return PLAYER_PAGE_ORIGIN + '/player.html?' + params.toString();
  }

  function render(settings) {
    enabledInput.checked = settings.enabled;
    playNextInput.checked = settings.playNext;
    newTabInput.checked = !settings.openInBackground;
    backgroundTabInput.checked = settings.openInBackground;
    destinationOptions.disabled = !settings.enabled;

    enabledHelp.textContent = settings.enabled
      ? 'Videos and playlists open in a new tab.'
      : 'YouTube links stay on YouTube while this is off.';

    const options = document.querySelectorAll('.option');
    for (let i = 0; i < options.length; i += 1) {
      const input = options[i].querySelector('input[type="radio"]');
      options[i].classList.toggle('selected', Boolean(input && input.checked));
    }
  }

  function renderQueue() {
    if (!queueCount || !queueList || !playQueueButton || !clearQueueButton) return;

    if (queue.length === 0) {
      queueCount.textContent = 'No videos queued. Tap + Queue on YouTube videos.';
    } else {
      queueCount.textContent = queue.length + (queue.length === 1 ? ' video queued' : ' videos queued');
    }
    playQueueButton.disabled = queue.length === 0;
    clearQueueButton.disabled = queue.length === 0;
    queueList.hidden = queue.length === 0;

    while (queueList.firstChild) queueList.removeChild(queueList.firstChild);
    for (let i = 0; i < queue.length; i += 1) {
      const item = queue[i];
      const row = document.createElement('li');
      row.className = 'queue-item';

      const title = document.createElement('span');
      title.className = 'queue-title';
      title.textContent = item.title || item.id;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'queue-remove';
      remove.textContent = '\u00D7';
      remove.setAttribute('aria-label', 'Remove ' + (item.title || item.id) + ' from queue');
      remove.addEventListener('click', (function bindRemove(videoId) {
        return function onRemoveClick() {
          removeQueueItem(videoId);
        };
      })(item.id));

      row.appendChild(title);
      row.appendChild(remove);
      queueList.appendChild(row);
    }
  }

  function saveQueue() {
    chrome.storage.local.set({ queue: queue });
  }

  function removeQueueItem(videoId) {
    queue = queue.filter(function keep(item) {
      return item.id !== videoId;
    });
    saveQueue();
    renderQueue();
  }

  function loadQueue() {
    chrome.storage.local.get({ queue: [] }, function onQueueLoaded(stored) {
      if (chrome.runtime.lastError) {
        queue = [];
      } else {
        queue = normalizeQueue(stored && stored.queue);
      }
      renderQueue();
    });
  }

  function readForm() {
    return {
      enabled: enabledInput.checked,
      openInBackground: backgroundTabInput.checked,
      playNext: playNextInput.checked
    };
  }

  function showStatus(text, reset) {
    clearTimeout(statusTimer);
    statusTimer = null;
    status.textContent = text;
    if (reset) {
      statusTimer = setTimeout(function resetStatus() {
        status.textContent = defaultStatus;
        statusTimer = null;
      }, 1500);
    }
  }

  function saveSettings() {
    const next = readForm();
    render(next);

    chrome.storage.sync.set(next, function onSaved() {
      if (chrome.runtime.lastError) {
        showStatus('Could not save settings.', false);
        return;
      }
      showStatus('Saved', true);
    });
  }

  function loadSettings() {
    chrome.storage.sync.get(DEFAULT_SETTINGS, function onLoaded(stored) {
      if (chrome.runtime.lastError) {
        render(DEFAULT_SETTINGS);
        showStatus('Could not load settings. Using defaults.', false);
        return;
      }
      render(normalizeSettings(stored));
    });
  }

  enabledInput.addEventListener('change', saveSettings);
  playNextInput.addEventListener('change', saveSettings);
  newTabInput.addEventListener('change', saveSettings);
  backgroundTabInput.addEventListener('change', saveSettings);

  if (playQueueButton) {
    playQueueButton.addEventListener('click', function onPlayQueueClick() {
      const url = queuePlayUrl(queue);
      if (!url) return;
      chrome.tabs.create({ url: url, active: true });
    });
  }

  if (clearQueueButton) {
    clearQueueButton.addEventListener('click', function onClearQueueClick() {
      queue = [];
      saveQueue();
      renderQueue();
    });
  }

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(function onStorageChanged(changes, areaName) {
      if (areaName !== 'local' || !changes.queue) return;
      queue = normalizeQueue(changes.queue.newValue);
      renderQueue();
    });
  }

  loadQueue();
  loadSettings();
})();
