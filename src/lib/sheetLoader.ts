import { GARMENTS, ViewName } from './garments';

const urlPromises = new Map<string, Promise<void>>();
const loadedUrls = new Set<string>();

function loadOneUrl(src: string): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const existing = urlPromises.get(src);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const done = () => {
      loadedUrls.add(src);
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(done, done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = src;
  });

  urlPromises.set(src, promise);
  return promise;
}

export function preloadAllSheets(): {
  side: Promise<void>;
  front: Promise<void>;
  back: Promise<void>;
} {
  const frontPromises = GARMENTS.map((g) => loadOneUrl(g.views.front.src));
  const sidePromises = GARMENTS.map((g) =>
    g.views.side ? loadOneUrl(g.views.side.src) : Promise.resolve()
  );
  const backPromises = GARMENTS.map((g) =>
    g.views.back ? loadOneUrl(g.views.back.src) : Promise.resolve()
  );

  return {
    front: Promise.all(frontPromises).then(() => undefined),
    side: Promise.all(sidePromises).then(() => undefined),
    back: Promise.all(backPromises).then(() => undefined),
  };
}

export function isViewReady(k: number, view: ViewName): boolean {
  const src = GARMENTS[k].views[view]?.src ?? GARMENTS[k].views.front.src;
  return loadedUrls.has(src);
}

export function getViewPromise(k: number, view: ViewName): Promise<void> {
  const src = GARMENTS[k].views[view]?.src ?? GARMENTS[k].views.front.src;
  return loadOneUrl(src);
}
