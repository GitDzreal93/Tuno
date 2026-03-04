'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { AudioEngine } from '@/lib/audio/AudioEngine';

interface UseMicrophoneReturn {
  isActive: boolean;
  error: string | null;
  analyserNode: AnalyserNode | null;
  start: () => Promise<void>;
  stop: () => void;
}

/** 麦克风接入 Hook */
export function useMicrophone(): UseMicrophoneReturn {
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const start = useCallback(async () => {
    try {
      setError(null);
      const engine = AudioEngine.getInstance();
      const analyser = await engine.connectMicrophone();
      analyserRef.current = analyser;
      setIsActive(true);
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? '麦克风权限被拒绝，请在浏览器设置中允许访问麦克风'
          : '无法启用麦克风，请检查设备连接';
      setError(msg);
      setIsActive(false);
    }
  }, []);

  const stop = useCallback(() => {
    const engine = AudioEngine.getInstance();
    engine.disconnectMicrophone();
    analyserRef.current = null;
    setIsActive(false);
  }, []);

  // 组件卸载时自动停止
  useEffect(() => {
    return () => {
      if (analyserRef.current) {
        const engine = AudioEngine.getInstance();
        engine.disconnectMicrophone();
      }
    };
  }, []);

  return { isActive, error, analyserNode: analyserRef.current, start, stop };
}
