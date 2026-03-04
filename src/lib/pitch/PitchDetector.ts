import { PitchDetector as Pitchy } from 'pitchy';
import { frequencyToNote } from '@/utils/music';
import type { PitchResult } from '@/types';

/**
 * 音高检测器
 * 基于 pitchy 库（YIN 算法）实现实时音高检测
 */
export class PitchDetectorEngine {
  private detector: Pitchy<Float32Array>;
  private sampleRate: number;
  private animFrameId: number | null = null;
  private buffer: Float32Array<ArrayBuffer>;

  constructor(bufferSize: number = 2048, sampleRate: number = 44100) {
    this.sampleRate = sampleRate;
    this.detector = Pitchy.forFloat32Array(bufferSize);
    this.buffer = new Float32Array(new ArrayBuffer(bufferSize * 4));
  }

  /** 单次检测 */
  detect(inputBuffer: Float32Array, refFreq: number = 440): PitchResult | null {
    const [frequency, clarity] = this.detector.findPitch(inputBuffer, this.sampleRate);

    // 置信度过低则忽略
    if (clarity < 0.8 || frequency < 20 || frequency > 5000) {
      return null;
    }

    const noteInfo = frequencyToNote(frequency, refFreq);

    return {
      frequency: Math.round(frequency * 10) / 10,
      confidence: Math.round(clarity * 100) / 100,
      noteName: noteInfo.name,
      midiNumber: noteInfo.midi,
      cents: noteInfo.cents,
      octave: noteInfo.octave,
      standardFrequency: Math.round(noteInfo.standardFreq * 10) / 10,
      timestamp: Date.now(),
    };
  }

  /** 开始持续检测（基于 requestAnimationFrame） */
  startContinuous(
    analyserNode: AnalyserNode,
    onResult: (result: PitchResult | null) => void,
    refFreq: number = 440
  ): void {
    this.stopContinuous();

    const loop = () => {
      analyserNode.getFloatTimeDomainData(this.buffer);
      const result = this.detect(this.buffer, refFreq);
      onResult(result);
      this.animFrameId = requestAnimationFrame(loop);
    };

    this.animFrameId = requestAnimationFrame(loop);
  }

  /** 停止持续检测 */
  stopContinuous(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }
}
