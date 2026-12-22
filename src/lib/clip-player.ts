import { allowPlayback, canStreamClip, downloadClip } from './clip-buffer';
import { takeTurn } from './one-player';

export type Clip = { clipUrl: string; posterUrl: string };
export type Status = 'idle' | 'loading' | 'playing' | 'paused';

export const CLIP_SECONDS = 15;

export function createClipPlayer<T extends Clip>(change: () => void, buffer: boolean) {
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'none';
  video.setAttribute('aria-hidden', 'true');
  let piece: T | null = null;
  let status: Status = 'idle';
  let load: AbortController | undefined;
  let objectUrl: string | undefined;
  let startAt = 0;

  function set(next: Status) {
    status = next;
    change();
  }
  function release() {
    load?.abort();
    load = undefined;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
  }
  function stop() {
    if (!piece) return;
    release();
    piece = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    set('idle');
  }
  function start() {
    video.play().catch((error: DOMException) => {
      if (error.name !== 'AbortError') stop();
    });
  }
  function play(next: T, from?: number) {
    takeTurn(stop);
    if (piece === next && video.hasAttribute('src')) {
      if (from !== undefined) video.currentTime = from;
      start();
      return;
    }
    release();
    piece = next;
    startAt = from ?? 0;
    video.poster = next.posterUrl;
    set('loading');
    if (canStreamClip() || !buffer) {
      video.src = next.clipUrl;
      start();
      return;
    }
    video.removeAttribute('src');
    allowPlayback(video);
    const request = new AbortController();
    load = request;
    downloadClip(next.clipUrl, request.signal).then((blob) => {
      if (load !== request) return;
      load = undefined;
      objectUrl = URL.createObjectURL(blob);
      video.src = objectUrl;
      start();
    }).catch(() => {
      if (load === request) stop();
    });
  }
  function toggle(next: T) {
    if (piece !== next) play(next);
    else if (load) stop();
    else if (video.paused) play(next);
    else video.pause();
  }

  video.addEventListener('loadedmetadata', () => {
    if (startAt) video.currentTime = startAt;
    startAt = 0;
  });
  video.addEventListener('playing', () => set('playing'));
  video.addEventListener('waiting', () => {
    if (piece && !video.paused) set('loading');
  });
  video.addEventListener('pause', () => {
    if (piece && !load && video.hasAttribute('src')) set('paused');
  });
  video.addEventListener('error', () => {
    if (piece && video.hasAttribute('src')) stop();
  });
  addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
  });

  return {
    video, play, toggle, stop,
    get piece() { return piece; },
    get status() { return status; },
  };
}
