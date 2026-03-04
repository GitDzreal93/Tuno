'use client';

import { useRef, useEffect, useCallback } from 'react';

interface WaveformDisplayProps {
  /** 原始音频数据（PCM Float32） */
  audioBuffer?: AudioBuffer | null;
  /** 实时波形数据（来自 AnalyserNode） */
  liveData?: Float32Array | null;
  /** 当前播放/录制进度 (0-1) */
  progress?: number;
  /** 高度 */
  height?: number;
  /** 是否正在录制 */
  isRecording?: boolean;
}

export default function WaveformDisplay({
  audioBuffer,
  liveData,
  progress = 0,
  height = 120,
  isRecording = false,
}: WaveformDisplayProps) {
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
    const H = rect.height;
    const midY = H / 2;

    // 背景
    ctx.clearRect(0, 0, W, H);

    // 中线
    ctx.strokeStyle = 'rgba(156, 163, 175, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(W, midY);
    ctx.stroke();

    // 选择数据源
    let data: Float32Array | null = null;

    if (liveData && liveData.length > 0) {
      data = liveData;
    } else if (audioBuffer) {
      data = audioBuffer.getChannelData(0);
    }

    if (!data || data.length === 0) {
      // 没有数据时绘制占位
      ctx.fillStyle = 'rgba(156, 163, 175, 0.3)';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(isRecording ? '正在录音...' : '等待音频数据', W / 2, midY + 5);
      return;
    }

    // 采样绘制
    const step = Math.max(1, Math.floor(data.length / W));
    const amp = H / 2 * 0.85;

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isRecording
      ? 'rgba(239, 68, 68, 0.8)'   // 录制中红色
      : 'rgba(99, 102, 241, 0.8)'; // 默认靛蓝

    ctx.beginPath();
    for (let i = 0; i < W; i++) {
      const dataIdx = Math.floor(i * step);
      const val = data[dataIdx] || 0;
      const y = midY + val * amp;

      if (i === 0) ctx.moveTo(i, y);
      else ctx.lineTo(i, y);
    }
    ctx.stroke();

    // 进度指示器
    if (progress > 0 && progress <= 1) {
      const px = progress * W;
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();

      // 已播放区域半透明
      ctx.fillStyle = 'rgba(99, 102, 241, 0.08)';
      ctx.fillRect(0, 0, px, H);
    }
  }, [audioBuffer, liveData, progress, isRecording]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700"
      style={{ height }}
    />
  );
}
