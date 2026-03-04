import { create } from 'zustand';
import type { PitchResult } from '@/types';

interface TunerState {
  isActive: boolean;
  referenceFrequency: number;
  accuracyThreshold: number;
  currentPitch: PitchResult | null;
  pitchHistory: PitchResult[];

  setActive: (active: boolean) => void;
  setReferenceFrequency: (freq: number) => void;
  setAccuracyThreshold: (threshold: number) => void;
  updatePitch: (pitch: PitchResult | null) => void;
  clearHistory: () => void;
}

export const useTunerStore = create<TunerState>((set) => ({
  isActive: false,
  referenceFrequency: 440,
  accuracyThreshold: 5,
  currentPitch: null,
  pitchHistory: [],

  setActive: (active) => set({ isActive: active }),
  setReferenceFrequency: (freq) => set({ referenceFrequency: freq }),
  setAccuracyThreshold: (threshold) => set({ accuracyThreshold: threshold }),
  updatePitch: (pitch) =>
    set((state) => ({
      currentPitch: pitch,
      pitchHistory: pitch
        ? [...state.pitchHistory.slice(-99), pitch]
        : state.pitchHistory,
    })),
  clearHistory: () => set({ pitchHistory: [], currentPitch: null }),
}));
