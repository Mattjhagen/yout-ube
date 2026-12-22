'use strict';

(function initPopup() {
  const DEFAULT_SETTINGS = Object.freeze({ enabled: true, openInBackground: false, playNext: true });
  const enabledInput = document.getElementById('enabled');
  const playNextInput = document.getElementById('playNext');
  const newTabInput = document.getElementById('newTab');
  const backgroundTabInput = document.getElementById('backgroundTab');
  const destinationOptions = document.getElementById('destinationOptions');
  const enabledHelp = document.getElementById('enabledHelp');
  const status = document.getElementById('status');
  const defaultStatus = status.textContent;
  let statusTimer = null;

  function normalizeSettings(stored) {
    const value = stored || {};
    return {
      enabled: value.enabled !== false,
      openInBackground: value.openInBackground === true,
      playNext: value.playNext !== false
    };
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

  loadSettings();
})();
