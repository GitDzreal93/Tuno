'use client';

import { useEffect, useRef } from 'react';
import { PitchDetectorEngine } from '@/lib/pitch/PitchDetector';
import type { PitchResult } from '@/types';

interface UsePitchDetectionOptions {
  analyserNode: AnalyserNode | null;
  isActive: boolean;
  referenceFrequency?: number;
  onPitch: (result: PitchResult | null) => void;
}

/** 音高检测 Hook */
export function usePitchDetection({
  analyserNode,
  isActive,
  referenceFrequency = 440,
  onPitch,
}: UsePitchDetectionOptions): void {
  const detectorRef = useRef<PitchDetectorEngine | null>(null);
  const onPitchRef = useRef(onPitch);
  onPitchRef.current = onPitch;

  useEffect(() => {
    if (!isActive || !analyserNode) {
      detectorRef.current?.stopContinuous();
      return;
    }

    const detector = new PitchDetectorEngine(analyserNode.fftSize, 44100);
    detectorRef.current = detector;

    detector.startContinuous(
      analyserNode,
      (result) => onPitchRef.current(result),
      referenceFrequency
    );

    return () => {
      detector.stopContinuous();
    };
  }, [isActive, analyserNode, referenceFrequency]);
}
