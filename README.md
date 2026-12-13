# Maison Verrel — The Rail

Interactive single-screen luxury fashion storefront hero built with **Next.js (App Router)**, **TypeScript**, and **Redux Toolkit**.

## Features

- **Curved Gold Rail & 20 Garments:** Full-width SVG quadratic rail with 20 hanging pieces rendered via CSS crops from transparent WebP product sheets (`side`, `front`, and `back` views).
- **Inertia Scroll & Spring Physics:** Wheel, pointer drag, and arrow-key horizontal rail navigation driven by a `requestAnimationFrame` loop with momentum, progress indicator tracking, and damped-spring hook sway.
- **Hover Turn & Neighbour Spacing:** Hovering a garment lifts it `1.2×`, rotates it from side profile to front view, nudges adjacent pieces aside, and displays the garment name and price in the footer. Touch devices support tap-to-turn and tap-again-to-open.
- **Quick-View & Fly-to-Bag:** Clicking a piece flies it into a full-screen quick-view with Front/Back view tabs, `S` / `M` / `L` / `XL` size selection, and an animated fly-to-bag addition that increments the bag badge without auto-opening the drawer.
- **Slide-In Cart Drawer:** Managed with Redux Toolkit (`cartSlice` and `uiSlice`), featuring live quantity steppers, item removal, fitted garment thumbnails, and real-time estimated total calculation.
- **Responsive & Reduced Motion:** Viewport-scaled design unit (`--u`) across desktop (`1440×900`) and mobile/tablet (`≤ 820px`), plus `prefers-reduced-motion: reduce` support.

## Tech Stack

- [Next.js 15](https://nextjs.org/) (App Router)
- [React 19](https://react.dev/) & TypeScript
- [Redux Toolkit](https://redux-toolkit.js.org/) & React Redux

## Project Structure

```text
src/
├── app/
│   ├── globals.css          # Design tokens, --u scaling, animations, responsive rules
│   ├── layout.tsx           # Root layout, image preconnect, StoreProvider
│   └── page.tsx             # Storefront entry page
├── components/
│   ├── BoutiqueHero.tsx     # Rail SVG, 20 garments, physics loop, header & footer
│   ├── QuickView.tsx        # Quick-view modal, Front/Back tabs, fly-to-bag animation
│   ├── CartDrawer.tsx       # Slide-in cart drawer & quantity controls
│   └── StoreProvider.tsx    # Redux store provider
├── lib/
│   ├── garments.ts          # Garment catalog, rail order, crop specs & style helpers
│   └── sheetLoader.ts       # Product sheet preloading & decode promises
└── store/
    ├── cartSlice.ts         # Cart items, drawer open state & badge updates
    ├── uiSlice.ts           # Loading, hover/touch, quick-view & size state
    ├── hooks.ts             # Typed Redux hooks
    └── store.ts             # Redux store configuration
```

## Getting Started

Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Create an optimized production build
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint checks
