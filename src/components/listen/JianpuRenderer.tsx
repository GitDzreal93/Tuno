'use client';

import { useRef, useEffect, useCallback } from 'react';
import type { Sheet, Note } from '@/types';
import { isNote } from '@/types';

interface JianpuRendererProps {
  sheet: Sheet;
  height?: number;
}

/**
 * 简谱渲染器
 * 将 Sheet 数据渲染为简谱（数字记谱法）
 */
export default function JianpuRenderer({ sheet, height = 300 }: JianpuRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    const padding = 20;
    const lineHeight = 60;
    const noteWidth = 32;
    const fontSize = 22;

    // 背景
    ctx.fillStyle = 'rgba(255, 255, 255, 0)';
    ctx.clearRect(0, 0, W, rect.height);

    // 获取当前主题颜色
    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#e5e7eb' : '#1f2937';
    const secondaryColor = isDark ? '#9ca3af' : '#6b7280';
    const accentColor = isDark ? '#818cf8' : '#4f46e5';
    const barlineColor = isDark ? '#4b5563' : '#d1d5db';

    // 绘制谱头
    let y = padding + 24;
    ctx.font = `bold 16px system-ui, sans-serif`;
    ctx.fillStyle = accentColor;
    ctx.textAlign = 'left';
    ctx.fillText(`1 = ${sheet.key}`, padding, y);

    ctx.font = `14px system-ui, sans-serif`;
    ctx.fillStyle = secondaryColor;
    ctx.fillText(
      `${sheet.timeSignature.numerator}/${sheet.timeSignature.denominator}  ♩= ${sheet.bpm}`,
      padding + 80,
      y
    );

    // 标题
    ctx.font = `bold 18px system-ui, sans-serif`;
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.fillText(sheet.title, W / 2, y);

    y += lineHeight * 0.6;

    // 绘制音符
    let x = padding;
    const maxX = W - padding;

    for (let mi = 0; mi < sheet.measures.length; mi++) {
      const measure = sheet.measures[mi];

      // 小节线
      if (mi > 0) {
        ctx.strokeStyle = barlineColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y - 18);
        ctx.lineTo(x, y + 12);
        ctx.stroke();
        x += 8;
      }

      for (const element of measure.elements) {
        // 换行检查
        if (x + noteWidth > maxX) {
          x = padding;
          y += lineHeight;
        }

        if (isNote(element)) {
          drawNote(ctx, element, x, y, textColor, secondaryColor, accentColor);
        } else {
          // 休止符
          ctx.font = `${fontSize}px system-ui, sans-serif`;
          ctx.fillStyle = secondaryColor;
          ctx.textAlign = 'center';
          ctx.fillText('0', x + noteWidth / 2, y);

          drawDurationMarks(ctx, element.duration, element.dotted, x, y, noteWidth, secondaryColor);
        }

        x += noteWidth;
      }
    }

    // 终止线
    ctx.strokeStyle = barlineColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 18);
    ctx.lineTo(x + 4, y + 12);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 9, y - 18);
    ctx.lineTo(x + 9, y + 12);
    ctx.stroke();
  }, [sheet]);

  useEffect(() => {
    draw();
    // 监听主题切换
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700"
      style={{ height }}
    />
  );
}

/** 绘制单个音符 */
function drawNote(
  ctx: CanvasRenderingContext2D,
  note: Note,
  x: number,
  y: number,
  textColor: string,
  secondaryColor: string,
  accentColor: string,
) {
  const noteWidth = 32;
  const fontSize = 22;
  const cx = x + noteWidth / 2;

  // 升降号
  if (note.accidental) {
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = accentColor;
    ctx.textAlign = 'center';
    ctx.fillText(note.accidental === '#' ? '♯' : '♭', cx, y - 16);
  }

  // 数字
  ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.fillText(String(note.jianpuNumber), cx, y);

  // 八度标记（圆点）
  const dotSize = 3;
  if (note.octave >= 5) {
    // 高八度：上方加点
    const dots = note.octave - 4;
    for (let d = 0; d < dots; d++) {
      ctx.beginPath();
      ctx.arc(cx, y - 20 - d * 8, dotSize, 0, Math.PI * 2);
      ctx.fillStyle = textColor;
      ctx.fill();
    }
  } else if (note.octave <= 3) {
    // 低八度：下方加点
    const dots = 4 - note.octave;
    for (let d = 0; d < dots; d++) {
      ctx.beginPath();
      ctx.arc(cx, y + 14 + d * 8, dotSize, 0, Math.PI * 2);
      ctx.fillStyle = textColor;
      ctx.fill();
    }
  }

  // 时值标记
  drawDurationMarks(ctx, note.duration, note.dotted, x, y, noteWidth, secondaryColor);
}

/** 绘制时值标记（下划线表示减时，横线表示增时） */
function drawDurationMarks(
  ctx: CanvasRenderingContext2D,
  duration: string,
  dotted: boolean,
  x: number,
  y: number,
  noteWidth: number,
  color: string,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;

  const cx = x + noteWidth / 2;
  const halfW = noteWidth * 0.35;

  // 下划线数量
  const underlineCount =
    duration === 'eighth' ? 1 :
    duration === 'sixteenth' ? 2 : 0;

  for (let i = 0; i < underlineCount; i++) {
    const ly = y + 6 + i * 4;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, ly);
    ctx.lineTo(cx + halfW, ly);
    ctx.stroke();
  }

  // 增时横线 (half = 一条, whole = 三条)
  if (duration === 'half' || duration === 'whole') {
    const dashCount = duration === 'whole' ? 3 : 1;
    for (let i = 0; i < dashCount; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + halfW + 4 + i * 12, y - 4);
      ctx.lineTo(cx + halfW + 14 + i * 12, y - 4);
      ctx.stroke();
    }
  }

  // 附点
  if (dotted) {
    ctx.beginPath();
    ctx.arc(cx + halfW + 6, y - 2, 2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}
