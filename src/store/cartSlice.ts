import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { SizeOption, UNIT_PRICE } from '@/lib/garments';

export interface CartItem {
  id: string;
  k: number;
  size: SizeOption;
  qty: number;
  price: number;
  isNew?: boolean;
}

export interface CartState {
  items: CartItem[];
  drawerOpen: boolean;
  badgePopNonce: number;
}

const initialState: CartState = {
  items: [
    { id: 'init-3-M', k: 3, size: 'M', qty: 1, price: UNIT_PRICE },
    { id: 'init-0-L', k: 0, size: 'L', qty: 1, price: UNIT_PRICE },
    { id: 'init-1-M', k: 1, size: 'M', qty: 1, price: UNIT_PRICE },
  ],
  drawerOpen: false,
  badgePopNonce: 0,
};

let nextIdCounter = 1;

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItemToCart(
      state,
      action: PayloadAction<{ k: number; size: SizeOption }>
    ) {
      const { k, size } = action.payload;
      const existingIdx = state.items.findIndex(
        (item) => item.k === k && item.size === size
      );
      if (existingIdx !== -1) {
        const [existing] = state.items.splice(existingIdx, 1);
        existing.qty += 1;
        existing.isNew = true;
        state.items.unshift(existing);
      } else {
        state.items.unshift({
          id: `cart-${k}-${size}-${nextIdCounter++}`,
          k,
          size,
          qty: 1,
          price: UNIT_PRICE,
          isNew: true,
        });
      }
      state.badgePopNonce += 1;
    },
    incrementQty(state, action: PayloadAction<string>) {
      const item = state.items.find((i) => i.id === action.payload);
      if (item) {
        item.qty += 1;
      }
    },
    decrementQty(state, action: PayloadAction<string>) {
      const idx = state.items.findIndex((i) => i.id === action.payload);
      if (idx !== -1) {
        if (state.items[idx].qty > 1) {
          state.items[idx].qty -= 1;
        } else {
          state.items.splice(idx, 1);
        }
      }
    },
    removeItem(state, action: PayloadAction<string>) {
      state.items = state.items.filter((i) => i.id !== action.payload);
    },
    openDrawer(state) {
      state.drawerOpen = true;
    },
    closeDrawer(state) {
      state.drawerOpen = false;
    },
    toggleDrawer(state) {
      state.drawerOpen = !state.drawerOpen;
    },
    clearNewFlags(state) {
      state.items.forEach((item) => {
        item.isNew = false;
      });
    },
  },
});

export const {
  addItemToCart,
  incrementQty,
  decrementQty,
  removeItem,
  openDrawer,
  closeDrawer,
  toggleDrawer,
  clearNewFlags,
} = cartSlice.actions;

export default cartSlice.reducer;

