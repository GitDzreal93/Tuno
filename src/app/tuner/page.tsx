'use client';

import { useCallback } from 'react';
import { Gauge, Mic, MicOff, AlertCircle } from 'lucide-react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Slider from '@/components/ui/Slider';
import { useMicrophone } from '@/hooks/useMicrophone';
import { usePitchDetection } from '@/hooks/usePitchDetection';
import { useTunerStore } from '@/store/tunerStore';

export default function TunerPage() {
  const {
    isActive,
    referenceFrequency,
    accuracyThreshold,
    currentPitch,
    setActive,
    setReferenceFrequency,
    updatePitch,
  } = useTunerStore();

  const {
    isActive: micActive,
    error: micError,
    analyserNode,
    start: startMic,
    stop: stopMic,
  } = useMicrophone();

  usePitchDetection({
    analyserNode,
    isActive: micActive,
    referenceFrequency,
    onPitch: updatePitch,
  });

  const handleStart = useCallback(async () => {
    await startMic();
    setActive(true);
  }, [startMic, setActive]);

  const handleStop = useCallback(() => {
    stopMic();
    setActive(false);
    updatePitch(null);
  }, [stopMic, setActive, updatePitch]);

  // 计算偏差指示器位置 (0-100%，50% 为中间)
  const centsOffset = currentPitch?.cents ?? 0;
  const indicatorPercent = Math.max(5, Math.min(95, 50 + centsOffset));

  // 判断是否准确
  const isAccurate = currentPitch ? Math.abs(currentPitch.cents) <= accuracyThreshold : false;
  const statusColor = !currentPitch
    ? 'text-gray-400'
    : isAccurate
      ? 'text-emerald-600'
      : Math.abs(centsOffset) <= 15
        ? 'text-yellow-500'
        : 'text-red-500';

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Gauge size={28} className="text-emerald-600" />
          调音器
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          实时检测音高频率，精准显示偏差
        </p>
      </div>

      {/* 错误提示 */}
      {micError && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-sm">
          <AlertCircle size={18} />
          {micError}
        </div>
      )}

      {/* 调音器主界面 */}
      <Card className="text-center mb-6">
        {!isActive ? (
          <div className="py-12">
            <div className="inline-flex p-6 rounded-full bg-emerald-50 dark:bg-emerald-950 mb-4">
              <Mic size={48} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              点击开始，对着麦克风弹奏琴键
            </p>
            <Button
              size="lg"
              onClick={handleStart}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <Mic size={20} />
              开始调音
            </Button>
          </div>
        ) : (
          <div className="py-8">
            {/* 音名显示 */}
            <div className={`text-7xl font-bold mb-2 transition-colors ${statusColor}`}>
              {currentPitch ? currentPitch.noteName : '--'}
            </div>

            {/* 频率显示 */}
            <div className="text-lg text-gray-500 dark:text-gray-400 mb-6">
              {currentPitch
                ? `${currentPitch.frequency} Hz (标准: ${currentPitch.standardFrequency} Hz)`
                : '等待声音输入...'}
            </div>

            {/* 偏差指示器 */}
            <div className="relative h-4 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto max-w-sm mb-2 overflow-hidden">
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-gray-400 dark:bg-gray-500 -translate-x-1/2" />
              {/* 准确范围标记 */}
              <div
                className="absolute top-0 bottom-0 bg-emerald-200 dark:bg-emerald-800 opacity-40"
                style={{
                  left: `${50 - accuracyThreshold}%`,
                  width: `${accuracyThreshold * 2}%`,
                }}
              />
              {/* 指示球 */}
              <div
                className={`absolute top-1/2 w-4 h-4 rounded-full -translate-y-1/2 -translate-x-1/2 transition-all duration-100 shadow-md ${
                  isAccurate ? 'bg-emerald-500' : 'bg-orange-500'
                }`}
                style={{ left: `${indicatorPercent}%` }}
              />
            </div>

            <div className="flex justify-between text-xs text-gray-400 max-w-sm mx-auto mb-6">
              <span>偏低 -50¢</span>
              <span className="text-emerald-600 font-medium">准确</span>
              <span>偏高 +50¢</span>
            </div>

            {/* 偏差数值 */}
            <div className={`text-2xl font-semibold mb-6 ${statusColor}`}>
              {currentPitch
                ? `${centsOffset > 0 ? '+' : ''}${centsOffset} cents`
                : '-- cents'}
            </div>

            {currentPitch && isAccurate && (
              <div className="text-emerald-600 font-medium mb-4">✓ 音准！</div>
            )}

            <Button variant="danger" onClick={handleStop}>
              <MicOff size={18} />
              停止
            </Button>
          </div>
        )}
      </Card>

      {/* 设置 */}
      <Card>
        <h3 className="font-semibold mb-4">调音设置</h3>
        <div className="space-y-4">
          <Slider
            label="基准频率 (A4)"
            value={referenceFrequency}
            min={430}
            max={450}
            step={1}
            suffix=" Hz"
            onChange={(e) => setReferenceFrequency(Number(e.target.value))}
          />
          <Slider
            label="准确阈值"
            value={accuracyThreshold}
            min={1}
            max={15}
            step={1}
            suffix=" cents"
            onChange={(e) => useTunerStore.getState().setAccuracyThreshold(Number(e.target.value))}
          />
        </div>
      </Card>
    </div>
  );
}
