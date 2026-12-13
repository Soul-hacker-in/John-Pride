'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GARMENTS,
  RAIL_ORDER,
  TAG_ROTATIONS,
  formatMoney,
  getFaceDimensions,
  getFaceStyle,
} from '@/lib/garments';
import { preloadAllSheets } from '@/lib/sheetLoader';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { closeDrawer, toggleDrawer } from '@/store/cartSlice';
import {
  finishLoading,
  openQuickView,
  setHoveredIndex,
  setTouchActiveIndex,
} from '@/store/uiSlice';
import QuickView from './QuickView';
import CartDrawer from './CartDrawer';

interface RailMetrics {
  u: number;
  isMobile: boolean;
  pageWidth: number;
  railTop: number;
  sag: number;
  gap: number;
  gs: number;
  start: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export default function BoutiqueHero() {
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector((state) => state.cart.items);
  const drawerOpen = useAppSelector((state) => state.cart.drawerOpen);
  const hoveredIndex = useAppSelector((state) => state.ui.hoveredIndex);
  const touchActiveIndex = useAppSelector((state) => state.ui.touchActiveIndex);
  const quickViewIndex = useAppSelector((state) => state.ui.quickViewIndex);
  const hiddenRailIndex = useAppSelector((state) => state.ui.hiddenRailIndex);

  const totalCartQty = cartItems.reduce((sum, item) => sum + item.qty, 0);

  const [metrics, setMetrics] = useState<RailMetrics>({
    u: 1,
    isMobile: false,
    pageWidth: 1440,
    railTop: 270,
    sag: 74,
    gap: 121,
    gs: 0.455,
    start: 113,
  });
  const [reducedMotion, setReducedMotion] = useState(false);

  const pageRef = useRef<HTMLDivElement | null>(null);
  const railZoneRef = useRef<HTMLDivElement | null>(null);
  const shadowPathRef = useRef<SVGPathElement | null>(null);
  const mainPathRef = useRef<SVGPathElement | null>(null);
  const highlightPathRef = useRef<SVGPathElement | null>(null);
  const progressThumbRef = useRef<HTMLDivElement | null>(null);
  const bagBtnRef = useRef<HTMLButtonElement | null>(null);
  const bagBadgeRef = useRef<HTMLSpanElement | null>(null);

  const garmentElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const dropElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const swayElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const sideFaceElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const frontFaceElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const headlineWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const footLeftRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const footRightRef = useRef<HTMLDivElement | null>(null);

  const metricsRef = useRef<RailMetrics>(metrics);
  const reducedMotionRef = useRef(false);
  const activePieceRef = useRef<number | null>(null);
  const quickViewOpenRef = useRef(false);
  const drawerOpenRef = useRef(false);

  // Physics state kept outside React renders for 60/120fps rAF smoothness
  const physicsRef = useRef({
    target: 0,
    cur: 0,
    vel: 0,
    swayAngle: new Array<number>(RAIL_ORDER.length).fill(0),
    swayVel: new Array<number>(RAIL_ORDER.length).fill(0),
    offsetX: new Array<number>(RAIL_ORDER.length).fill(0),
  });

  const dragRef = useRef({
    active: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startTarget: 0,
    lastX: 0,
    lastTime: 0,
    releaseVel: 0,
    suppressClick: false,
  });

  const activeIndex = hoveredIndex ?? touchActiveIndex;
  activePieceRef.current = activeIndex;
  quickViewOpenRef.current = quickViewIndex !== null;
  drawerOpenRef.current = drawerOpen;

  // Track prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Compute --u and CSS rail parameters on resize
  const readMetrics = useCallback(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w === 0 || h === 0) return;

    const isMobile = w <= 820;
    const u = isMobile ? Math.min(w / 390, h / 780) : Math.min(w / 1440, h / 900);
    document.documentElement.style.setProperty('--u', `${u}px`);

    const rootStyle = getComputedStyle(document.documentElement);
    const railTop = parseFloat(rootStyle.getPropertyValue('--rail-top')) || (isMobile ? 292 : 270);
    const sag = parseFloat(rootStyle.getPropertyValue('--rail-sag')) || (isMobile ? 30 : 74);
    const gap = parseFloat(rootStyle.getPropertyValue('--gap')) || (isMobile ? 80 : 121);
    const gs = parseFloat(rootStyle.getPropertyValue('--gs')) || (isMobile ? 0.3 : 0.455);
    const start = parseFloat(rootStyle.getPropertyValue('--start')) || (isMobile ? 46 : 113);

    const pageWidth = pageRef.current?.getBoundingClientRect().width || w;
    const next: RailMetrics = {
      u,
      isMobile,
      pageWidth,
      railTop,
      sag,
      gap,
      gs,
      start,
    };
    metricsRef.current = next;
    setMetrics(next);
  }, []);

  useEffect(() => {
    readMetrics();
    window.addEventListener('resize', readMetrics);
    return () => window.removeEventListener('resize', readMetrics);
  }, [readMetrics]);

  // Intro load sequence (runs once)
  const introPlayedRef = useRef(false);
  useEffect(() => {
    if (introPlayedRef.current) return;
    const sheets = preloadAllSheets();
    let cancelled = false;

    const runIntro = () => {
      if (cancelled || introPlayedRef.current) return;
      introPlayedRef.current = true;
      document.documentElement.classList.remove('is-loading');
      dispatch(finishLoading());

      if (reducedMotionRef.current) return;

      const { u } = metricsRef.current;

      dropElsRef.current.forEach((el, i) => {
        if (!el) return;
        el.animate(
          [
            {
              transform: `translateY(${-42 * u}px)`,
              opacity: 0,
              filter: 'blur(6px)',
            },
            {
              transform: 'translateY(0px)',
              opacity: 1,
              filter: 'blur(0px)',
            },
          ],
          {
            duration: 620,
            delay: i * 70,
            easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
            fill: 'backwards',
          }
        );

        window.setTimeout(() => {
          if (!reducedMotionRef.current) {
            physicsRef.current.swayVel[i] += i % 2 === 0 ? 1.6 : -1.6;
          }
        }, i * 70 + 420);
      });

      headlineWordRefs.current.forEach((el, j) => {
        if (!el) return;
        el.animate(
          [
            {
              filter: 'blur(12px)',
              opacity: 0,
              transform: `translateY(${6 * u}px)`,
            },
            {
              filter: 'blur(0px)',
              opacity: 1,
              transform: 'translateY(0px)',
            },
          ],
          {
            duration: 820,
            delay: 60 + j * 110,
            easing: 'cubic-bezier(0.25, 0.8, 0.3, 1)',
            fill: 'backwards',
          }
        );
      });

      const footTargets: Array<[HTMLElement | null, number]> = [
        [footLeftRef.current, 600],
        [progressRef.current, 680],
        [footRightRef.current, 760],
      ];
      footTargets.forEach(([el, delay]) => {
        if (!el) return;
        el.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 420,
          delay,
          easing: 'ease-out',
          fill: 'backwards',
        });
      });
    };

    const fontsReady =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(() => undefined)
        : Promise.resolve();

    const failsafe = window.setTimeout(runIntro, 2500);
    Promise.all([fontsReady, sheets.side, sheets.front]).then(() => {
      window.clearTimeout(failsafe);
      runIntro();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
    };
  }, [dispatch]);

  // Main requestAnimationFrame loop: rail curve, scroll inertia, neighbour shift, sway
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - lastTs;
      lastTs = now;
      const dt = Math.min(3, Math.max(0.01, elapsed / 16.667));

      const m = metricsRef.current;
      const pageEl = pageRef.current;
      const pw = pageEl ? pageEl.getBoundingClientRect().width : m.pageWidth;
      if (pw > 0 && Math.abs(pw - m.pageWidth) > 0.25) {
        m.pageWidth = pw;
      }

      const { u, railTop, sag, gap, gs, start } = m;
      const maxScroll = Math.max(0, (2 * start + 19 * gap) * u - pw);
      const phys = physicsRef.current;

      phys.target = clamp(phys.target, 0, maxScroll);
      const prevCur = phys.cur;
      if (reducedMotionRef.current) {
        phys.cur = phys.target;
        phys.vel = 0;
      } else {
        const lerp = 1 - Math.pow(1 - 0.085, dt);
        phys.cur += (phys.target - phys.cur) * lerp;
        if (Math.abs(phys.target - phys.cur) < 0.01) {
          phys.cur = phys.target;
        }
        phys.vel = (phys.cur - prevCur) / dt;
      }

      const railY = (x: number) => {
        if (pw <= 0) return railTop * u;
        const t = (x - pw / 2) / (pw / 2);
        return (railTop + sag * (1 - t * t)) * u;
      };

      // Update SVG paths
      const y0 = railY(0);
      const yc = 2 * railY(pw / 2) - y0;
      const pathD = `M0 ${y0.toFixed(2)} Q ${(pw / 2).toFixed(2)} ${yc.toFixed(2)} ${pw.toFixed(2)} ${y0.toFixed(2)}`;

      if (shadowPathRef.current) {
        shadowPathRef.current.setAttribute('d', pathD);
        shadowPathRef.current.setAttribute(
          'transform',
          `translate(0, ${(4 * u).toFixed(2)})`
        );
        shadowPathRef.current.setAttribute('stroke-width', `${3 * u}`);
      }
      if (mainPathRef.current) {
        mainPathRef.current.setAttribute('d', pathD);
        mainPathRef.current.setAttribute('stroke-width', `${5.2 * u}`);
      }
      if (highlightPathRef.current) {
        highlightPathRef.current.setAttribute('d', pathD);
        highlightPathRef.current.setAttribute(
          'transform',
          `translate(0, ${(-1.3 * u).toFixed(2)})`
        );
        highlightPathRef.current.setAttribute('stroke-width', `${1.1 * u}`);
      }

      // Update each garment's position, neighbour spacing and sway
      const hovIdx = activePieceRef.current;
      const neighbourTable = [0, 50, 24, 9, 0];
      const offsetEase = reducedMotionRef.current
        ? 1
        : Math.min(1, 1 - Math.pow(1 - 0.16, dt));
      const swayTargetAngle = clamp(-phys.vel * 0.22, -7, 7);

      for (let i = 0; i < RAIL_ORDER.length; i++) {
        let targetOff = 0;
        if (hovIdx !== null) {
          const d = i - hovIdx;
          if (d !== 0) {
            const mag = neighbourTable[Math.min(Math.abs(d), 4)];
            targetOff = Math.sign(d) * mag * (gs / 0.48) * u;
          }
        }
        phys.offsetX[i] += (targetOff - phys.offsetX[i]) * offsetEase;

        const x = (start + i * gap) * u - phys.cur + phys.offsetX[i];
        const y = railY(x) - 3 * u;

        const gEl = garmentElsRef.current[i];
        if (gEl) {
          gEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        }

        const swayEl = swayElsRef.current[i];
        if (swayEl) {
          if (reducedMotionRef.current) {
            phys.swayAngle[i] = 0;
            phys.swayVel[i] = 0;
            swayEl.style.transform = 'rotate(0deg)';
          } else {
            phys.swayVel[i] += (swayTargetAngle - phys.swayAngle[i]) * 0.05 * dt;
            phys.swayVel[i] *= Math.pow(0.88, dt);
            phys.swayAngle[i] += phys.swayVel[i] * dt;
            swayEl.style.transform = `rotate(${phys.swayAngle[i].toFixed(3)}deg)`;
          }
        }
      }

      // Progress thumb
      if (progressThumbRef.current) {
        const progress = maxScroll > 0 ? phys.cur / maxScroll : 0;
        progressThumbRef.current.style.left = `${(progress * 42).toFixed(3)}%`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Wheel & Keyboard controls
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (quickViewOpenRef.current) return;
      e.preventDefault();
      const { u, gap, start, pageWidth } = metricsRef.current;
      const maxScroll = Math.max(0, (2 * start + 19 * gap) * u - pageWidth);
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      physicsRef.current.target = clamp(
        physicsRef.current.target + delta * 0.9,
        0,
        maxScroll
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (quickViewOpenRef.current) return;
      const { u, gap, start, pageWidth } = metricsRef.current;
      const maxScroll = Math.max(0, (2 * start + 19 * gap) * u - pageWidth);

      if (e.key === 'ArrowRight') {
        physicsRef.current.target = clamp(
          physicsRef.current.target + gap * u,
          0,
          maxScroll
        );
      } else if (e.key === 'ArrowLeft') {
        physicsRef.current.target = clamp(
          physicsRef.current.target - gap * u,
          0,
          maxScroll
        );
      } else if (e.key === 'Escape' && drawerOpenRef.current) {
        dispatch(closeDrawer());
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dispatch]);

  // Pointer drag on rail-zone
  const handleRailPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const d = dragRef.current;
      d.active = true;
      d.dragging = false;
      d.pointerId = e.pointerId;
      d.startX = e.clientX;
      d.startTarget = physicsRef.current.target;
      d.lastX = e.clientX;
      d.lastTime = performance.now();
      d.releaseVel = 0;
    },
    []
  );

  const handleRailPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;

      const dx = e.clientX - d.startX;
      if (!d.dragging && Math.abs(dx) > 6) {
        d.dragging = true;
        railZoneRef.current?.classList.add('is-dragging');
        railZoneRef.current?.setPointerCapture(e.pointerId);
        dispatch(setHoveredIndex(null));
        dispatch(setTouchActiveIndex(null));
      }

      if (d.dragging) {
        const { u, gap, start, pageWidth } = metricsRef.current;
        const maxScroll = Math.max(0, (2 * start + 19 * gap) * u - pageWidth);
        physicsRef.current.target = clamp(
          d.startTarget - dx * 1.15,
          0,
          maxScroll
        );

        const now = performance.now();
        const dtMs = now - d.lastTime;
        if (dtMs > 4) {
          d.releaseVel = (e.clientX - d.lastX) / dtMs;
          d.lastX = e.clientX;
          d.lastTime = now;
        }
      }
    },
    [dispatch]
  );

  const finishDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    if (d.dragging) {
      const { u, gap, start, pageWidth } = metricsRef.current;
      const maxScroll = Math.max(0, (2 * start + 19 * gap) * u - pageWidth);
      physicsRef.current.target = clamp(
        physicsRef.current.target - d.releaseVel * 260,
        0,
        maxScroll
      );
      d.suppressClick = true;
      window.setTimeout(() => {
        d.suppressClick = false;
      }, 60);
      railZoneRef.current?.classList.remove('is-dragging');
      try {
        railZoneRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    d.active = false;
    d.dragging = false;
    d.pointerId = -1;
  }, []);

  const handlePieceEnter = useCallback(
    (index: number) => {
      if (dragRef.current.dragging || quickViewOpenRef.current) return;
      if (window.matchMedia('(hover: none)').matches) return;
      dispatch(setHoveredIndex(index));
    },
    [dispatch]
  );

  const handlePieceLeave = useCallback(
    (index: number) => {
      if (hoveredIndex === index) {
        dispatch(setHoveredIndex(null));
      }
    },
    [hoveredIndex, dispatch]
  );

  const handlePieceClick = useCallback(
    (index: number) => {
      if (dragRef.current.suppressClick || dragRef.current.dragging) return;
      const isTouch = window.matchMedia('(hover: none)').matches;
      if (isTouch && touchActiveIndex !== index) {
        dispatch(setTouchActiveIndex(index));
        return;
      }
      dispatch(setTouchActiveIndex(null));
      dispatch(openQuickView(index));
    },
    [touchActiveIndex, dispatch]
  );

  const getRailFaceRect = useCallback((index: number): DOMRect | null => {
    const k = RAIL_ORDER[index];
    const hasSide = Boolean(GARMENTS[k].views.side);
    const isHov = activePieceRef.current === index;
    const faceEl =
      !hasSide || isHov
        ? frontFaceElsRef.current[index]
        : sideFaceElsRef.current[index];
    return faceEl ? faceEl.getBoundingClientRect() : null;
  }, []);

  const getBagElement = useCallback(() => bagBtnRef.current, []);

  const handleReturnToRail = useCallback((index: number) => {
    if (reducedMotionRef.current) return;
    const { u } = metricsRef.current;
    const dropEl = dropElsRef.current[index];
    if (dropEl) {
      dropEl.animate(
        [
          { transform: `translateY(${-24 * u}px)`, opacity: 0 },
          { transform: 'translateY(0px)', opacity: 1 },
        ],
        {
          duration: 520,
          delay: 260,
          easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
          fill: 'backwards',
        }
      );
    }
    window.setTimeout(() => {
      physicsRef.current.swayVel[index] += 1.4;
    }, 260);
  }, []);

  const handleBadgePop = useCallback(() => {
    if (reducedMotionRef.current) return;
    bagBadgeRef.current?.animate(
      [
        { transform: 'scale(1)' },
        { offset: 0.45, transform: 'scale(1.45)' },
        { transform: 'scale(1)' },
      ],
      {
        duration: 500,
        easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)',
      }
    );
    bagBtnRef.current?.animate(
      [
        { transform: 'scale(1) rotate(0deg)' },
        { offset: 0.35, transform: 'scale(1.22) rotate(-6deg)' },
        { offset: 0.7, transform: 'scale(0.94) rotate(0deg)' },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      {
        duration: 520,
        easing: 'ease-out',
      }
    );
  }, []);

  const activeGarment =
    activeIndex !== null ? GARMENTS[RAIL_ORDER[activeIndex]] : null;
  const faceScale = metrics.gs * metrics.u;

  return (
    <>
      <div ref={pageRef} className="page">
        <div className="stage">
          {/* Utility bar */}
          <div className="util">
            <a href="#ateliers" onClick={(e) => e.preventDefault()}>
              Our Ateliers
            </a>
            <a href="#care" onClick={(e) => e.preventDefault()}>
              Care
            </a>
            <a href="#journal" onClick={(e) => e.preventDefault()}>
              Journal
            </a>
            <a href="#sign-in" onClick={(e) => e.preventDefault()}>
              Sign In
            </a>
          </div>

          {/* Nav row */}
          <header className="nav">
            <a
              href="#top"
              className="wordmark"
              onClick={(e) => e.preventDefault()}
            >
              MAISON VERREL
            </a>

            <nav className="nav-links" aria-label="Main navigation">
              <a href="#home" onClick={(e) => e.preventDefault()}>
                Home
              </a>
              <a href="#atelier" onClick={(e) => e.preventDefault()}>
                Atelier
              </a>
              <a href="#the-rail" onClick={(e) => e.preventDefault()}>
                The Rail
              </a>
              <a href="#contact" onClick={(e) => e.preventDefault()}>
                Contact
              </a>
            </nav>

            <div className="nav-tools">
              <button
                type="button"
                className="search-pill"
                aria-label="Search collection"
              >
                <svg
                  className="search-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#2A2420"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                >
                  <circle cx="10.5" cy="10.5" r="7" />
                  <line x1="15.5" y1="15.5" x2="21" y2="21" />
                </svg>
                <span className="search-label">Search</span>
              </button>

              <button
                type="button"
                className="account-btn"
                aria-label="Account"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#2C2928"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
                </svg>
              </button>

              <button
                ref={bagBtnRef}
                type="button"
                className="bag-btn"
                aria-label={`Shopping bag, ${totalCartQty} items`}
                onClick={() => dispatch(toggleDrawer())}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#2C2928"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 8h14l1.2 12H3.8L5 8z" />
                  <path d="M8.5 8V6.5a3.5 3.5 0 017 0V8" />
                </svg>
                <span ref={bagBadgeRef} className="bag-badge">
                  {totalCartQty}
                </span>
              </button>
            </div>
          </header>

          {/* Eyebrow & Headline */}
          <div className="eyebrow">
            <span className="eyebrow-left">NEW COLLECTION</span>
            <span className="eyebrow-div" aria-hidden="true" />
            <span className="eyebrow-right">EVENING &amp; TAILORING</span>
          </div>

          <h1 className="headline">
            {['Silhouettes', 'that', 'hang', 'right.'].map((word, j) => (
              <span
                key={word}
                ref={(el) => {
                  headlineWordRefs.current[j] = el;
                }}
                className={`hw hw-${j}`}
              >
                {word}
              </span>
            ))}
          </h1>

          {/* Rail zone */}
          <div
            ref={railZoneRef}
            className="rail-zone"
            onPointerDown={handleRailPointerDown}
            onPointerMove={handleRailPointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
          >
            <div className="rail-canvas">
              <svg className="rail-svg" aria-hidden="true">
                <defs>
                  <linearGradient id="rail-gold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D5B385" />
                    <stop offset="45%" stopColor="#A77736" />
                    <stop offset="100%" stopColor="#65431C" />
                  </linearGradient>
                </defs>
                <path
                  ref={shadowPathRef}
                  fill="none"
                  stroke="rgba(80,60,35,.12)"
                  strokeLinecap="round"
                />
                <path
                  ref={mainPathRef}
                  fill="none"
                  stroke="url(#rail-gold)"
                  strokeLinecap="round"
                />
                <path
                  ref={highlightPathRef}
                  fill="none"
                  stroke="rgba(255,247,226,.85)"
                  strokeLinecap="round"
                />
              </svg>

              <div className="rail-items">
                {RAIL_ORDER.map((k, i) => {
                  const garment = GARMENTS[k];
                  const hasSide = Boolean(garment.views.side);
                  const sideH = getFaceDimensions(
                    k,
                    hasSide ? 'side' : 'front',
                    faceScale
                  ).height;
                  const shadowW = 110 * (metrics.gs / 0.48) * metrics.u;
                  const isHov = activeIndex === i;
                  const isHidden = hiddenRailIndex === i;
                  const tagRot = TAG_ROTATIONS[i % TAG_ROTATIONS.length];

                  return (
                    <div
                      key={i}
                      ref={(el) => {
                        garmentElsRef.current[i] = el;
                      }}
                      className={`g${isHov ? ' hov' : ''}${
                        isHidden ? ' is-qv-hidden' : ''
                      }`}
                    >
                      <div
                        ref={(el) => {
                          dropElsRef.current[i] = el;
                        }}
                        className="drop"
                      >
                        <div
                          ref={(el) => {
                            swayElsRef.current[i] = el;
                          }}
                          className="sway"
                        >
                          <div className="lift">
                            {hasSide ? (
                              <>
                                <div
                                  ref={(el) => {
                                    sideFaceElsRef.current[i] = el;
                                  }}
                                  className="face face-side"
                                  style={getFaceStyle(k, 'side', faceScale)}
                                />
                                <div
                                  ref={(el) => {
                                    frontFaceElsRef.current[i] = el;
                                  }}
                                  className="face face-front"
                                  style={getFaceStyle(k, 'front', faceScale)}
                                />
                              </>
                            ) : (
                              <div
                                ref={(el) => {
                                  frontFaceElsRef.current[i] = el;
                                  sideFaceElsRef.current[i] = el;
                                }}
                                className="face face-turn"
                                style={getFaceStyle(k, 'front', faceScale)}
                              />
                            )}
                            <div
                              className="price-tag"
                              style={{ transform: `rotate(${tagRot}deg)` }}
                            >
                              <span className="tag-hole" />
                              ₹690
                            </div>
                          </div>
                        </div>
                      </div>

                      <div
                        className="garment-shadow"
                        style={{
                          width: `${shadowW}px`,
                          top: `${sideH + 4 * metrics.u}px`,
                        }}
                      />

                      <button
                        type="button"
                        className="hit"
                        aria-label={`${garment.name}, ₹690`}
                        style={{
                          width: `${metrics.gap * metrics.u}px`,
                          height: `${sideH}px`,
                        }}
                        onMouseEnter={() => handlePieceEnter(i)}
                        onMouseLeave={() => handlePieceLeave(i)}
                        onClick={() => handlePieceClick(i)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div ref={footLeftRef} className="foot-left">
            <div
              className={`foot-hint${activeGarment ? ' is-hidden' : ''}`}
            >
              <span className="hint-rule" aria-hidden="true" />
              <span className="hint-mouse">
                Hover a piece · click to look closer
              </span>
              <span className="hint-touch">
                Tap a piece · tap again to look closer
              </span>
            </div>

            <div
              className={`foot-label${activeGarment ? ' is-visible' : ''}`}
              aria-live="polite"
            >
              <span className="foot-label-name">
                {activeGarment ? activeGarment.name : ''}
              </span>
              <span className="foot-label-price">
                {activeGarment ? formatMoney(activeGarment.price) : ''}
              </span>
            </div>
          </div>

          <div ref={progressRef} className="progress" aria-hidden="true">
            <div ref={progressThumbRef} className="progress-thumb" />
          </div>

          <div ref={footRightRef} className="foot-right">
            <p className="foot-copy">
              Cut from Italian silk and wool.
              <br />
              Tailored to order. Made to last.
            </p>
            <a
              href="#collection"
              className="foot-shop-link"
              onClick={(e) => {
                e.preventDefault();
                const firstVisible = Math.min(
                  RAIL_ORDER.length - 1,
                  Math.max(0, Math.round(physicsRef.current.cur / (metricsRef.current.gap * metricsRef.current.u)))
                );
                dispatch(openQuickView(firstVisible));
              }}
            >
              <span>Shop the Collection</span>
              <svg
                viewBox="0 0 15 10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M1 5h12.5" />
                <path d="M9.5 1l4 4-4 4" />
              </svg>
            </a>
          </div>
        </div>

        {/* Quick-view */}
        <QuickView
          u={metrics.u}
          isMobile={metrics.isMobile}
          pageWidth={metrics.pageWidth}
          reducedMotion={reducedMotion}
          getRailFaceRect={getRailFaceRect}
          getBagElement={getBagElement}
          onReturnToRail={handleReturnToRail}
          onBadgePop={handleBadgePop}
        />
      </div>

      {/* Cart drawer */}
      <CartDrawer u={metrics.u} />
    </>
  );
}

