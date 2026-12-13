export type ViewName = 'side' | 'front' | 'back';
export type SizeOption = 'S' | 'M' | 'L' | 'XL';

export interface GarmentViewSpec {
  /** Path under /public (e.g. '/garments/denim-jacket/front.png') or full 4K URL */
  src: string;
  /** Native pixel width of the image */
  naturalWidth: number;
  /** Native pixel height of the image */
  naturalHeight: number;
  /** Logical design height on the rail (blazers/jackets ~600, tees ~565, coats ~900) */
  displayHeight: number;
  /** Horizontal hook tip position as a fraction of image width (0..1, default 0.5) */
  hookXRatio: number;
}

export interface GarmentDef {
  k: number;
  name: string;
  price: number;
  views: {
    front: GarmentViewSpec;
    side?: GarmentViewSpec;
    back?: GarmentViewSpec;
  };
}

export const UNIT_PRICE = 690;

export const GARMENTS: GarmentDef[] = [
  {
    k: 0,
    name: 'Indigo Denim Jacket',
    price: UNIT_PRICE,
    views: {
      front: {
        src: '/garments/denim-jacket/front.png',
        naturalWidth: 747,
        naturalHeight: 898,
        displayHeight: 610,
        hookXRatio: 0.4914,
      },
      side: {
        src: '/garments/denim-jacket/side.png',
        naturalWidth: 285,
        naturalHeight: 914,
        displayHeight: 610,
        hookXRatio: 0.4925,
      },
    },
  },
  {
    k: 1,
    name: 'Obsidian Bomber Jacket',
    price: UNIT_PRICE,
    views: {
      front: {
        src: '/garments/bomber-jacket/front.png',
        naturalWidth: 738,
        naturalHeight: 966,
        displayHeight: 620,
        hookXRatio: 0.4932,
      },
    },
  },
  {
    k: 2,
    name: 'Olive Twill Overshirt',
    price: UNIT_PRICE,
    views: {
      front: {
        src: '/garments/olive-overshirt/front.png',
        naturalWidth: 754,
        naturalHeight: 915,
        displayHeight: 600,
        hookXRatio: 0.4936,
      },
    },
  },
  {
    k: 3,
    name: 'Sky Oxford Shirt',
    price: UNIT_PRICE,
    views: {
      front: {
        src: '/garments/sky-oxford-shirt/front.png',
        naturalWidth: 701,
        naturalHeight: 964,
        displayHeight: 605,
        hookXRatio: 0.491,
      },
    },
  },
  {
    k: 4,
    name: 'Charcoal Crew T-Shirt',
    price: UNIT_PRICE,
    views: {
      front: {
        src: '/garments/charcoal-tee/front.png',
        naturalWidth: 699,
        naturalHeight: 893,
        displayHeight: 565,
        hookXRatio: 0.4915,
      },
    },
  },
  {
    k: 5,
    name: 'Burgundy Pique Polo',
    price: UNIT_PRICE,
    views: {
      front: {
        src: '/garments/burgundy-polo/front.png',
        naturalWidth: 726,
        naturalHeight: 955,
        displayHeight: 585,
        hookXRatio: 0.4913,
      },
      side: {
        src: '/garments/burgundy-polo/side.png',
        naturalWidth: 252,
        naturalHeight: 973,
        displayHeight: 585,
        hookXRatio: 0.4959,
      },
      back: {
        src: '/garments/burgundy-polo/back.png',
        naturalWidth: 726,
        naturalHeight: 956,
        displayHeight: 585,
        hookXRatio: 0.5069,
      },
    },
  },
];

export const RAIL_ORDER: number[] = [
  0, 3, 1, 5, 2, 4, 0, 2, 3, 5, 1, 4, 0, 3, 2, 5, 1, 4, 3, 2,
];

export const TAG_ROTATIONS: number[] = [-5, 4, -3, 6, -4, 3, -6, 4, -3, 5];

export const SIZES: SizeOption[] = ['S', 'M', 'L', 'XL'];

export function getViewSpec(k: number, view: ViewName): GarmentViewSpec {
  const g = GARMENTS[k];
  return g.views[view] ?? g.views.front;
}

export function getFaceDimensions(k: number, view: ViewName, scale: number) {
  const spec = getViewSpec(k, view);
  const aspect = spec.naturalWidth / spec.naturalHeight;
  const height = spec.displayHeight * scale;
  const width = height * aspect;
  const hookOffsetX = width * spec.hookXRatio;
  return { spec, width, height, hookOffsetX };
}

export function getFaceStyle(k: number, view: ViewName, scale: number) {
  const { spec, width, height, hookOffsetX } = getFaceDimensions(k, view, scale);
  return {
    width: `${width}px`,
    height: `${height}px`,
    left: `${-hookOffsetX}px`,
    top: '0px',
    backgroundImage: `url("${spec.src}")`,
    backgroundSize: '100% 100%',
    backgroundPosition: 'center top',
    backgroundRepeat: 'no-repeat' as const,
  };
}

export function formatMoney(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
