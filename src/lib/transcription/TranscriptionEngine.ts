import { PitchDetector } from 'pitchy';
import { frequencyToNote, noteIndexToJianpu } from '@/utils/music';
import type { Sheet, Measure, Note, Duration } from '@/types';

interface DetectedNote {
  frequency: number;
  midi: number;
  noteName: string;
  letter: string;
  octave: number;
  startTime: number; // 秒
  endTime: number;   // 秒
  confidence: number;
}

/**
 * 音频转谱引擎
 * 从 AudioBuffer 分析音高序列，生成乐谱数据
 */
export class TranscriptionEngine {
  private sampleRate: number;
  private frameSize: number;
  private hopSize: number;

  constructor(sampleRate: number = 44100) {
    this.sampleRate = sampleRate;
    this.frameSize = 2048;
    this.hopSize = 512;
  }

  /**
   * 分析 AudioBuffer 转换为乐谱
   */
  async transcribe(audioBuffer: AudioBuffer): Promise<Sheet> {
    const channelData = audioBuffer.getChannelData(0);
    this.sampleRate = audioBuffer.sampleRate;

    // 1. 逐帧音高检测
    const pitchFrames = this.detectPitchFrames(channelData);

    // 2. 将帧序列合并为音符
    const detectedNotes = this.framesToNotes(pitchFrames);

    // 3. 检测 BPM
    const bpm = this.estimateBPM(detectedNotes);

    // 4. 量化为标准时值
    const sheet = this.quantizeToSheet(detectedNotes, bpm);

    return sheet;
  }

  /** 逐帧检测音高 */
  private detectPitchFrames(data: Float32Array): Array<{ frequency: number; clarity: number; time: number }> {
    const detector = PitchDetector.forFloat32Array(this.frameSize);
    const frames: Array<{ frequency: number; clarity: number; time: number }> = [];
    const buffer = new Float32Array(new ArrayBuffer(this.frameSize * 4));

    for (let offset = 0; offset + this.frameSize <= data.length; offset += this.hopSize) {
      // 拷贝帧数据
      for (let i = 0; i < this.frameSize; i++) {
        buffer[i] = data[offset + i];
      }

      const [frequency, clarity] = detector.findPitch(buffer, this.sampleRate);
      const time = offset / this.sampleRate;

      frames.push({ frequency, clarity, time });
    }

    return frames;
  }

  /** 将帧合并为独立音符 */
  private framesToNotes(
    frames: Array<{ frequency: number; clarity: number; time: number }>
  ): DetectedNote[] {
    const notes: DetectedNote[] = [];
    let currentNote: DetectedNote | null = null;
    const minClarity = 0.75;
    const minDuration = 0.05; // 最短 50ms

    for (const frame of frames) {
      if (frame.clarity < minClarity || frame.frequency < 50 || frame.frequency > 4000) {
        // 静音/噪声 → 结束当前音符
        if (currentNote && frame.time - currentNote.startTime >= minDuration) {
          currentNote.endTime = frame.time;
          notes.push(currentNote);
        }
        currentNote = null;
        continue;
      }

      const noteInfo = frequencyToNote(frame.frequency);

      if (currentNote && currentNote.midi === noteInfo.midi) {
        // 同一个音符，延续
        currentNote.confidence = Math.max(currentNote.confidence, frame.clarity);
      } else {
        // 新音符开始
        if (currentNote && frame.time - currentNote.startTime >= minDuration) {
          currentNote.endTime = frame.time;
          notes.push(currentNote);
        }
        currentNote = {
          frequency: frame.frequency,
          midi: noteInfo.midi,
          noteName: noteInfo.name,
          letter: noteInfo.letter,
          octave: noteInfo.octave,
          startTime: frame.time,
          endTime: frame.time,
          confidence: frame.clarity,
        };
      }
    }

    // 最后一个音符
    if (currentNote) {
      const lastFrame = frames[frames.length - 1];
      if (lastFrame) {
        currentNote.endTime = lastFrame.time;
        if (currentNote.endTime - currentNote.startTime >= minDuration) {
          notes.push(currentNote);
        }
      }
    }

    return notes;
  }

