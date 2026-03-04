'use client';

import { memo } from 'react';

interface PianoKeyProps {
  note: string;
  isBlack: boolean;
  isActive: boolean;
  keyboardShortcut?: string;
  onNoteOn: (note: string) => void;
  onNoteOff: (note: string) => void;
}

const PianoKey = memo(function PianoKey({
  note,
  isBlack,
  isActive,
  keyboardShortcut,
  onNoteOn,
  onNoteOff,
}: PianoKeyProps) {
  const baseClass = isBlack
    ? `absolute z-10 w-8 h-28 rounded-b-md border border-gray-900 cursor-pointer select-none transition-colors duration-75
       ${isActive ? 'bg-indigo-600' : 'bg-gray-900 dark:bg-gray-800 hover:bg-gray-700'}`
    : `relative w-12 h-44 rounded-b-lg border border-gray-300 dark:border-gray-600 cursor-pointer select-none transition-colors duration-75
       ${isActive ? 'bg-indigo-100 dark:bg-indigo-900' : 'bg-white dark:bg-gray-100 hover:bg-gray-50'}`;

  return (
    <div
      className={baseClass}
      onMouseDown={() => onNoteOn(note)}
      onMouseUp={() => onNoteOff(note)}
      onMouseLeave={() => onNoteOff(note)}
      onTouchStart={(e) => { e.preventDefault(); onNoteOn(note); }}
      onTouchEnd={(e) => { e.preventDefault(); onNoteOff(note); }}
      role="button"
      aria-label={note}
    >
      <div className={`absolute bottom-2 left-1/2 -translate-x-1/2 text-center ${isBlack ? 'text-gray-400' : 'text-gray-500'}`}>
        {keyboardShortcut && (
          <div className={`text-[10px] font-mono mb-0.5 ${isBlack ? 'text-gray-500' : 'text-gray-400'}`}>
            {keyboardShortcut.toUpperCase()}
          </div>
        )}
        <div className="text-[10px]">{note}</div>
      </div>
    </div>
  );
});

export default PianoKey;
