'use client';

import { useRef, useEffect, useCallback } from 'react';
import type { Song, SongNote } from '@/types';

/** 音符在钢琴键盘上的水平位置映射 */
function noteToX(note: string, startOctave: number): number {
  const whiteNotes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const match = note.match(/^([A-G])(#|b)?(\d)$/);
  if (!match) return -1;

  const [, letter, accidental, octStr] = match;
  const octave = parseInt(octStr, 10);
  const whiteIndex = whiteNotes.indexOf(letter);
  const octOffset = (octave - startOctave) * 7;
  const keyWidth = 48;

  if (accidental === '#') {
    // 黑键偏移
    const blackOffsets: Record<string, number> = {
      'C': 0.65, 'D': 1.75, 'F': 3.6, 'G': 4.65, 'A': 5.75,
    };
    const offset = blackOffsets[letter];
    if (offset !== undefined) {
      return (octOffset + offset) * keyWidth + 16; // 黑键中心
    }
  }

  // 白键中心
  return (octOffset + whiteIndex) * keyWidth + keyWidth / 2;
}

function isBlackNote(note: string): boolean {
  return note.includes('#') || note.includes('b');
}

interface FallingNote {
  note: string;
  startBeat: number;
  beats: number;
  x: number;
  isBlack: boolean;
}

interface WaterfallViewProps {
  song: Song;
  currentBeat: number;
  isPlaying: boolean;
  hitNotes: Set<number>;
  missedNotes: Set<number>;
  startOctave?: number;
}

export default function WaterfallView({
  song,
  currentBeat,
  isPlaying,
  hitNotes,
  missedNotes,
  startOctave = 3,
}: WaterfallViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);

  // 预计算音符位置
  const fallingNotes = useRef<FallingNote[]>([]);

  useEffect(() => {
    let beat = 0;
    fallingNotes.current = song.notes.map((n: SongNote) => {
      const fn: FallingNote = {
        note: n.note,
        startBeat: beat,
        beats: n.beats,
        x: noteToX(n.note, startOctave),
        isBlack: isBlackNote(n.note),
      };
      beat += n.beats;
      return fn;
    });
  }, [song, startOctave]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;
    const pxPerBeat = 60; // 每拍60px高度
    const hitLine = H - 10; // 触发线位置

    // 清空
    ctx.clearRect(0, 0, W, H);

    // 绘制触发线
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(0, hitLine);
    ctx.lineTo(W, hitLine);
    ctx.stroke();
    ctx.setLineDash([]);

    // 绘制音符块
    fallingNotes.current.forEach((fn, idx) => {
      const relBeat = fn.startBeat - currentBeat;
      const y = hitLine - relBeat * pxPerBeat;
      const noteH = fn.beats * pxPerBeat;
      const noteW = fn.isBlack ? 28 : 38;
      const x = fn.x - noteW / 2;

      // 仅绘制可见范围内的音符
      if (y + noteH < 0 || y > H + 20) return;

      // 颜色
      let fillColor: string;
      if (hitNotes.has(idx)) {
        fillColor = 'rgba(34, 197, 94, 0.85)'; // 绿色-命中
      } else if (missedNotes.has(idx)) {
        fillColor = 'rgba(239, 68, 68, 0.7)'; // 红色-未命中
      } else {
        fillColor = fn.isBlack
          ? 'rgba(99, 102, 241, 0.9)'
          : 'rgba(129, 140, 248, 0.8)';
      }

      // 圆角矩形
      const r = 4;
      ctx.beginPath();
      ctx.roundRect(x, y - noteH, noteW, noteH, r);
      ctx.fillStyle = fillColor;
      ctx.fill();

      // 音名标签
      if (noteH > 18) {
        ctx.fillStyle = '#fff';
        ctx.font = '11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(fn.note, fn.x, y - noteH / 2 + 4);
      }
    });

    if (isPlaying) {
      animFrameRef.current = requestAnimationFrame(draw);
    }
  }, [currentBeat, isPlaying, hitNotes, missedNotes]);

  useEffect(() => {
    draw();
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700"
      style={{ height: 240 }}
    />
  );
}
