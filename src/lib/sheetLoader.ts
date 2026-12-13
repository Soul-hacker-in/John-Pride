import { SHEET_URLS, ViewName } from './garments';

const sheetPromises: Partial<Record<ViewName, Promise<void>>> = {};
const sheetLoaded: Record<ViewName, boolean> = {
  side: false,
  front: false,
  back: false,
};

function loadOneSheet(view: ViewName): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (sheetPromises[view]) return sheetPromises[view]!;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const done = () => {
      sheetLoaded[view] = true;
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
    img.src = SHEET_URLS[view];
  });

  sheetPromises[view] = promise;
  return promise;
}

export function preloadAllSheets(): Record<ViewName, Promise<void>> {
  return {
    side: loadOneSheet('side'),
    front: loadOneSheet('front'),
    back: loadOneSheet('back'),
  };
}

export function isSheetReady(view: ViewName): boolean {
  return sheetLoaded[view];
}

export function getSheetPromise(view: ViewName): Promise<void> {
  return loadOneSheet(view);
}

