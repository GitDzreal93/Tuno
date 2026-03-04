import { create } from 'zustand';
import type { PracticeMode, Song } from '@/types';

interface PracticeState {
  mode: PracticeMode;
  currentSong: Song | null;
  isPlaying: boolean;
  speedRate: number;
  activeNotes: Set<string>;

  setMode: (mode: PracticeMode) => void;
  setSong: (song: Song | null) => void;
  setPlaying: (playing: boolean) => void;
  setSpeedRate: (rate: number) => void;
  noteOn: (note: string) => void;
  noteOff: (note: string) => void;
  clearActiveNotes: () => void;
}

export const usePracticeStore = create<PracticeState>((set) => ({
  mode: 'free',
  currentSong: null,
  isPlaying: false,
  speedRate: 1.0,
  activeNotes: new Set<string>(),

  setMode: (mode) => set({ mode }),
  setSong: (song) => set({ currentSong: song }),
  setPlaying: (playing) => set({ isPlaying: playing }),
  setSpeedRate: (rate) => set({ speedRate: rate }),
  noteOn: (note) =>
    set((state) => {
      const next = new Set(state.activeNotes);
      next.add(note);
      return { activeNotes: next };
    }),
  noteOff: (note) =>
    set((state) => {
      const next = new Set(state.activeNotes);
      next.delete(note);
      return { activeNotes: next };
    }),
  clearActiveNotes: () => set({ activeNotes: new Set() }),
}));
