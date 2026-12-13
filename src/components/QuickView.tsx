'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  GARMENTS,
  RAIL_ORDER,
  SIZES,
  formatMoney,
  getFaceDimensions,
  getFaceStyle,
  getViewSpec,
} from '@/lib/garments';
import { getViewPromise, isViewReady } from '@/lib/sheetLoader';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { addItemToCart } from '@/store/cartSlice';
import {
  clearHiddenRailIndex,
  closeQuickViewState,
  setIsAdding,
  setQuickViewSide,
  setSelectedSize,
} from '@/store/uiSlice';

interface QuickViewProps {
  u: number;
  isMobile: boolean;
  pageWidth: number;
  reducedMotion: boolean;
  getRailFaceRect: (index: number) => DOMRect | null;
  getBagElement: () => HTMLElement | null;
  onReturnToRail: (index: number) => void;
  onBadgePop: () => void;
}

export default function QuickView({
  u,
  isMobile,
  pageWidth,
  reducedMotion,
  getRailFaceRect,
  getBagElement,
  onReturnToRail,
  onBadgePop,
}: QuickViewProps) {
  const dispatch = useAppDispatch();
  const quickViewIndex = useAppSelector((state) => state.ui.quickViewIndex);
  const quickViewSide = useAppSelector((state) => state.ui.quickViewSide);
  const selectedSize = useAppSelector((state) => state.ui.selectedSize);
  const isAdding = useAppSelector((state) => state.ui.isAdding);

  const [renderedIndex, setRenderedIndex] = useState<number | null>(null);
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>('closed');
  const [rodReady, setRodReady] = useState(false);
  const [mobilePanelTop, setMobilePanelTop] = useState<number | null>(null);

  const garmentWrapRef = useRef<HTMLDivElement | null>(null);
  const frontFaceRef = useRef<HTMLDivElement | null>(null);
  const backFaceRef = useRef<HTMLDivElement | null>(null);
  const infoRef = useRef<HTMLDivElement | null>(null);
  const activeAnimRef = useRef<Animation | null>(null);
  const tokenRef = useRef(0);
  const rodTimerRef = useRef<number | null>(null);
  const addTimerRef = useRef<number | null>(null);
  const prevOpenIndexRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (rodTimerRef.current !== null) {
      window.clearTimeout(rodTimerRef.current);
      rodTimerRef.current = null;
    }
    if (addTimerRef.current !== null) {
      window.clearTimeout(addTimerRef.current);
      addTimerRef.current = null;
    }
  }, []);

  const cancelCurrentAnim = useCallback(() => {
    if (activeAnimRef.current) {
      try {
        activeAnimRef.current.cancel();
      } catch {
        // ignore
      }
      activeAnimRef.current = null;
    }
  }, []);

  // Measure info panel top on mobile so the garment scales cleanly above it
  useLayoutEffect(() => {
    if (renderedIndex === null || !isMobile) {
      setMobilePanelTop(null);
      return;
    }
    const infoEl = infoRef.current;
    if (!infoEl) return;
    const rect = infoEl.getBoundingClientRect();
    if (rect.top > 0) {
      setMobilePanelTop(rect.top);
    }
  }, [renderedIndex, isMobile, u]);

  const computeLayout = useCallback(
    (pieceIdx: number) => {
      const k = RAIL_ORDER[pieceIdx];
      if (!isMobile) {
        return {
          hookX: 440 * u,
          hookY: 62 * u,
          scale: 0.9 * u,
        };
      }
      const maxCropH = Math.max(
        getViewSpec(k, 'front').displayHeight,
        getViewSpec(k, 'back').displayHeight
      );
      const hookY = 64 * u;
      const panelTop = mobilePanelTop ?? window.innerHeight - 310 * u;
      const availH = Math.max(120 * u, panelTop - hookY - 14 * u);
      const scale = Math.min(0.46 * u, availH / maxCropH);
      return {
        hookX: pageWidth / 2,
        hookY,
        scale,
      };
    },
    [isMobile, mobilePanelTop, pageWidth, u]
  );

  // Sync open trigger from Redux
  useEffect(() => {
    if (quickViewIndex !== null && quickViewIndex !== prevOpenIndexRef.current) {
      prevOpenIndexRef.current = quickViewIndex;
      const myToken = ++tokenRef.current;
      clearTimers();
      cancelCurrentAnim();

      document.body.classList.add('qv-open');
      setRenderedIndex(quickViewIndex);
      setPhase('open');
      setRodReady(reducedMotion);

      if (!reducedMotion) {
        rodTimerRef.current = window.setTimeout(() => {
          if (tokenRef.current === myToken) {
            setRodReady(true);
          }
        }, 450);
      }
    } else if (quickViewIndex === null && prevOpenIndexRef.current !== null) {
      prevOpenIndexRef.current = null;
      document.body.classList.remove('qv-open');
    }
  }, [quickViewIndex, reducedMotion, clearTimers, cancelCurrentAnim]);

  // Trigger fly-in animation when renderedIndex opens
  useLayoutEffect(() => {
    if (phase !== 'open' || renderedIndex === null) return;
    if (reducedMotion) return;

    const el = garmentWrapRef.current;
    if (!el) return;

    const myToken = tokenRef.current;
    const rect = getRailFaceRect(renderedIndex);
    if (!rect || rect.height === 0) return;

    const k = RAIL_ORDER[renderedIndex];
    const { hookX, hookY, scale } = computeLayout(renderedIndex);
    const targetH = getFaceDimensions(k, 'front', scale).height;
    const scaleRatio = rect.height / targetH;
    const tx = rect.left + rect.width / 2 - hookX;
    const ty = rect.top - hookY;

    cancelCurrentAnim();
    const anim = el.animate(
      [
        {
          transform: `translate(${tx}px, ${ty}px) scale(${scaleRatio})`,
          opacity: 0.6,
        },
        {
          transform: 'translate(0px, 0px) scale(1)',
          opacity: 1,
        },
      ],
      {
        duration: 700,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'none',
      }
    );
    activeAnimRef.current = anim;
    anim.onfinish = () => {
      if (tokenRef.current === myToken) {
        activeAnimRef.current = null;
      }
    };
  }, [phase, renderedIndex, reducedMotion, computeLayout, getRailFaceRect, cancelCurrentAnim]);

  const handleClose = useCallback(() => {
    if (renderedIndex === null || phase === 'closing') return;
    const closingIndex = renderedIndex;
    const myToken = ++tokenRef.current;
    clearTimers();
    cancelCurrentAnim();

    dispatch(closeQuickViewState());
    document.body.classList.remove('qv-open');

    if (reducedMotion) {
      setPhase('closed');
      setRenderedIndex(null);
      setRodReady(false);
      dispatch(clearHiddenRailIndex(closingIndex));
      return;
    }

    setPhase('closing');
    setRodReady(false);

    const el = garmentWrapRef.current;
    const rect = getRailFaceRect(closingIndex);
    if (!el || !rect || rect.height === 0) {
      setPhase('closed');
      setRenderedIndex(null);
      dispatch(clearHiddenRailIndex(closingIndex));
      return;
    }

    const k = RAIL_ORDER[closingIndex];
    const { hookX, hookY, scale } = computeLayout(closingIndex);
    const targetH = getFaceDimensions(k, quickViewSide, scale).height;
    const scaleRatio = rect.height / targetH;
    const tx = rect.left + rect.width / 2 - hookX;
    const ty = rect.top - hookY;

    const anim = el.animate(
      [
        {
          transform: 'translate(0px, 0px) scale(1)',
          opacity: 1,
        },
        {
          transform: `translate(${tx}px, ${ty}px) scale(${scaleRatio})`,
          opacity: 0,
        },
      ],
      {
        duration: 520,
        easing: 'cubic-bezier(0.55, 0, 0.2, 1)',
        fill: 'forwards',
      }
    );
    activeAnimRef.current = anim;
    anim.onfinish = () => {
      if (tokenRef.current !== myToken) return;
      activeAnimRef.current = null;
      setPhase('closed');
      setRenderedIndex(null);
      dispatch(clearHiddenRailIndex(closingIndex));
    };
  }, [
    renderedIndex,
    phase,
    quickViewSide,
    reducedMotion,
    clearTimers,
    cancelCurrentAnim,
    dispatch,
    getRailFaceRect,
    computeLayout,
  ]);

  // Listen for Escape key to close quick-view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase === 'open') {
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [phase, handleClose]);

  const handleTabSwitch = useCallback(
    async (side: 'front' | 'back') => {
      if (side === quickViewSide || isAdding || renderedIndex === null) return;
      const k = RAIL_ORDER[renderedIndex];
      if (!isViewReady(k, side)) {
        await getViewPromise(k, side);
      }
      dispatch(setQuickViewSide(side));
    },
    [quickViewSide, isAdding, renderedIndex, dispatch]
  );

  const handleAddToCart = useCallback(() => {
    if (renderedIndex === null || isAdding || phase !== 'open') return;
    const addingIdx = renderedIndex;
    const k = RAIL_ORDER[addingIdx];
    const chosenSize = selectedSize;
    const activeSide = quickViewSide;
    const myToken = tokenRef.current;

    dispatch(setIsAdding(true));

    addTimerRef.current = window.setTimeout(() => {
      if (tokenRef.current !== myToken) return;

      if (reducedMotion) {
        tokenRef.current += 1;
        dispatch(closeQuickViewState());
        document.body.classList.remove('qv-open');
        setPhase('closed');
        setRenderedIndex(null);
        setRodReady(false);
        dispatch(clearHiddenRailIndex(addingIdx));
        dispatch(addItemToCart({ k, size: chosenSize }));
        onBadgePop();
        return;
      }

      const activeFaceEl =
        activeSide === 'back' ? backFaceRef.current : frontFaceRef.current;
      const faceRect = activeFaceEl?.getBoundingClientRect();
      const bagEl = getBagElement();
      const bagRect = bagEl?.getBoundingClientRect();

      // Immediately close quick-view without return flight
      tokenRef.current += 1;
      clearTimers();
      cancelCurrentAnim();
      dispatch(closeQuickViewState());
      document.body.classList.remove('qv-open');
      setPhase('closed');
      setRenderedIndex(null);
      setRodReady(false);
      dispatch(clearHiddenRailIndex(addingIdx));
      onReturnToRail(addingIdx);

      if (!faceRect || !bagRect || faceRect.height === 0) {
        dispatch(addItemToCart({ k, size: chosenSize }));
        onBadgePop();
        return;
      }

      // Clone the active face at its exact on-screen rectangle
      const viewSpec = getViewSpec(k, activeSide);
      const clone = document.createElement('div');
      clone.style.position = 'fixed';
      clone.style.left = `${faceRect.left}px`;
      clone.style.top = `${faceRect.top}px`;
      clone.style.width = `${faceRect.width}px`;
      clone.style.height = `${faceRect.height}px`;
      clone.style.backgroundImage = `url("${viewSpec.src}")`;
      clone.style.backgroundSize = '100% 100%';
      clone.style.backgroundPosition = 'center top';
      clone.style.backgroundRepeat = 'no-repeat';
      clone.style.pointerEvents = 'none';
      clone.style.zIndex = '60';
      clone.style.transformOrigin = '50% 42%';
      clone.style.willChange = 'transform, opacity';
      document.body.appendChild(clone);

      const cloneCx = faceRect.left + faceRect.width * 0.5;
      const cloneCy = faceRect.top + faceRect.height * 0.42;
      const bagCx = bagRect.left + bagRect.width / 2;
      const bagCy = bagRect.top + bagRect.height / 2;
      const dx = bagCx - cloneCx;
      const dy = bagCy - cloneCy;
      const endScale = Math.max(0.04, (bagRect.height * 1.6) / faceRect.height);
      const midScale = (1 + endScale) * 0.42;

      const flyAnim = clone.animate(
        [
          {
            transform: 'translate(0px, 0px) scale(1)',
            opacity: 1,
          },
          {
            offset: 0.45,
            transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90 * u}px) scale(${midScale})`,
            opacity: 0.92,
          },
          {
            transform: `translate(${dx}px, ${dy}px) scale(${endScale})`,
            opacity: 0.35,
          },
        ],
        {
          duration: 820,
          easing: 'cubic-bezier(0.55, 0.05, 0.35, 1)',
          fill: 'forwards',
        }
      );

      flyAnim.onfinish = () => {
        clone.remove();
        dispatch(addItemToCart({ k, size: chosenSize }));
        onBadgePop();
      };
    }, 1000);
  }, [
    renderedIndex,
    isAdding,
    phase,
    selectedSize,
    quickViewSide,
    reducedMotion,
    u,
    dispatch,
    clearTimers,
    cancelCurrentAnim,
    getBagElement,
    onReturnToRail,
    onBadgePop,
  ]);

  if (renderedIndex === null) {
    return <div className="qv" aria-hidden="true" />;
  }

  const k = RAIL_ORDER[renderedIndex];
  const garment = GARMENTS[k];
  const hasBack = Boolean(garment.views.back);
  const { hookX, hookY, scale } = computeLayout(renderedIndex);
  const frontStyle = getFaceStyle(k, 'front', scale);
  const backStyle = hasBack ? getFaceStyle(k, 'back', scale) : frontStyle;

  return (
    <div
      className={`qv${phase === 'open' ? ' is-open' : ''}${
        phase === 'closing' ? ' is-closing' : ''
      }${rodReady ? ' qv-rod-ready' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={garment.name}
    >
      <div className="qv-img">
        <div
          className="qv-rod"
          style={{
            left: `${hookX}px`,
            height: `${hookY + 4}px`,
          }}
        />
        <div
          ref={garmentWrapRef}
          className="qv-garment"
          style={{
            left: `${hookX}px`,
            top: `${hookY}px`,
          }}
        >
          <div
            ref={frontFaceRef}
            className={`qv-face${
              quickViewSide !== 'front' ? ' qv-face-hidden' : ''
            }`}
            style={frontStyle}
          />
          {hasBack && (
            <div
              ref={backFaceRef}
              className={`qv-face${
                quickViewSide !== 'back' ? ' qv-face-hidden' : ''
              }`}
              style={backStyle}
            />
          )}
        </div>
      </div>

      <button
        type="button"
        className="qv-close"
        aria-label="Close quick view"
        onClick={handleClose}
      >
        Close ×
      </button>

      <div ref={infoRef} className="qv-info">
        <div className="qv-counter qv-stagger qv-s0">
          {renderedIndex + 1} / {RAIL_ORDER.length}
        </div>
        <h2 className="qv-name qv-stagger qv-s1">{garment.name}</h2>
        <div className="qv-price qv-stagger qv-s2">
          {formatMoney(garment.price)}
        </div>

        <div className="qv-tabs qv-stagger qv-s3">
          <button
            type="button"
            className={`qv-tab${quickViewSide === 'front' ? ' is-active' : ''}`}
            onClick={() => handleTabSwitch('front')}
          >
            Front
          </button>
          {hasBack && (
            <button
              type="button"
              className={`qv-tab${quickViewSide === 'back' ? ' is-active' : ''}`}
              onClick={() => handleTabSwitch('back')}
            >
              Back
            </button>
          )}
        </div>

        <div className="qv-size-label qv-stagger qv-s4">SIZE</div>

        <div className="qv-sizes qv-stagger qv-s5">
          {SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              className={`qv-size-pill${
                selectedSize === sz ? ' is-selected' : ''
              }`}
              onClick={() => dispatch(setSelectedSize(sz))}
            >
              {sz}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`qv-add-btn qv-stagger qv-s6${
            isAdding ? ' is-adding' : ''
          }`}
          disabled={isAdding}
          onClick={handleAddToCart}
        >
          {isAdding ? (
            <>
              <span className="qv-spinner" aria-hidden="true" />
              <span>Adding…</span>
            </>
          ) : (
            'Add to cart'
          )}
        </button>

        <div className="qv-meta qv-stagger qv-s7">
          <span>{garment.name}</span>
          <a
            href="#product"
            className="qv-product-link"
            onClick={(e) => e.preventDefault()}
          >
            View product page
          </a>
        </div>
      </div>
    </div>
  );
}

