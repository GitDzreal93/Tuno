'use client';

import { useCallback, useEffect, useRef } from 'react';
import PianoKey from './PianoKey';
import { KEYBOARD_MAP, noteNameToFrequency } from '@/utils/music';

/** 生成钢琴键盘数据 (从 startOctave 到 endOctave) */
function generateKeys(startOctave: number, endOctave: number) {
  const whiteNotes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const blackNotes: Record<string, string> = {
    'C': 'C#', 'D': 'D#', 'F': 'F#', 'G': 'G#', 'A': 'A#',
  };
  // 黑键相对白键的偏移位置
  const blackOffsets: Record<string, number> = {
    'C#': 0.65, 'D#': 1.75, 'F#': 3.6, 'G#': 4.65, 'A#': 5.75,
  };

  const whites: { note: string; index: number }[] = [];
  const blacks: { note: string; leftOffset: number }[] = [];

  for (let oct = startOctave; oct <= endOctave; oct++) {
    const octOffset = (oct - startOctave) * 7;

    for (let i = 0; i < whiteNotes.length; i++) {
      const noteName = `${whiteNotes[i]}${oct}`;
      whites.push({ note: noteName, index: octOffset + i });

      const blackNote = blackNotes[whiteNotes[i]];
      if (blackNote) {
        const fullBlackNote = `${blackNote}${oct}`;
        const leftPx = (octOffset + blackOffsets[blackNote]) * 48; // 48px = white key width
        blacks.push({ note: fullBlackNote, leftOffset: leftPx });
      }
    }
  }

  return { whites, blacks };
}

// 反转键盘映射：note → key
const NOTE_TO_KEY: Record<string, string> = {};
for (const [key, note] of Object.entries(KEYBOARD_MAP)) {
  NOTE_TO_KEY[note] = key;
}

interface PianoKeyboardProps {
  startOctave?: number;
  endOctave?: number;
  activeNotes: Set<string>;
  onNoteOn: (note: string) => void;
  onNoteOff: (note: string) => void;
}

export default function PianoKeyboard({
  startOctave = 3,
  endOctave = 5,
  activeNotes,
  onNoteOn,
  onNoteOff,
}: PianoKeyboardProps) {
  const { whites, blacks } = generateKeys(startOctave, endOctave);
  const pressedKeysRef = useRef<Set<string>>(new Set());

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      const note = KEYBOARD_MAP[key];
      if (note && !pressedKeysRef.current.has(key)) {
        pressedKeysRef.current.add(key);
        onNoteOn(note);
      }
    },
    [onNoteOn]
  );

  const handleKeyUp = useCallback(
    (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const note = KEYBOARD_MAP[key];
      if (note) {
        pressedKeysRef.current.delete(key);
        onNoteOff(note);
      }
    },
    [onNoteOff]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  const totalWidth = whites.length * 48;

  return (
    <div className="overflow-x-auto pb-2">
      <div className="relative mx-auto" style={{ width: totalWidth, minWidth: totalWidth }}>
        {/* 白键 */}
        <div className="flex">
          {whites.map(({ note }) => (
            <PianoKey
              key={note}
              note={note}
              isBlack={false}
              isActive={activeNotes.has(note)}
              keyboardShortcut={NOTE_TO_KEY[note]}
              onNoteOn={onNoteOn}
              onNoteOff={onNoteOff}
            />
          ))}
        </div>

        {/* 黑键 */}
        {blacks.map(({ note, leftOffset }) => (
          <div
            key={note}
            className="absolute top-0"
            style={{ left: leftOffset }}
          >
            <PianoKey
              note={note}
              isBlack={true}
              isActive={activeNotes.has(note)}
              keyboardShortcut={NOTE_TO_KEY[note]}
              onNoteOn={onNoteOn}
              onNoteOff={onNoteOff}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export { noteNameToFrequency };
