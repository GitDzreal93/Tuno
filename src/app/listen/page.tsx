'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Music, Mic, MicOff, Upload, Square, Loader2, Download, AlertCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import WaveformDisplay from '@/components/listen/WaveformDisplay';
import JianpuRenderer from '@/components/listen/JianpuRenderer';
import { AudioEngine } from '@/lib/audio/AudioEngine';
import { Recorder } from '@/lib/audio/Recorder';
import { TranscriptionEngine } from '@/lib/transcription/TranscriptionEngine';
import type { Sheet } from '@/types';

type InputMode = 'mic' | 'file';
type Status = 'idle' | 'recording' | 'processing' | 'done' | 'error';

export default function ListenPage() {
  const [inputMode, setInputMode] = useState<InputMode>('mic');
  const [status, setStatus] = useState<Status>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [liveData, setLiveData] = useState<Float32Array | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);

  const recorderRef = useRef<Recorder | null>(null);
  const liveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 清理定时器
  const cleanupTimers = useCallback(() => {
    if (liveTimerRef.current) {
      clearInterval(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
  }, []);

  // ===== 麦克风录入 =====
  const startRecording = useCallback(async () => {
    try {
      setErrorMsg(null);
      setSheet(null);
      setAudioBuffer(null);
      setRecordingTime(0);

      // 初始化音频引擎获取 analyser
      const engine = AudioEngine.getInstance();
      const analyser = await engine.connectMicrophone();
      analyserRef.current = analyser;

      // 录音器
      const recorder = new Recorder();
      await recorder.prepare();
      recorder.start();
      recorderRef.current = recorder;

      setStatus('recording');

      // 实时波形
      const buffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      liveTimerRef.current = setInterval(() => {
        analyser.getFloatTimeDomainData(buffer);
        setLiveData(new Float32Array(buffer));
      }, 50);

      // 录音计时
      const startTs = Date.now();
      recTimerRef.current = setInterval(() => {
        setRecordingTime(Math.floor((Date.now() - startTs) / 1000));
      }, 1000);
    } catch (err) {
      setStatus('error');
      setErrorMsg(
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? '麦克风权限被拒绝，请允许访问麦克风'
          : '无法启动录音，请检查麦克风连接'
      );
    }
  }, []);

  const stopRecording = useCallback(async () => {
    cleanupTimers();
    setLiveData(null);

    if (!recorderRef.current) return;

    try {
      const blob = await recorderRef.current.stop();
      recorderRef.current.dispose();
      recorderRef.current = null;

      // 断开麦克风
      AudioEngine.getInstance().disconnectMicrophone();
      analyserRef.current = null;

      // 解码音频
      setStatus('processing');
      const arrayBuf = await blob.arrayBuffer();
      const ctx = await AudioEngine.getInstance().init();
      const decoded = await ctx.decodeAudioData(arrayBuf);
      setAudioBuffer(decoded);

      // 转谱
      await processAudio(decoded);
    } catch (err) {
      setStatus('error');
      setErrorMsg('录音处理失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  }, [cleanupTimers]);

  // ===== 文件上传 =====
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setSheet(null);
    setLiveData(null);

    try {
      setStatus('processing');
      const arrayBuf = await file.arrayBuffer();
      const engine = AudioEngine.getInstance();
      const audioCtx = await engine.init();
      const decoded = await audioCtx.decodeAudioData(arrayBuf);
      setAudioBuffer(decoded);

      await processAudio(decoded);
    } catch (err) {
      setStatus('error');
      setErrorMsg('文件解析失败，请确认为有效的音频文件 (' + (err instanceof Error ? err.message : '') + ')');
    }

    // 清除 input 以允许重复上传同一文件
    e.target.value = '';
  }, []);

  // ===== 转谱处理 =====
  const processAudio = async (buffer: AudioBuffer) => {
    try {
      const engine = new TranscriptionEngine(buffer.sampleRate);
      const result = await engine.transcribe(buffer);
      setSheet(result);
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setErrorMsg('音频分析失败: ' + (err instanceof Error ? err.message : ''));
    }
  };

  // 组件卸载清理
  useEffect(() => {
    return () => {
      cleanupTimers();
      recorderRef.current?.dispose();
      if (analyserRef.current) {
        AudioEngine.getInstance().disconnectMicrophone();
      }
    };
  }, [cleanupTimers]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Music size={28} className="text-violet-600" />
          听歌识谱
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          通过麦克风录入或上传音频文件，自动识别旋律生成简谱
        </p>
      </div>

      {/* 错误提示 */}
      {errorMsg && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-sm">
          <AlertCircle size={18} />
          {errorMsg}
        </div>
      )}

      {/* 输入模式选择 */}
      <div className="flex gap-2 mb-6">
        <Button
          variant={inputMode === 'mic' ? 'primary' : 'secondary'}
          onClick={() => setInputMode('mic')}
        >
          <Mic size={18} />
          麦克风录入
        </Button>
        <Button
          variant={inputMode === 'file' ? 'primary' : 'secondary'}
          onClick={() => setInputMode('file')}
        >
          <Upload size={18} />
          上传文件
        </Button>
      </div>

      {/* 输入区域 */}
      <Card className="mb-6">
        {inputMode === 'mic' ? (
          <div className="text-center py-8">
            {status === 'idle' || status === 'done' || status === 'error' ? (
              <>
                <div className="inline-flex p-6 rounded-full bg-violet-50 dark:bg-violet-950 mb-4">
                  <Mic size={48} className="text-violet-600 dark:text-violet-400" />
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  点击开始录音，对着麦克风弹奏或哼唱
                </p>
                <Button onClick={startRecording}>
                  <Mic size={18} />
                  开始录音
                </Button>
              </>
            ) : status === 'recording' ? (
              <>
                {/* 录音中动画 */}
                <div className="inline-flex p-6 rounded-full bg-red-50 dark:bg-red-950 mb-4 relative">
                  <Mic size={48} className="text-red-500 animate-pulse" />
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-ping" />
                </div>
                <p className="text-red-500 font-medium mb-1">正在录音...</p>
                <p className="text-gray-400 text-sm mb-4">{formatTime(recordingTime)}</p>
                <Button variant="danger" onClick={stopRecording}>
                  <Square size={18} />
                  停止录音
                </Button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Loader2 size={36} className="text-violet-500 animate-spin" />
                <p className="text-gray-500">正在分析音频，请稍候...</p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="inline-flex p-6 rounded-full bg-blue-50 dark:bg-blue-950 mb-4">
              <Upload size={48} className="text-blue-500" />
            </div>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              支持 MP3、WAV、OGG、AAC 等常见格式
            </p>
            <label className="cursor-pointer">
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={handleFileUpload}
              />
              <span className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">
                <Upload size={18} />
                选择音频文件
              </span>
            </label>
            {status === 'processing' && (
              <div className="flex items-center justify-center gap-2 mt-4">
                <Loader2 size={20} className="text-violet-500 animate-spin" />
                <span className="text-gray-500">正在分析...</span>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* 波形显示 */}
      {(status === 'recording' || audioBuffer) && (
        <div className="mb-6">
          <h3 className="font-semibold mb-2 text-sm text-gray-500 dark:text-gray-400">波形预览</h3>
          <WaveformDisplay
            audioBuffer={audioBuffer}
            liveData={liveData}
            isRecording={status === 'recording'}
            height={100}
          />
        </div>
      )}

      {/* 识别结果 */}
      {sheet && (
        <Card className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">识别结果 — 简谱</h3>
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <span>BPM: {sheet.bpm}</span>
              <span>·</span>
              <span>{sheet.measures.length} 小节</span>
              <span>·</span>
              <span>{sheet.measures.reduce((s, m) => s + m.elements.length, 0)} 音符</span>
            </div>
          </div>
          <JianpuRenderer sheet={sheet} height={280} />
          <div className="mt-4 flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const data = JSON.stringify(sheet, null, 2);
                const blob = new Blob([data], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${sheet.title || 'sheet'}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download size={16} />
              导出 JSON
            </Button>
          </div>
        </Card>
      )}

      {/* 空状态 */}
      {!sheet && status !== 'recording' && status !== 'processing' && !audioBuffer && (
        <Card className="border-dashed">
          <div className="text-center py-8 text-gray-400 dark:text-gray-500">
            识别结果将在这里展示
          </div>
        </Card>
      )}
    </div>
  );
}
