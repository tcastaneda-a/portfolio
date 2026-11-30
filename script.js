if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const resetScrollPosition = () => {
  if (window.location.hash) {
    history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }
  window.scrollTo(0, 0);
};

resetScrollPosition();
window.addEventListener('pageshow', resetScrollPosition);
window.addEventListener('load', resetScrollPosition);

document.getElementById('year').textContent = new Date().getFullYear();

const mobileAccordionQuery = window.matchMedia('(max-width: 650px)');
const mobileAccordionToggles = [...document.querySelectorAll('.mobile-accordion-toggle')];

const setMobileAccordionState = () => {
  if (!mobileAccordionQuery.matches) {
    document.querySelectorAll('.mobile-accordion-item').forEach((item) => item.classList.remove('is-open'));
    mobileAccordionToggles.forEach((toggle) => toggle.setAttribute('aria-expanded', 'false'));
  }
};

mobileAccordionToggles.forEach((toggle) => {
  toggle.addEventListener('click', () => {
    if (!mobileAccordionQuery.matches) return;
    const item = toggle.closest('.mobile-accordion-item');
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    item?.classList.toggle('is-open', !expanded);
  });
});

mobileAccordionQuery.addEventListener('change', setMobileAccordionState);
setMobileAccordionState();

const mainVideoElement = document.getElementById('main-video-player');
const playlistThumbnailViewport = document.getElementById('playlist-thumbnails-viewport');
const playlistThumbnails = document.getElementById('playlist-thumbnails-list');
const playlistPagination = document.getElementById('playlist-pagination');
const playlistStrip = document.querySelector('.playlist-strip');
const playlistArrows = [...document.querySelectorAll('.playlist-arrow')];
const initialVideoId = 'ZRBR51esUcw';
const playlistVideos = [
  'ZRBR51esUcw',
  'ZWIdHRPZYQM',
  '4DBuCgOX5nc',
  'zw0GSbyZCPc',
  'Hdf_Hz1M6Mk',
  'b91l6G99gaA',
  'rFUW_dCI1P4',
  'kSg1TNcCUac',
  '4gsTjRPHIok',
  '0cR55tuobwQ',
  'dqpXZ5K3Iq0',
  'MC_RbRteCLA'
];
let mainPlayer;
let playerReady = false;
let playerInitializing = false;
let playerError = null;
let playlistScrollPositions = [];
let selectedVideoIndex = 0;
let hasSelectedOtherVideo = false;
let preservedAudioState = null;

const getVisiblePlaylistVideos = () => {
  const visiblePlaylist = hasSelectedOtherVideo
    ? [...playlistVideos.slice(1), playlistVideos[0]]
    : playlistVideos.slice(1);

  return visiblePlaylist.map((videoId) => ({
    videoId,
    videoIndex: playlistVideos.indexOf(videoId)
  }));
};

const getPlaylistScrollPositions = () => {
  if (!playlistThumbnailViewport || !playlistThumbnails) return [];
  const maxScroll = Math.max(0, playlistThumbnailViewport.scrollWidth - playlistThumbnailViewport.clientWidth);
  playlistStrip?.classList.toggle('has-overflow', maxScroll > 1);
  if (!maxScroll) return [0];

  const positions = [0];
  const pageStep = playlistThumbnailViewport.clientWidth * .75;
  [...playlistThumbnails.children].forEach((thumbnail) => {
    const position = Math.min(thumbnail.offsetLeft, maxScroll);
    if (position > positions.at(-1) + pageStep) positions.push(position);
  });
  if (positions.at(-1) !== maxScroll) positions.push(maxScroll);
  return positions;
};

