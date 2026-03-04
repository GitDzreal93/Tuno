/**
 * 钢琴音色引擎
 * 使用 Tone.js 合成钢琴音色
 */
import * as Tone from 'tone';

export class PianoSound {
  private static instance: PianoSound | null = null;
  private synth: Tone.PolySynth | null = null;
  private initialized = false;

  private constructor() {}

  static getInstance(): PianoSound {
    if (!PianoSound.instance) {
      PianoSound.instance = new PianoSound();
    }
    return PianoSound.instance;
  }

  /** 初始化合成器（需用户交互触发） */
  async init(): Promise<void> {
    if (this.initialized) return;

    await Tone.start();

    this.synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: 'triangle8',
      },
      envelope: {
        attack: 0.01,
        decay: 0.3,
        sustain: 0.2,
        release: 1.0,
      },
      volume: -8,
    }).toDestination();
    this.synth.maxPolyphony = 10;

    this.initialized = true;
  }

  /** 触发音符（noteOn） */
  async noteOn(note: string, velocity: number = 0.8): Promise<void> {
    if (!this.initialized) await this.init();
    this.synth?.triggerAttack(note, Tone.now(), velocity);
  }

  /** 释放音符（noteOff） */
  noteOff(note: string): void {
    this.synth?.triggerRelease(note, Tone.now());
  }

  /** 释放所有音符 */
  releaseAll(): void {
    this.synth?.releaseAll();
  }

  /** 设置音量 (dB) */
  setVolume(db: number): void {
    if (this.synth) {
      this.synth.volume.value = db;
    }
  }

  /** 销毁 */
  dispose(): void {
    this.synth?.dispose();
    this.synth = null;
    this.initialized = false;
  }
}