  /** 估算 BPM（基于音符间隔） */
  private estimateBPM(notes: DetectedNote[]): number {
    if (notes.length < 4) return 120; // 默认值

    // 计算相邻音符起始时间差
    const intervals: number[] = [];
    for (let i = 1; i < notes.length; i++) {
      const dt = notes[i].startTime - notes[i - 1].startTime;
      if (dt > 0.1 && dt < 2.0) {
        intervals.push(dt);
      }
    }

    if (intervals.length === 0) return 120;

    // 取中位数作为基本拍长
    intervals.sort((a, b) => a - b);
    const median = intervals[Math.floor(intervals.length / 2)];
    const bpm = Math.round(60 / median);

    // 约束在合理范围
    return Math.max(40, Math.min(240, bpm));
  }

  /** 量化为标准乐谱 */
  private quantizeToSheet(detectedNotes: DetectedNote[], bpm: number): Sheet {
    const beatDuration = 60 / bpm; // 一拍的秒数
    const measures: Measure[] = [];
    let currentMeasureElements: Note[] = [];
    let currentMeasureNum = 1;
    const beatsPerMeasure = 4;

    for (const dn of detectedNotes) {
      const durationSec = dn.endTime - dn.startTime;
      const beats = durationSec / beatDuration;
      const { duration, dotted } = this.beatsToQuantizedDuration(beats);
      const startBeat = dn.startTime / beatDuration;

      // 计算简谱数字
      const noteIndex = dn.midi % 12;
      const jianpu = noteIndexToJianpu(noteIndex);

      const note: Note = {
        letter: dn.letter.charAt(0) as Note['letter'],
        accidental: (dn.letter.length > 1 ? dn.letter.charAt(1) : '') as Note['accidental'],
        octave: dn.octave,
        duration,
        dotted,
        velocity: 80,
        jianpuNumber: jianpu.number,
        startBeat,
      };

      // 计算当前音符属于哪个小节
      const measureNum = Math.floor(startBeat / beatsPerMeasure) + 1;

      if (measureNum > currentMeasureNum) {
        // 保存上一小节
        if (currentMeasureElements.length > 0) {
          measures.push({
            number: currentMeasureNum,
            elements: currentMeasureElements,
          });
        }
        currentMeasureElements = [];
        currentMeasureNum = measureNum;
      }

      currentMeasureElements.push(note);
    }

    // 最后一个小节
    if (currentMeasureElements.length > 0) {
      measures.push({
        number: currentMeasureNum,
        elements: currentMeasureElements,
      });
    }

    return {
      id: `transcribed-${Date.now()}`,
      title: '识别结果',
      key: 'C',
      timeSignature: { numerator: 4, denominator: 4 },
      bpm,
      measures,
      createdAt: Date.now(),
      source: 'recognition',
    };
  }

  /** 将实际拍数量化为最接近的标准时值 */
  private beatsToQuantizedDuration(beats: number): { duration: Duration; dotted: boolean } {
    const options: { duration: Duration; dotted: boolean; beats: number }[] = [
      { duration: 'whole', dotted: false, beats: 4 },
      { duration: 'half', dotted: true, beats: 3 },
      { duration: 'half', dotted: false, beats: 2 },
      { duration: 'quarter', dotted: true, beats: 1.5 },
      { duration: 'quarter', dotted: false, beats: 1 },
      { duration: 'eighth', dotted: true, beats: 0.75 },
      { duration: 'eighth', dotted: false, beats: 0.5 },
      { duration: 'sixteenth', dotted: false, beats: 0.25 },
    ];

    let best = options[4]; // 默认四分音符
    let minDiff = Infinity;

    for (const opt of options) {
      const diff = Math.abs(opt.beats - beats);
      if (diff < minDiff) {
        minDiff = diff;
        best = opt;
      }
    }

    return { duration: best.duration, dotted: best.dotted };
  }
}