const updatePlaylistScrollControls = () => {
  if (!playlistThumbnailViewport) return;
  playlistScrollPositions = getPlaylistScrollPositions();
  const currentScroll = playlistThumbnailViewport.scrollLeft;
  const activePosition = playlistScrollPositions.reduce((closest, position, index) => (
    Math.abs(position - currentScroll) < Math.abs(playlistScrollPositions[closest] - currentScroll) ? index : closest
  ), 0);
  const maxScroll = Math.max(0, playlistThumbnailViewport.scrollWidth - playlistThumbnailViewport.clientWidth);

  playlistArrows.forEach((arrow) => {
    const direction = Number(arrow.dataset.scrollDirection);
    arrow.hidden = maxScroll <= 1 || (direction < 0 ? currentScroll <= 1 : currentScroll >= maxScroll - 1);
  });

  if (!playlistPagination) return;
  playlistPagination.hidden = playlistScrollPositions.length <= 1;
  playlistPagination.replaceChildren(...playlistScrollPositions.map((position, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Show thumbnail group ${index + 1}`);
    dot.setAttribute('aria-selected', index === activePosition ? 'true' : 'false');
    dot.className = index === activePosition ? 'is-active' : '';
    dot.addEventListener('click', () => playlistThumbnailViewport.scrollTo({ left: position, behavior: 'smooth' }));
    return dot;
  }));
};

const schedulePlaylistScrollUpdate = () => window.requestAnimationFrame(updatePlaylistScrollControls);

if (playlistThumbnailViewport) {
  playlistThumbnailViewport.addEventListener('scroll', schedulePlaylistScrollUpdate, { passive: true });
  window.addEventListener('resize', schedulePlaylistScrollUpdate);
  playlistArrows.forEach((arrow) => {
    arrow.addEventListener('click', () => {
      const direction = Number(arrow.dataset.scrollDirection);
      playlistThumbnailViewport.scrollBy({ left: direction * playlistThumbnailViewport.clientWidth * .8, behavior: 'smooth' });
    });
  });
}

const updateSelectedThumbnail = () => {
  if (!playlistThumbnails) return;
  playlistThumbnails.querySelectorAll('.playlist-thumbnail').forEach((thumbnail) => {
    const selected = Number(thumbnail.dataset.videoIndex) === selectedVideoIndex;
    thumbnail.classList.toggle('is-selected', selected);
    thumbnail.setAttribute('aria-current', selected ? 'true' : 'false');
  });
};

const renderPlaylistThumbnails = () => {
  if (!playlistThumbnails) return;
  const visibleVideos = getVisiblePlaylistVideos();

  playlistThumbnails.replaceChildren(...visibleVideos.map(({ videoId, videoIndex }, index) => {
    const thumbnail = document.createElement('button');
    thumbnail.type = 'button';
    thumbnail.className = 'playlist-thumbnail';
    thumbnail.dataset.videoIndex = String(videoIndex);
    thumbnail.setAttribute('role', 'listitem');
    thumbnail.setAttribute('aria-label', 'Play playlist video');
    thumbnail.addEventListener('click', () => {
      selectVideo(videoIndex);
    });

    const image = document.createElement('img');
    image.src = `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
    image.alt = '';
    image.loading = index === 0 ? 'eager' : 'lazy';
    thumbnail.append(image);

    return thumbnail;
  }));
  updateSelectedThumbnail();
  updatePlaylistScrollControls();
};

const rememberAudioState = () => {
  if (!mainPlayer || typeof mainPlayer.getVolume !== 'function') return null;
  return {
    volume: mainPlayer.getVolume(),
    muted: typeof mainPlayer.isMuted === 'function' && mainPlayer.isMuted()
  };
};

const restoreAudioState = () => {
  if (!mainPlayer || !preservedAudioState) return;
  mainPlayer.setVolume(preservedAudioState.volume);
  if (preservedAudioState.muted) {
    mainPlayer.mute();
  } else {
    mainPlayer.unMute();
  }
};

const selectVideo = (videoIndex) => {
  if (!playerReady || !mainPlayer || !playlistVideos[videoIndex]) return false;

  const orderChanges = videoIndex !== 0 && !hasSelectedOtherVideo;
  if (videoIndex !== 0) hasSelectedOtherVideo = true;
  selectedVideoIndex = videoIndex;
  preservedAudioState = rememberAudioState();
  playerError = null;
  mainVideoElement?.removeAttribute('data-player-error');

  mainPlayer.loadVideoById(playlistVideos[videoIndex]);
  if (orderChanges) {
    renderPlaylistThumbnails();
  } else {
    updateSelectedThumbnail();
  }
  restoreAudioState();
  return true;
};

const onYouTubeIframeAPIReady = () => {
  if (mainPlayer || playerInitializing || !mainVideoElement) return;
  playerInitializing = true;
  mainPlayer = new YT.Player(mainVideoElement, {
    host: 'https://www.youtube-nocookie.com',
    videoId: initialVideoId,
    playerVars: {
      autoplay: 0,
      cc_load_policy: 0,
      controls: 1,
      playsinline: 1,
      rel: 0
    },
    events: {
      onReady: (event) => {
        playerReady = true;
        playerInitializing = false;
        playerError = null;
        preservedAudioState = rememberAudioState();
        renderPlaylistThumbnails();
      },
      onStateChange: (event) => {
        if (event.data === YT.PlayerState.PLAYING) restoreAudioState();
        updateSelectedThumbnail();
      },
      onError: (event) => {
        playerError = event.data;
        if (mainVideoElement) mainVideoElement.dataset.playerError = String(event.data);
      },
      onAutoplayBlocked: () => {
        playerError = 'autoplay-blocked';
        if (mainVideoElement) mainVideoElement.dataset.playerError = playerError;
      }
    }
  });

};

if (mainVideoElement) {
  window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
  if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
    const youtubeApi = document.createElement('script');
    youtubeApi.src = 'https://www.youtube.com/iframe_api';
    document.head.append(youtubeApi);
  }
}

document.querySelectorAll('.video-placeholder').forEach((button) => {
  button.addEventListener('click', () => {
    const frame = button.closest('[data-video-id]');
    const videoId = frame?.dataset.videoId;
    if (!frame || !videoId) return;

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&autoplay=0&playsinline=1&cc_load_policy=0`;
    iframe.title = 'Thomas Castañeda video';
    iframe.loading = 'eager';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    frame.replaceChildren(iframe);
  });
});

document.querySelectorAll('.streaming-link').forEach((platform) => {
  const url = platform.dataset.url?.trim();
  if (!url || url.startsWith('PASTE_')) return;

  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = platform.textContent;
  platform.replaceWith(link);
});
