'use client';

import { useEffect } from 'react';
import {
  GARMENTS,
  formatMoney,
  getFaceDimensions,
  getFaceStyle,
} from '@/lib/garments';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  clearNewFlags,
  closeDrawer,
  decrementQty,
  incrementQty,
  removeItem,
} from '@/store/cartSlice';

interface CartDrawerProps {
  u: number;
}

export default function CartDrawer({ u }: CartDrawerProps) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.cart.items);
  const drawerOpen = useAppSelector((state) => state.cart.drawerOpen);

  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = items.reduce(
    (sum, item) => sum + item.qty * item.price,
    0
  );

  useEffect(() => {
    document.body.classList.toggle('cart-open', drawerOpen);
  }, [drawerOpen]);

  useEffect(() => {
    if (!items.some((i) => i.isNew)) return;
    const t = window.setTimeout(() => {
      dispatch(clearNewFlags());
    }, 650);
    return () => window.clearTimeout(t);
  }, [items, dispatch]);

  return (
    <>
      <div
        className="drawer-backdrop"
        aria-hidden={!drawerOpen}
        onClick={() => dispatch(closeDrawer())}
      />
      <aside
        className="drawer"
        aria-label="Shopping cart"
        aria-hidden={!drawerOpen}
      >
        <div className="drawer-head">
          <div className="drawer-title-group">
            <h2 className="drawer-title">Cart</h2>
            <span className="drawer-count">{totalCount}</span>
          </div>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close cart"
            onClick={() => dispatch(closeDrawer())}
          >
            <svg
              width={14 * u}
              height={14 * u}
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <path d="M2 2l10 10M12 2L2 12" />
            </svg>
          </button>
        </div>

        <div className="drawer-body">
          {items.length === 0 ? (
            <div className="drawer-empty">Your bag is currently empty.</div>
          ) : (
            items.map((item) => {
              const garment = GARMENTS[item.k];
              const baseDims = getFaceDimensions(item.k, 'front', 1);
              const thumbScale = Math.min(
                (68 * u) / baseDims.width,
                (86 * u) / baseDims.height
              );
              const thumbStyle = getFaceStyle(item.k, 'front', thumbScale);

              return (
                <div
                  key={item.id}
                  className={`cart-row${item.isNew ? ' is-new' : ''}`}
                >
                  <div className="cart-thumb">
                    <div
                      className="cart-thumb-face"
                      style={{
                        ...thumbStyle,
                        left: undefined,
                        top: undefined,
                      }}
                    />
                  </div>

                  <div className="cart-row-info">
                    <div className="cart-row-name">{garment.name}</div>
                    <div className="cart-row-meta">
                      Size {item.size} · {formatMoney(item.price)}
                    </div>
                    <div className="cart-row-actions">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Decrease quantity of ${garment.name}`}
                          onClick={() => dispatch(decrementQty(item.id))}
                        >
                          −
                        </button>
                        <span className="qty-val">{item.qty}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Increase quantity of ${garment.name}`}
                          onClick={() => dispatch(incrementQty(item.id))}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="trash-btn"
                        aria-label={`Remove ${garment.name}`}
                        onClick={() => dispatch(removeItem(item.id))}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18" />
                          <path d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2" />
                          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                          <path d="M10 11v6M14 11v6" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="cart-row-total">
                    {formatMoney(item.qty * item.price)}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="drawer-foot">
          <div className="drawer-total-row">
            <span className="drawer-total-label">Estimated total</span>
            <span className="drawer-total-val">
              {formatMoney(totalAmount)}
            </span>
          </div>
          <p className="drawer-note">
            Taxes and shipping calculated at checkout.
          </p>
          <button type="button" className="checkout-btn">
            Checkout
          </button>
        </div>
      </aside>
    </>
  );
}

