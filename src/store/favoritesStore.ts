import { create } from 'zustand';
import type { FavoriteItem, SearchResult } from '@/types';

interface FavoritesState {
  items: FavoriteItem[];
  loadFromStorage: () => void;
  addFavorite: (result: SearchResult) => void;
  removeFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
}

const STORAGE_KEY = 'tuno:favorites';

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  items: [],

  loadFromStorage: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        set({ items: JSON.parse(stored) });
      }
    } catch {
      // ignore
    }
  },

  addFavorite: (result) =>
    set((state) => {
      const exists = state.items.some((item) => item.id === result.id);
      if (exists) return state;

      const newItem: FavoriteItem = {
        id: result.id,
        searchResult: result,
        savedAt: Date.now(),
      };
      const next = [newItem, ...state.items];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return { items: next };
    }),

  removeFavorite: (id) =>
    set((state) => {
      const next = state.items.filter((item) => item.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return { items: next };
    }),

  isFavorite: (id) => get().items.some((item) => item.id === id),
}));
