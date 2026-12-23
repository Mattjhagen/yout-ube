(function initYoutUbePlayer() {
  'use strict';

  const STORAGE_KEY = 'yout-ube-player-v1';
  const QUEUE_MAX = 100;
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
  const API_BASE = 'https://www.googleapis.com/youtube/v3';
  const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
  const LIST_ID = /^[A-Za-z0-9_-]+$/;

  const addForm = document.getElementById('addForm');
  const addInput = document.getElementById('addInput');
  const queueList = document.getElementById('queueList');
  const queueEmpty = document.getElementById('queueEmpty');
  const queueCount = document.getElementById('queueCount');
  const clearQueueBtn = document.getElementById('clearQueueBtn');
  const nowPlaying = document.getElementById('nowPlaying');
  const playerNotice = document.getElementById('playerNotice');
  const playBtn = document.getElementById('playBtn');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const backBtn = document.getElementById('backBtn');
  const forwardBtn = document.getElementById('forwardBtn');
  const speedSelect = document.getElementById('speedSelect');
  const repeatToggle = document.getElementById('repeatToggle');
  const sleepSelect = document.getElementById('sleepSelect');
  const sleepBtn = document.getElementById('sleepBtn');
  const sleepStatus = document.getElementById('sleepStatus');
  const status = document.getElementById('status');
  const settingsPanel = document.getElementById('settingsPanel');
  const apiKeyInput = document.getElementById('apiKeyInput');
  const saveKeyBtn = document.getElementById('saveKeyBtn');
  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');

  const state = {
    queue: [],
    currentIndex: -1,
    progress: 0,
    repeatQueue: true,
    speed: 1,
    apiKey: ''
  };

  let player = null;
  let playerReady = false;
  let apiRequested = false;
  let errorStreak = 0;
  let statusTimer = null;
  let sleepInterval = null;
  let sleepEndsAt = 0;

  function normalizeQueue(value) {
    const items = [];
    if (!Array.isArray(value)) return items;
    for (let i = 0; i < value.length && items.length < QUEUE_MAX; i += 1) {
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
      items.push({
        id: id,
        title: rawTitle.replace(/\s+/g, ' ').trim().slice(0, 180) || 'Video'
      });
    }
    return items;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return;
      state.queue = normalizeQueue(data.queue);
      state.currentIndex = state.queue.length === 0 ? -1 : Math.min(Math.max(0, Number(data.currentIndex) || 0), state.queue.length - 1);
      state.progress = Math.max(0, Number(data.progress) || 0);
      state.repeatQueue = data.repeatQueue !== false;
      const savedSpeed = Number(data.speed);
      state.speed = SPEEDS.indexOf(savedSpeed) !== -1 ? savedSpeed : 1;
      state.apiKey = typeof data.apiKey === 'string' ? data.apiKey : '';
    } catch (error) {
      // Ignore broken saved data and start fresh.
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        queue: state.queue,
        currentIndex: state.currentIndex,
        progress: state.progress,
        repeatQueue: state.repeatQueue,
        speed: state.speed,
        apiKey: state.apiKey
      }));
    } catch (error) {
      // Storage can be full or blocked; playback still works.
    }
  }

  function showStatus(message) {
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = null;
    status.textContent = message || '';
    if (message) {
      statusTimer = setTimeout(function clearStatus() {
        status.textContent = '';
        statusTimer = null;
      }, 6000);
    }
  }

  function setNotice(message) {
    playerNotice.textContent = message || '';
    playerNotice.hidden = !message;
  }

  function parseYouTubeInput(raw) {
    if (typeof raw !== 'string') return null;
    const value = raw.trim();
    if (!value) return null;

    if (VIDEO_ID.test(value)) {
      return { type: 'video', videoId: value };
    }

    let url;
    try {
      url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
    } catch (error) {
      return null;
    }

    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (host === 'youtu.be') {
      const id = path.slice(1).split('/')[0];
      return VIDEO_ID.test(id) ? { type: 'video', videoId: id } : null;
    }

    if (!/(^|\.)youtube\.com$/.test(host)) return null;

    if (path === '/watch') {
      const videoId = url.searchParams.get('v');
      if (videoId && VIDEO_ID.test(videoId)) return { type: 'video', videoId: videoId };
      return null;
    }

    if (path === '/playlist' || path === '/embed/videoseries') {
      const list = url.searchParams.get('list');
      return list && LIST_ID.test(list) ? { type: 'playlist', list: list } : null;
    }

    const idPath = path.match(/^\/(shorts|live|embed)\/([^/]+)/);
    if (idPath && VIDEO_ID.test(idPath[2])) {
      return { type: 'video', videoId: idPath[2] };
    }

    return null;
  }

  function fetchVideoTitle(videoId) {
    const url = 'https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + videoId) + '&format=json';
    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(function readResponse(response) {
        return response.ok ? response.json() : null;
      })
      .then(function readTitle(data) {
        return data && typeof data.title === 'string' ? data.title.replace(/\s+/g, ' ').trim().slice(0, 180) : null;
      })
      .catch(function onTitleError() {
        return null;
      });
  }

  function addQueueItem(videoId, title) {
    if (typeof videoId !== 'string' || !VIDEO_ID.test(videoId)) return false;
    for (let i = 0; i < state.queue.length; i += 1) {
      if (state.queue[i].id === videoId) return false;
    }
    if (state.queue.length >= QUEUE_MAX) return false;
    const clean = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim().slice(0, 180) : '';
    state.queue.push({ id: videoId, title: clean || 'Video' });
    return true;
  }

  function addVideo(videoId, title) {
    if (!VIDEO_ID.test(videoId)) return;
    const wasEmpty = state.queue.length === 0;
    const existing = state.queue.some(function findExisting(item) {
      return item.id === videoId;
    });
    if (existing) {
      showStatus('That video is already in the queue.');
      return;
    }
    if (state.queue.length >= QUEUE_MAX) {
      showStatus('The queue is full (' + QUEUE_MAX + ' videos).');
      return;
    }

    addQueueItem(videoId, title);
    if (wasEmpty) {
      state.currentIndex = 0;
      state.progress = 0;
    }
    saveState();
    renderQueue();
    updateNowPlaying();
    if (wasEmpty) cueCurrentFromState();
    showStatus('Added to queue.');

    if (!title || title === 'Video') {
      fetchVideoTitle(videoId).then(function applyTitle(foundTitle) {
        if (!foundTitle) return;
        for (let i = 0; i < state.queue.length; i += 1) {
          if (state.queue[i].id === videoId && state.queue[i].title === 'Video') {
            state.queue[i].title = foundTitle;
            break;
          }
        }
        saveState();
        renderQueue();
        updateNowPlaying();
      });
    }
  }

  async function importPlaylist(listId) {
    if (!LIST_ID.test(listId)) return;
    if (!state.apiKey) {
      settingsPanel.open = true;
      showStatus('Add a YouTube Data API key in Settings to add playlists.');
      return;
    }

    showStatus('Loading playlist...');
    const wasEmpty = state.queue.length === 0;
    let added = 0;
    let pageToken = '';
    let pages = 0;

    try {
      do {
        const params = new URLSearchParams({
          part: 'snippet',
          maxResults: '50',
          playlistId: listId,
          key: state.apiKey
        });
        if (pageToken) params.set('pageToken', pageToken);

        const response = await fetch(API_BASE + '/playlistItems?' + params.toString());
        const data = await response.json();
        if (!response.ok) {
          const message = data && data.error && data.error.message ? data.error.message : 'Playlist request failed';
          throw new Error(message);
        }

        const items = Array.isArray(data.items) ? data.items : [];
        for (let i = 0; i < items.length && state.queue.length < QUEUE_MAX; i += 1) {
          const snippet = items[i].snippet || {};
          const videoId = snippet.resourceId && snippet.resourceId.videoId;
          if (addQueueItem(videoId, snippet.title)) added += 1;
        }
        pageToken = data.nextPageToken || '';
        pages += 1;
      } while (pageToken && pages < 4 && state.queue.length < QUEUE_MAX);

      if (added > 0) {
        if (wasEmpty) {
          state.currentIndex = 0;
          state.progress = 0;
        }
        saveState();
        renderQueue();
        updateNowPlaying();
        if (wasEmpty) cueCurrentFromState();
        showStatus('Added ' + added + (added === 1 ? ' video' : ' videos') + ' from the playlist.');
      } else {
        showStatus('No new videos were added. They may already be in the queue.');
      }
    } catch (error) {
      showStatus('Could not add playlist: ' + error.message);
    }
  }

  function renderSearchResults(items) {
    while (searchResults.firstChild) searchResults.removeChild(searchResults.firstChild);
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const videoId = item && item.id && item.id.videoId;
      if (!videoId || !VIDEO_ID.test(videoId)) continue;
      const snippet = item.snippet || {};
      const title = typeof snippet.title === 'string' ? snippet.title : 'Video';
      const channel = typeof snippet.channelTitle === 'string' ? snippet.channelTitle : '';

      const row = document.createElement('li');
      row.className = 'search-item';
      const copy = document.createElement('div');
      copy.className = 'search-copy';
      const titleEl = document.createElement('span');
      titleEl.className = 'search-title';
      titleEl.textContent = title;
      const channelEl = document.createElement('span');
      channelEl.className = 'search-channel';
      channelEl.textContent = channel;
      copy.appendChild(titleEl);
      copy.appendChild(channelEl);

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'search-add';
      addBtn.textContent = 'Add';
      addBtn.setAttribute('aria-label', 'Add ' + title + ' to queue');
      addBtn.addEventListener('click', (function bindAdd(id, itemTitle, button) {
        return function onAddSearchResult() {
          addVideo(id, itemTitle);
          button.disabled = true;
          button.textContent = 'Added';
        };
      })(videoId, title, addBtn));

      row.appendChild(copy);
      row.appendChild(addBtn);
      searchResults.appendChild(row);
    }
  }

  async function runSearch(term) {
    if (!term) return;
    if (!state.apiKey) {
      settingsPanel.open = true;
      showStatus('Add a YouTube Data API key in Settings to search.');
      return;
    }
    showStatus('Searching...');
    try {
      const params = new URLSearchParams({
        part: 'snippet',
        type: 'video',
        maxResults: '10',
        q: term,
        key: state.apiKey
      });
      const response = await fetch(API_BASE + '/search?' + params.toString());
      const data = await response.json();
      if (!response.ok) {
        const message = data && data.error && data.error.message ? data.error.message : 'Search failed';
        throw new Error(message);
      }
      const items = Array.isArray(data.items) ? data.items : [];
      renderSearchResults(items);
      showStatus(items.length ? 'Search results ready.' : 'No videos found.');
    } catch (error) {
      showStatus('Search error: ' + error.message);
    }
  }

  function playerVideoId() {
    try {
      if (player && typeof player.getVideoData === 'function') {
        const data = player.getVideoData();
        return data && data.video_id ? data.video_id : '';
      }
    } catch (error) {
      // Player is not ready yet.
    }
    return '';
  }

  function playerState() {
    try {
      if (playerReady && player && typeof player.getPlayerState === 'function') return player.getPlayerState();
    } catch (error) {
      // Ignore player state errors.
    }
    return -1;
  }

  function updatePlayButton(isPlaying) {
    playBtn.textContent = isPlaying ? 'Pause' : 'Play';
    playBtn.title = isPlaying ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
  }

  function applySpeed() {
    if (!playerReady || !player || typeof player.setPlaybackRate !== 'function') return;
    try {
      player.setPlaybackRate(state.speed);
    } catch (error) {
      // Older players may ignore speed changes.
    }
  }

  function getCurrentTime() {
    try {
      if (playerReady && player && typeof player.getCurrentTime === 'function') {
        const time = Number(player.getCurrentTime());
        if (isFinite(time)) return Math.max(0, time);
      }
    } catch (error) {
      // Ignore player time errors.
    }
    return state.progress || 0;
  }

  function saveProgress(override) {
    if (state.queue.length === 0 || state.currentIndex < 0) {
      state.progress = 0;
      saveState();
      return;
    }
    const time = typeof override === 'number' ? override : getCurrentTime();
    state.progress = Number.isFinite(time) && time > 0 ? time : 0;
    saveState();
  }

  function cueCurrentFromState() {
    if (!playerReady || !player || state.queue.length === 0 || state.currentIndex < 0) return;
    const item = state.queue[state.currentIndex];
    if (!item) return;
    const start = Math.max(0, Math.floor(state.progress || 0));
    try {
      if (typeof player.cueVideoById === 'function') {
        player.cueVideoById(start > 0 ? { videoId: item.id, startSeconds: start } : item.id);
      }
      applySpeed();
      setNotice('');
    } catch (error) {
      setNotice('Could not load the video. Check your connection and try again.');
    }
  }

  function playCurrent() {
    if (!playerReady || !player) {
      showStatus('The player is still loading. Try again in a moment.');
      return;
    }
    errorStreak = 0;
    if (state.queue.length === 0) {
      showStatus('Add a video to the queue first.');
      return;
    }
    if (state.currentIndex < 0 || state.currentIndex >= state.queue.length) state.currentIndex = 0;
    const item = state.queue[state.currentIndex];
    const currentId = playerVideoId();
    const start = Math.max(0, Math.floor(state.progress || 0));

    try {
      if (currentId !== item.id) {
        player.loadVideoById(start > 0 ? { videoId: item.id, startSeconds: start } : item.id);
      } else {
        player.playVideo();
      }
      applySpeed();
      setNotice('');
    } catch (error) {
      showStatus('Could not start playback.');
    }
  }

  function togglePlay() {
    if (!playerReady || !player) return;
    if (playerState() === 1) {
      try {
        player.pauseVideo();
      } catch (error) {
        // Ignore pause errors.
      }
      updatePlayButton(false);
      saveProgress();
    } else {
      playCurrent();
    }
  }

  function loadQueueIndex(index, shouldPlay) {
    if (state.queue.length === 0) return;
    let nextIndex = index;
    if (nextIndex < 0) nextIndex = 0;
    if (nextIndex >= state.queue.length) nextIndex = state.queue.length - 1;

    state.currentIndex = nextIndex;
    state.progress = 0;
    saveState();
    renderQueue();
    updateNowPlaying();

    if (!playerReady || !player) return;
    const item = state.queue[nextIndex];
    try {
      if (shouldPlay) {
        player.loadVideoById(item.id);
        applySpeed();
        setNotice('');
      } else {
        player.cueVideoById(item.id);
      }
    } catch (error) {
      showStatus('Could not load the video.');
    }
  }

  function handleNext(manual) {
    if (state.queue.length === 0) return;
    if (manual) errorStreak = 0;
    if (state.currentIndex + 1 < state.queue.length) {
      loadQueueIndex(state.currentIndex + 1, true);
      return;
    }
    if (state.repeatQueue || manual) {
      loadQueueIndex(0, true);
      return;
    }
    updatePlayButton(false);
    saveProgress(0);
  }

  function handlePrev() {
    if (state.queue.length === 0) return;
    errorStreak = 0;
    if (getCurrentTime() > 5) {
      seekBy(-getCurrentTime());
      return;
    }
    if (state.currentIndex > 0) {
      loadQueueIndex(state.currentIndex - 1, true);
    } else if (state.repeatQueue) {
      loadQueueIndex(state.queue.length - 1, true);
    } else {
      loadQueueIndex(0, true);
    }
  }

  function seekBy(delta) {
    if (!playerReady || !player || typeof player.seekTo !== 'function') return;
    const current = getCurrentTime();
    let target = Math.max(0, current + delta);
    let duration = 0;
    try {
      if (typeof player.getDuration === 'function') duration = Number(player.getDuration()) || 0;
    } catch (error) {
      duration = 0;
    }
    if (duration > 1) target = Math.min(target, duration - 1);
    try {
      player.seekTo(target, true);
      state.progress = target;
      saveState();
    } catch (error) {
      // Ignore seek errors.
    }
  }

  function handlePlayerStateChange(event) {
    const newState = event && event.data;
    if (newState === 1) {
      errorStreak = 0;
      updatePlayButton(true);
      applySpeed();
      setNotice('');
    } else if (newState === 2 || newState === 0) {
      updatePlayButton(false);
    }

    if (newState === 0) {
      saveProgress(0);
      if (state.queue.length === 0) return;
      if (state.currentIndex + 1 < state.queue.length) {
        loadQueueIndex(state.currentIndex + 1, true);
      } else if (state.repeatQueue) {
        loadQueueIndex(0, true);
      } else {
        updatePlayButton(false);
      }
    } else if (newState === 2 || newState === 5) {
      saveProgress();
    }
  }

  function handlePlayerError(event) {
    const code = event && event.data;
    const messages = {
      2: 'This video link is not valid.',
      5: 'This video cannot play in the embedded player.',
      100: 'This video is not available.',
      101: 'The owner does not allow this video in embeds.',
      150: 'The owner does not allow this video in embeds.'
    };
    errorStreak += 1;
    const message = messages[code] || 'This video could not play.';
    if (state.queue.length > 1 && errorStreak < state.queue.length) {
      showStatus(message + ' Skipping to the next video.');
      setTimeout(function skipAfterError() {
        handleNext(false);
      }, 1500);
    } else {
      showStatus(message);
      updatePlayButton(false);
    }
  }

  function handlePlayerReady() {
    playerReady = true;
    if (state.queue.length > 0 && state.currentIndex >= 0) {
      cueCurrentFromState();
    } else {
      setNotice('Add a video or playlist link to start.');
    }
    updateNowPlaying();
  }

  function initPlayer() {
    if (player || !window.YT || typeof window.YT.Player !== 'function') return;
    player = new window.YT.Player('player', {
      width: '100%',
      height: '100%',
      playerVars: {
        playsinline: 1,
        rel: 0,
        iv_load_policy: 3,
        enablejsapi: 1,
        origin: window.location.origin
      },
      events: {
        onReady: handlePlayerReady,
        onStateChange: handlePlayerStateChange,
        onError: handlePlayerError
      }
    });
  }

  function loadYouTubeApi() {
    if (window.YT && typeof window.YT.Player === 'function') {
      initPlayer();
      return;
    }
    if (apiRequested) return;
    apiRequested = true;
    window.onYouTubeIframeAPIReady = function onYouTubeIframeAPIReady() {
      initPlayer();
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = function onApiError() {
      setNotice('Could not load the YouTube player. Check your connection and refresh.');
    };
    document.head.appendChild(tag);
  }

  function renderQueue() {
    queueCount.textContent = String(state.queue.length);
    queueEmpty.hidden = state.queue.length > 0;
    while (queueList.firstChild) queueList.removeChild(queueList.firstChild);

    for (let i = 0; i < state.queue.length; i += 1) {
      const item = state.queue[i];
      const row = document.createElement('li');
      row.className = 'queue-item' + (i === state.currentIndex ? ' active' : '');

      const index = document.createElement('span');
      index.className = 'queue-index';
      index.textContent = String(i + 1);

      const titleBtn = document.createElement('button');
      titleBtn.type = 'button';
      titleBtn.className = 'queue-title-btn';
      titleBtn.textContent = item.title;
      titleBtn.title = 'Play ' + item.title;
      titleBtn.setAttribute('aria-label', 'Play ' + item.title);
      titleBtn.addEventListener('click', (function bindPlay(indexNumber) {
        return function onPlayQueueItem() {
          errorStreak = 0;
          loadQueueIndex(indexNumber, true);
        };
      })(i));

      const actions = document.createElement('div');
      actions.className = 'queue-actions';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'queue-icon-btn';
      upBtn.textContent = '\u2191';
      upBtn.setAttribute('aria-label', 'Move ' + item.title + ' up');
      upBtn.disabled = i === 0;
      upBtn.addEventListener('click', (function bindUp(indexNumber) {
        return function onMoveUp() {
          moveQueueItem(indexNumber, -1);
        };
      })(i));

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'queue-icon-btn';
      downBtn.textContent = '\u2193';
      downBtn.setAttribute('aria-label', 'Move ' + item.title + ' down');
      downBtn.disabled = i === state.queue.length - 1;
      downBtn.addEventListener('click', (function bindDown(indexNumber) {
        return function onMoveDown() {
          moveQueueItem(indexNumber, 1);
        };
      })(i));

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'queue-icon-btn remove';
      removeBtn.textContent = '\u00D7';
      removeBtn.setAttribute('aria-label', 'Remove ' + item.title + ' from queue');
      removeBtn.addEventListener('click', (function bindRemove(indexNumber) {
        return function onRemoveQueueItem() {
          removeQueueItem(indexNumber);
        };
      })(i));

      actions.appendChild(upBtn);
      actions.appendChild(downBtn);
      actions.appendChild(removeBtn);
      row.appendChild(index);
      row.appendChild(titleBtn);
      row.appendChild(actions);
      queueList.appendChild(row);
    }
  }

  function updateNowPlaying() {
    if (state.queue.length === 0 || state.currentIndex < 0 || !state.queue[state.currentIndex]) {
      nowPlaying.textContent = 'Nothing queued yet';
      document.title = 'Yout-ube Player';
      return;
    }
    const item = state.queue[state.currentIndex];
    const prefix = state.queue.length > 1 ? 'Video ' + (state.currentIndex + 1) + ' of ' + state.queue.length + ': ' : '';
    nowPlaying.textContent = prefix + item.title;
    document.title = item.title + ' - Yout-ube Player';
  }

  function moveQueueItem(index, delta) {
    const target = index + delta;
    if (index < 0 || index >= state.queue.length || target < 0 || target >= state.queue.length) return;
    const moved = state.queue[index];
    state.queue[index] = state.queue[target];
    state.queue[target] = moved;
    if (state.currentIndex === index) {
      state.currentIndex = target;
    } else if (state.currentIndex === target) {
      state.currentIndex = index;
    }
    saveState();
    renderQueue();
    updateNowPlaying();
  }

  function removeQueueItem(index) {
    if (index < 0 || index >= state.queue.length) return;
    const wasPlaying = playerState() === 1;
    const removingCurrent = index === state.currentIndex;
    state.queue.splice(index, 1);

    if (state.queue.length === 0) {
      state.currentIndex = -1;
      state.progress = 0;
      if (playerReady && player && typeof player.stopVideo === 'function') {
        try {
          player.stopVideo();
        } catch (error) {
          // Ignore stop errors.
        }
      }
      setNotice('Add a video or playlist link to start.');
      updatePlayButton(false);
    } else if (removingCurrent) {
      if (state.currentIndex >= state.queue.length) state.currentIndex = 0;
      state.progress = 0;
      const nextItem = state.queue[state.currentIndex];
      if (playerReady && player) {
        try {
          if (wasPlaying) {
            player.loadVideoById(nextItem.id);
            applySpeed();
          } else if (typeof player.cueVideoById === 'function') {
            player.cueVideoById(nextItem.id);
          }
        } catch (error) {
          // Ignore player errors.
        }
      }
      setNotice('');
    } else if (index < state.currentIndex) {
      state.currentIndex -= 1;
    }

    saveState();
    renderQueue();
    updateNowPlaying();
  }

  function clearQueue() {
    state.queue = [];
    state.currentIndex = -1;
    state.progress = 0;
    saveState();
    if (playerReady && player && typeof player.stopVideo === 'function') {
      try {
        player.stopVideo();
      } catch (error) {
        // Ignore stop errors.
      }
    }
    setNotice('Add a video or playlist link to start.');
    updatePlayButton(false);
    renderQueue();
    updateNowPlaying();
    showStatus('Queue cleared.');
  }

  function tickSleepTimer() {
    const left = sleepEndsAt - Date.now();
    if (left <= 0) {
      if (playerReady && player && typeof player.pauseVideo === 'function') {
        try {
          player.pauseVideo();
        } catch (error) {
          // Ignore pause errors.
        }
      }
      clearInterval(sleepInterval);
      sleepInterval = null;
      sleepEndsAt = 0;
      sleepStatus.textContent = 'Sleep timer ended. Playback paused.';
      sleepBtn.textContent = 'Start timer';
      updatePlayButton(false);
      saveProgress();
      return;
    }
    const totalSeconds = Math.ceil(left / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    sleepStatus.textContent = 'Sleep in ' + minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
  }

  function startSleepTimer(minutes) {
    if (!minutes || minutes <= 0) {
      cancelSleepTimer();
      return;
    }
    sleepEndsAt = Date.now() + minutes * 60000;
    if (sleepInterval) clearInterval(sleepInterval);
    sleepInterval = setInterval(tickSleepTimer, 1000);
    sleepBtn.textContent = 'Cancel timer';
    tickSleepTimer();
    showStatus('Sleep timer set for ' + minutes + ' minutes.');
  }

  function cancelSleepTimer() {
    if (sleepInterval) clearInterval(sleepInterval);
    sleepInterval = null;
    sleepEndsAt = 0;
    sleepBtn.textContent = 'Start timer';
    sleepStatus.textContent = '';
  }

  addForm.addEventListener('submit', function onAddSubmit(event) {
    event.preventDefault();
    const parsed = parseYouTubeInput(addInput.value);
    if (!parsed) {
      showStatus('Paste a YouTube video link, playlist link, or video ID.');
      return;
    }
    addInput.value = '';
    if (parsed.type === 'playlist') {
      importPlaylist(parsed.list);
    } else {
      addVideo(parsed.videoId);
    }
  });

  clearQueueBtn.addEventListener('click', clearQueue);
  playBtn.addEventListener('click', togglePlay);
  prevBtn.addEventListener('click', handlePrev);
  nextBtn.addEventListener('click', function onNextClick() {
    handleNext(true);
  });
  backBtn.addEventListener('click', function onBackClick() {
    seekBy(-10);
  });
  forwardBtn.addEventListener('click', function onForwardClick() {
    seekBy(10);
  });

  speedSelect.addEventListener('change', function onSpeedChange() {
    const value = Number(speedSelect.value);
    state.speed = SPEEDS.indexOf(value) !== -1 ? value : 1;
    applySpeed();
    saveState();
  });

  repeatToggle.addEventListener('change', function onRepeatChange() {
    state.repeatQueue = repeatToggle.checked;
    saveState();
  });

  sleepBtn.addEventListener('click', function onSleepClick() {
    if (sleepInterval) {
      cancelSleepTimer();
      return;
    }
    const minutes = Number(sleepSelect.value);
    if (!minutes) {
      showStatus('Choose a sleep timer length first.');
      return;
    }
    startSleepTimer(minutes);
  });

  sleepSelect.addEventListener('change', function onSleepSelectChange() {
    if (!sleepInterval) return;
    const minutes = Number(sleepSelect.value);
    if (minutes > 0) {
      startSleepTimer(minutes);
    } else {
      cancelSleepTimer();
    }
  });

  saveKeyBtn.addEventListener('click', function onSaveKey() {
    state.apiKey = apiKeyInput.value.trim();
    saveState();
    showStatus(state.apiKey ? 'API key saved on this device.' : 'API key removed.');
    if (!state.apiKey) {
      while (searchResults.firstChild) searchResults.removeChild(searchResults.firstChild);
    }
  });

  searchForm.addEventListener('submit', function onSearchSubmit(event) {
    event.preventDefault();
    const term = searchInput.value.trim();
    if (!term) return;
    runSearch(term);
  });

  window.addEventListener('beforeunload', function onBeforeUnload() {
    saveProgress();
  });

  document.addEventListener('visibilitychange', function onVisibilityChange() {
    if (document.visibilityState === 'hidden') saveProgress();
  });

  loadState();
  apiKeyInput.value = state.apiKey;
  speedSelect.value = String(state.speed);
  repeatToggle.checked = state.repeatQueue;
  renderQueue();
  updateNowPlaying();
  loadYouTubeApi();

  setInterval(function saveProgressPeriodically() {
    if (playerState() === 1) saveProgress();
  }, 5000);

  if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
    window.addEventListener('load', function registerServiceWorker() {
      navigator.serviceWorker.register('./sw.js').catch(function onServiceWorkerError() {
        // The app still works without offline caching.
      });
    });
  }
})();
