// src/scripts/prose-media.ts — themed controls for video/audio inside prose.
const ENHANCED = new WeakSet<HTMLMediaElement>();
interface UiLabels {
  play: string;
  pause: string;
  seek: string;
  volume: string;
  fullscreen: string;
  imagePreview: string;
  closePreview: string;
  imageZoom: boolean;
}

const FALLBACK_LABELS: UiLabels = {
  play: 'Play',
  pause: 'Pause',
  seek: 'Playback position',
  volume: 'Volume',
  fullscreen: 'Full screen',
  imagePreview: 'Image preview',
  closePreview: 'Close preview',
  imageZoom: false,
};

/** Labels rendered by BaseLayout as JSON, so the client bundle stays language-free. */
function readLabels(): UiLabels {
  const node = document.getElementById('yoru-ui-labels');
  if (!node?.textContent) {
    return FALLBACK_LABELS;
  }
  try {
    const parsed = JSON.parse(node.textContent) as Partial<UiLabels>;
    return { ...FALLBACK_LABELS, ...parsed };
  } catch {
    return FALLBACK_LABELS;
  }
}

const LABELS = readLabels();


const ICONS = {
  play: 'M8 5.5 15 10l-7 4.5Z',
  pause: 'M7 5h2.5v10H7zM12 5h2.5v10H12z',
  volume: 'M4 8h2.5L10 5v10L6.5 12H4z',
  mute: 'M4 8h2.5L10 5v10L6.5 12H4zM12 8l3 4M15 8l-3 4',
  fullscreen: 'M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4',
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function icon(path: string): string {
  return `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

function enhance(media: HTMLMediaElement): void {
  if (ENHANCED.has(media)) return;
  const container = media.closest('.prose');
  if (!container) return;
  ENHANCED.add(media);

  media.removeAttribute('controls');
  media.setAttribute('data-themed-media', '');

  const wrapper = document.createElement('div');
  wrapper.className = 'prose-media';
  wrapper.dataset.kind = media instanceof HTMLVideoElement ? 'video' : 'audio';
  media.replaceWith(wrapper);
  wrapper.append(media);

  const bar = document.createElement('div');
  bar.className = 'prose-media-bar';

  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'prose-media-button';
  play.setAttribute('aria-label', LABELS.play);
  play.innerHTML = icon(ICONS.play);

  const time = document.createElement('span');
  time.className = 'prose-media-time';
  time.textContent = '0:00 / 0:00';

  const seek = document.createElement('input');
  seek.type = 'range';
  seek.className = 'prose-media-range';
  seek.min = '0';
  seek.max = '1000';
  seek.value = '0';
  seek.setAttribute('aria-label', LABELS.seek);

  const volume = document.createElement('input');
  volume.type = 'range';
  volume.className = 'prose-media-range prose-media-volume';
  volume.min = '0';
  volume.max = '100';
  volume.value = '100';
  volume.setAttribute('aria-label', LABELS.volume);

  bar.append(play, time, seek, volume);

  if (media instanceof HTMLVideoElement) {
    const fullscreen = document.createElement('button');
    fullscreen.type = 'button';
    fullscreen.className = 'prose-media-button';
    fullscreen.setAttribute('aria-label', LABELS.fullscreen);
    fullscreen.innerHTML = icon(ICONS.fullscreen);
    fullscreen.addEventListener('click', () => {
      void (media.requestFullscreen?.() ?? Promise.resolve()).catch(() => undefined);
    });
    bar.append(fullscreen);
  }
  wrapper.append(bar);

  const syncPlay = (): void => {
    play.innerHTML = icon(media.paused ? ICONS.play : ICONS.pause);
    play.setAttribute('aria-label', media.paused ? LABELS.play : LABELS.pause);
  };
  const syncTime = (): void => {
    time.textContent = `${formatTime(media.currentTime)} / ${formatTime(media.duration)}`;
    if (Number.isFinite(media.duration) && media.duration > 0) {
      seek.value = String(Math.round((media.currentTime / media.duration) * 1000));
    }
  };

  play.addEventListener('click', () => {
    if (media.paused) {
      void media.play().catch(() => undefined);
    } else {
      media.pause();
    }
  });
  media.addEventListener('click', () => {
    if (media instanceof HTMLVideoElement) {
      if (media.paused) void media.play().catch(() => undefined);
      else media.pause();
    }
  });
  seek.addEventListener('input', () => {
    if (Number.isFinite(media.duration) && media.duration > 0) {
      media.currentTime = (Number(seek.value) / 1000) * media.duration;
    }
  });
  volume.addEventListener('input', () => {
    media.volume = Number(volume.value) / 100;
  });
  media.addEventListener('play', syncPlay);
  media.addEventListener('pause', syncPlay);
  media.addEventListener('timeupdate', syncTime);
  media.addEventListener('loadedmetadata', syncTime);
  media.addEventListener('volumechange', () => {
    volume.value = String(Math.round(media.volume * 100));
  });
  syncPlay();
  syncTime();
}

/** Click a prose image to open the full-size preview dialog. */
function initImagePreview(): void {
  const scope = document.querySelector<HTMLElement>('[data-image-zoom]');
  const scoped = scope?.getAttribute('data-image-zoom');
  const enabled = scoped === 'false' ? false : scoped === 'true' ? true : LABELS.imageZoom;
  if (!enabled) {
    return;
  }
  const images = document.querySelectorAll<HTMLImageElement>('.prose img');
  if (images.length === 0) {
    return;
  }

  const root = document.createElement('div');
  root.className = 'prose-lightbox';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', LABELS.imagePreview);

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'prose-lightbox-close';
  closeButton.setAttribute('aria-label', LABELS.closePreview);
  closeButton.textContent = '×';

  const preview = document.createElement('img');
  preview.className = 'prose-lightbox-image';
  preview.alt = '';
  root.append(closeButton, preview);
  document.body.append(root);

  let source: HTMLImageElement | null = null;
  let inertNodes: Element[] = [];

  const closePreview = (): void => {
    if (!root.hasAttribute('data-open')) {
      return;
    }
    root.removeAttribute('data-open');
    document.documentElement.classList.remove('lightbox-open');
    for (const node of inertNodes) {
      node.removeAttribute('inert');
    }
    inertNodes = [];
    source?.focus({ preventScroll: true });
    if (source) {
      source.removeAttribute('tabindex');
    }
    source = null;
  };

  const openPreview = (image: HTMLImageElement): void => {
    source = image;
    image.setAttribute('tabindex', '0');
    preview.src = image.currentSrc || image.src;
    preview.alt = image.alt;
    root.setAttribute('data-open', '');
    document.documentElement.classList.add('lightbox-open');
    inertNodes = [...document.querySelectorAll('main, header, footer, .skip-link')];
    for (const node of inertNodes) {
      node.setAttribute('inert', '');
    }
    closeButton.focus({ preventScroll: true });
  };

  closeButton.addEventListener('click', closePreview);
  root.addEventListener('click', (event) => {
    if (event.target === root) {
      closePreview();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (!root.hasAttribute('data-open')) {
      return;
    }
    if (event.key === 'Escape') {
      closePreview();
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      closeButton.focus({ preventScroll: true });
    }
  });

  for (const image of images) {
    // Decorative images (empty alt / aria-hidden) are not content to inspect.
    if (image.alt.trim().length === 0 || image.closest('[aria-hidden="true"]')) {
      continue;
    }
    image.setAttribute('data-zoomable', '');
    image.addEventListener('click', () => {
      if (!image.closest('a')) {
        openPreview(image);
      }
    });
  }
}

function init(): void {
  document.querySelectorAll<HTMLMediaElement>('.prose video, .prose audio').forEach(enhance);
  initImagePreview();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
