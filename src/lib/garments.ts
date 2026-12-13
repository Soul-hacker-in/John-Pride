export type ViewName = 'side' | 'front' | 'back';
export type SizeOption = 'S' | 'M' | 'L' | 'XL';

export interface CropSpec {
  y: number;
  h: number;
  hookX: number;
}

export interface GarmentDef {
  k: number;
  name: string;
  price: number;
  crops: Record<ViewName, CropSpec>;
}

const RAW_SHEETS: Record<ViewName, string> = {
  side: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261113_115504_3ab92758-5854-4a1c-85db-ff8efd929e86.png',
  front:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261113_115743_54dc8c72-0be0-4858-bd0c-10ecb399c16c.png',
  back: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261113_115613_7d45aea6-1bea-41ff-b878-72d7c8bcb9da.png',
};

export const SHEET_URLS: Record<ViewName, string> = {
  side: `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(RAW_SHEETS.side)}&w=1360&q=85`,
  front: `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(RAW_SHEETS.front)}&w=1360&q=85`,
  back: `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(RAW_SHEETS.back)}&w=1360&q=85`,
};

export const UNIT_PRICE = 690;

export const GARMENTS: GarmentDef[] = [
  {
    k: 0,
    name: 'Noir Tailored Blazer',
    price: UNIT_PRICE,
    crops: {
      side: { y: 44, h: 619, hookX: 185 },
      front: { y: 79, h: 552, hookX: 175 },
      back: { y: 76, h: 515, hookX: 176 },
    },
  },
  {
    k: 1,
    name: 'Ivory Belted Trench',
    price: UNIT_PRICE,
    crops: {
      side: { y: 45, h: 860, hookX: 514 },
      front: { y: 76, h: 900, hookX: 511 },
      back: { y: 60, h: 890, hookX: 508 },
    },
  },
  {
    k: 2,
    name: 'Oxblood Silk Slip',
    price: UNIT_PRICE,
    crops: {
      side: { y: 45, h: 876, hookX: 834 },
      front: { y: 76, h: 913, hookX: 848 },
      back: { y: 60, h: 901, hookX: 845 },
    },
  },
  {
    k: 3,
    name: 'Taupe Wool Blazer',
    price: UNIT_PRICE,
    crops: {
      side: { y: 45, h: 606, hookX: 1169 },
      front: { y: 80, h: 550, hookX: 1179 },
      back: { y: 76, h: 520, hookX: 1180 },
    },
  },
  {
    k: 4,
    name: 'Champagne Bias Slip',
    price: UNIT_PRICE,
    crops: {
      side: { y: 1024, h: 937, hookX: 177 },
      front: { y: 1024, h: 936, hookX: 177 },
      back: { y: 1026, h: 931, hookX: 175 },
    },
  },
  {
    k: 5,
    name: 'Pearl Silk Slip',
    price: UNIT_PRICE,
    crops: {
      side: { y: 1024, h: 936, hookX: 511 },
      front: { y: 1024, h: 940, hookX: 513 },
      back: { y: 1026, h: 929, hookX: 508 },
    },
  },
  {
    k: 6,
    name: 'Taupe Belted Trench',
    price: UNIT_PRICE,
    crops: {
      side: { y: 1024, h: 907, hookX: 825 },
      front: { y: 1024, h: 894, hookX: 851 },
      back: { y: 1024, h: 901, hookX: 845 },
    },
  },
  {
    k: 7,
    name: 'Oxblood Satin Gown',
    price: UNIT_PRICE,
    crops: {
      side: { y: 1024, h: 962, hookX: 1166 },
      front: { y: 1024, h: 938, hookX: 1185 },
      back: { y: 1024, h: 934, hookX: 1184 },
    },
  },
];

export const RAIL_ORDER: number[] = [
  0, 1, 3, 6, 0, 3, 1, 6, 0, 1, 3, 6, 0, 3, 1, 6, 0, 1, 3, 6,
];

export const TAG_ROTATIONS: number[] = [-5, 4, -3, 6, -4, 3, -6, 4, -3, 5];

export const SIZES: SizeOption[] = ['S', 'M', 'L', 'XL'];

export function getFaceStyle(k: number, view: ViewName, scale: number) {
  const { y, h, hookX } = GARMENTS[k].crops[view];
  return {
    width: `${340 * scale}px`,
    height: `${(h + 6) * scale}px`,
    left: `${-170 * scale}px`,
    top: '0px',
    backgroundImage: `url("${SHEET_URLS[view]}")`,
    backgroundSize: `${1360 * scale}px auto`,
    backgroundPosition: `${-(hookX - 170) * scale}px ${-y * scale}px`,
    backgroundRepeat: 'no-repeat' as const,
  };
}

export function formatMoney(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

