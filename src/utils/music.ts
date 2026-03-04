/**
 * 音乐理论工具函数
 * 频率/音名/MIDI 之间的转换
 */

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** 频率转 MIDI 音符编号 (A4=440Hz → MIDI 69) */
export function frequencyToMidi(freq: number, refFreq: number = 440): number {
  return 69 + 12 * Math.log2(freq / refFreq);
}

/** MIDI 音符编号转频率 */
export function midiToFrequency(midi: number, refFreq: number = 440): number {
  return refFreq * Math.pow(2, (midi - 69) / 12);
}

/** 频率转音符信息 */
export function frequencyToNote(freq: number, refFreq: number = 440) {
  const midi = frequencyToMidi(freq, refFreq);
  const roundedMidi = Math.round(midi);
  const cents = Math.round((midi - roundedMidi) * 100);
  const octave = Math.floor(roundedMidi / 12) - 1;
  const noteIndex = ((roundedMidi % 12) + 12) % 12;

  return {
    name: `${NOTE_NAMES[noteIndex]}${octave}`,
    letter: NOTE_NAMES[noteIndex],
    midi: roundedMidi,
    cents,
    octave,
    noteIndex,
    standardFreq: midiToFrequency(roundedMidi, refFreq),
  };
}

/** 音名转 MIDI 编号 (如 "C4" → 60, "A4" → 69) */
export function noteNameToMidi(noteName: string): number {
  const match = noteName.match(/^([A-G])(#|b)?(\d)$/);
  if (!match) return -1;

  const [, letter, accidental, octaveStr] = match;
  const octave = parseInt(octaveStr, 10);
  let noteIndex = NOTE_NAMES.indexOf(letter);

  if (accidental === '#') noteIndex += 1;
  if (accidental === 'b') noteIndex -= 1;

  return (octave + 1) * 12 + noteIndex;
}

/** 音名转频率 */
export function noteNameToFrequency(noteName: string, refFreq: number = 440): number {
  const midi = noteNameToMidi(noteName);
  if (midi < 0) return 0;
  return midiToFrequency(midi, refFreq);
}

/** 音符编号转简谱数字 (0-11 → 1-7 with accidental) */
export function noteIndexToJianpu(noteIndex: number): { number: number; accidental: string } {
  const map: Record<number, { number: number; accidental: string }> = {
    0: { number: 1, accidental: '' },   // C
    1: { number: 1, accidental: '#' },  // C#
    2: { number: 2, accidental: '' },   // D
    3: { number: 2, accidental: '#' },  // D#
    4: { number: 3, accidental: '' },   // E
    5: { number: 4, accidental: '' },   // F
    6: { number: 4, accidental: '#' },  // F#
    7: { number: 5, accidental: '' },   // G
    8: { number: 5, accidental: '#' },  // G#
    9: { number: 6, accidental: '' },   // A
    10: { number: 6, accidental: '#' }, // A#
    11: { number: 7, accidental: '' },  // B
  };
  return map[noteIndex] ?? { number: 0, accidental: '' };
}

/**
 * 电脑键盘映射到钢琴键
 * 返回对应的音名，如 "C4", "D#4" 等
 */
export const KEYBOARD_MAP: Record<string, string> = {
  // 低八度 (C3-B3)
  'z': 'C3', 's': 'C#3', 'x': 'D3', 'd': 'D#3', 'c': 'E3',
  'v': 'F3', 'g': 'F#3', 'b': 'G3', 'h': 'G#3', 'n': 'A3',
  'j': 'A#3', 'm': 'B3',
  // 中央八度 (C4-B4)
  'q': 'C4', '2': 'C#4', 'w': 'D4', '3': 'D#4', 'e': 'E4',
  'r': 'F4', '5': 'F#4', 't': 'G4', '6': 'G#4', 'y': 'A4',
  '7': 'A#4', 'u': 'B4',
  // 高八度 (C5-B5)
  'i': 'C5', '9': 'C#5', 'o': 'D5', '0': 'D#5', 'p': 'E5',
};
