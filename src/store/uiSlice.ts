import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { SizeOption } from '@/lib/garments';

export type QuickViewSide = 'front' | 'back';

export interface UiState {
  isLoading: boolean;
  hoveredIndex: number | null;
  touchActiveIndex: number | null;
  quickViewIndex: number | null;
  quickViewSide: QuickViewSide;
  selectedSize: SizeOption;
  isAdding: boolean;
  hiddenRailIndex: number | null;
}

const initialState: UiState = {
  isLoading: true,
  hoveredIndex: null,
  touchActiveIndex: null,
  quickViewIndex: null,
  quickViewSide: 'front',
  selectedSize: 'S',
  isAdding: false,
  hiddenRailIndex: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    finishLoading(state) {
      state.isLoading = false;
    },
    setHoveredIndex(state, action: PayloadAction<number | null>) {
      state.hoveredIndex = action.payload;
    },
    setTouchActiveIndex(state, action: PayloadAction<number | null>) {
      state.touchActiveIndex = action.payload;
    },
    openQuickView(state, action: PayloadAction<number>) {
      state.quickViewIndex = action.payload;
      state.quickViewSide = 'front';
      state.selectedSize = 'S';
      state.isAdding = false;
      state.hiddenRailIndex = action.payload;
    },
    closeQuickViewState(state) {
      state.quickViewIndex = null;
      state.isAdding = false;
    },
    clearHiddenRailIndex(state, action: PayloadAction<number | undefined>) {
      if (
        action.payload === undefined ||
        state.hiddenRailIndex === action.payload
      ) {
        state.hiddenRailIndex = null;
      }
    },
    setQuickViewSide(state, action: PayloadAction<QuickViewSide>) {
      state.quickViewSide = action.payload;
    },
    setSelectedSize(state, action: PayloadAction<SizeOption>) {
      state.selectedSize = action.payload;
    },
    setIsAdding(state, action: PayloadAction<boolean>) {
      state.isAdding = action.payload;
    },
  },
});

export const {
  finishLoading,
  setHoveredIndex,
  setTouchActiveIndex,
  openQuickView,
  closeQuickViewState,
  clearHiddenRailIndex,
  setQuickViewSide,
  setSelectedSize,
  setIsAdding,
} = uiSlice.actions;

export default uiSlice.reducer;

