const imageCache = new Map<string, HTMLImageElement>();

/**
 * Returns a shared, cached HTMLImageElement so switching games, restarting,
 * or changing arenas never re-fetches or re-decodes an already loaded image.
 */
export function loadCachedImage(src: string): HTMLImageElement {
  const existing = imageCache.get(src);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  imageCache.set(src, img);
  return img;
}

export function isImageReady(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0;
}

/**
 * Registers the Cache-First Service Worker for /assets/ images & audio
 * so repeat visits and gameplay sessions serve assets straight from CacheStorage.
 */
export function registerAssetCacheWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

