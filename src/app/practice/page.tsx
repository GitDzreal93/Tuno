'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Piano, Play, Square, Music2, RotateCcw } from 'lucide-react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Slider from '@/components/ui/Slider';
import PianoKeyboard from '@/components/piano/PianoKeyboard';
import WaterfallView from '@/components/practice/WaterfallView';
import ScoreDisplay from '@/components/practice/ScoreDisplay';
import { PianoSound } from '@/lib/audio/PianoSound';
import { BUILTIN_SONGS } from '@/data/songs';
import type { PracticeMode, Song } from '@/types';

const MODES: { id: PracticeMode; label: string }[] = [
  { id: 'free', label: '自由弹奏' },
  { id: 'follow', label: '跟弹练习' },
];

export default function PracticePage() {
  const [mode, setMode] = useState<PracticeMode>('free');
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [speedRate, setSpeedRate] = useState(1.0);
  const [hitNotes, setHitNotes] = useState<Set<number>>(new Set());
  const [missedNotes, setMissedNotes] = useState<Set<number>>(new Set());
  const [isComplete, setIsComplete] = useState(false);

  const pianoSoundRef = useRef<PianoSound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentBeatRef = useRef(0);

  const getPianoSound = useCallback(async () => {
    if (!pianoSoundRef.current) {
      pianoSoundRef.current = PianoSound.getInstance();
      await pianoSoundRef.current.init();
    }
    return pianoSoundRef.current;
  }, []);

  // 计算曲目总拍数
  const totalBeats = selectedSong
    ? selectedSong.notes.reduce((sum, n) => sum + n.beats, 0)
    : 0;

  // 获取当前需要弹奏的音符索引
  const getCurrentNoteIndex = useCallback(
    (beat: number): number => {
      if (!selectedSong) return -1;
      let accBeat = 0;
      for (let i = 0; i < selectedSong.notes.length; i++) {
        if (beat >= accBeat && beat < accBeat + selectedSong.notes[i].beats) {
          return i;
        }
        accBeat += selectedSong.notes[i].beats;
      }
      return -1;
    },
    [selectedSong]
  );

  const handleNoteOn = useCallback(
    async (note: string) => {
      setActiveNotes((prev) => {
        const next = new Set(prev);
        next.add(note);
        return next;
      });
      const sound = await getPianoSound();
      sound.noteOn(note);

      // 跟弹模式命中判断
      if (mode === 'follow' && isPlaying && selectedSong) {
        const idx = getCurrentNoteIndex(currentBeatRef.current);
        if (idx >= 0 && !hitNotes.has(idx) && !missedNotes.has(idx)) {
          const expected = selectedSong.notes[idx].note;
          if (note === expected) {
            setHitNotes((prev) => {
              const next = new Set(prev);
              next.add(idx);
              return next;
            });
          }
        }
      }
    },
    [getPianoSound, mode, isPlaying, selectedSong, getCurrentNoteIndex, hitNotes, missedNotes]
  );

  const handleNoteOff = useCallback((note: string) => {
    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.delete(note);
      return next;
    });
    pianoSoundRef.current?.noteOff(note);
  }, []);

  // 开始跟弹
  const startPlaying = useCallback(() => {
    if (!selectedSong) return;

    setIsPlaying(true);
    setIsComplete(false);
    setHitNotes(new Set());
    setMissedNotes(new Set());
    setCurrentBeat(0);
    currentBeatRef.current = 0;

    const bpm = selectedSong.bpm * speedRate;
    const intervalMs = (60 / bpm / 10) * 1000; // 每 1/10 拍更新

    timerRef.current = setInterval(() => {
      currentBeatRef.current += 0.1;
      setCurrentBeat(currentBeatRef.current);

      // 检查未命中的音符（已经过了的音符）
      if (selectedSong) {
        let accBeat = 0;
        for (let i = 0; i < selectedSong.notes.length; i++) {
          const noteEnd = accBeat + selectedSong.notes[i].beats;
          if (noteEnd < currentBeatRef.current - 0.5) {
            setHitNotes((hits) => {
              if (!hits.has(i)) {
                setMissedNotes((prev) => {
                  const next = new Set(prev);
                  next.add(i);
                  return next;
                });
              }
              return hits;
            });
          }
          accBeat += selectedSong.notes[i].beats;
        }
      }

      // 曲目结束
      const total = selectedSong.notes.reduce((s, n) => s + n.beats, 0);
      if (currentBeatRef.current >= total + 2) {
        // 多等2拍再结束
        setIsPlaying(false);
        setIsComplete(true);
        if (timerRef.current) clearInterval(timerRef.current);
      }
    }, intervalMs);
  }, [selectedSong, speedRate]);

  // 停止跟弹
  const stopPlaying = useCallback(() => {
    setIsPlaying(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // 重置
  const resetPlaying = useCallback(() => {
    stopPlaying();
    setCurrentBeat(0);
    currentBeatRef.current = 0;
    setHitNotes(new Set());
    setMissedNotes(new Set());
    setIsComplete(false);
  }, [stopPlaying]);

  // 组件卸载清理
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Piano size={28} className="text-amber-600" />
          指法练习
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          虚拟键盘练习，支持电脑键盘（Q-P 高八度 / Z-M 低八度）和鼠标点击
        </p>
      </div>

      {/* 模式选择 */}
      <div className="flex gap-2 mb-6">
        {MODES.map(({ id, label }) => (
          <Button
            key={id}
            variant={mode === id ? 'primary' : 'secondary'}
            onClick={() => {
              setMode(id);
              if (id === 'free') {
                resetPlaying();
                setSelectedSong(null);
              }
            }}
          >
            {id === 'free' ? <Music2 size={18} /> : <Play size={18} />}
            {label}
          </Button>
        ))}
      </div>

      {/* 跟弹模式 */}
      {mode === 'follow' && (
        <>
          {/* 曲目选择 */}
          <Card className="mb-4">
            <h3 className="font-semibold mb-3">选择练习曲目</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {BUILTIN_SONGS.map((song) => (
                <button
                  key={song.id}
                  onClick={() => {
                    setSelectedSong(song);
                    resetPlaying();
                  }}
                  className={`
                    px-4 py-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer text-left
                    ${selectedSong?.id === song.id
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-600'
                      : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950'
                    }
                  `}
                >
                  <div>{song.title}</div>
                  <div className="text-xs text-gray-400 mt-1">
                    {song.difficulty === 'easy' ? '简单' : song.difficulty === 'medium' ? '中等' : '困难'}
                    {' · '}♩={song.bpm}
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* 控制栏 */}
          {selectedSong && (
            <Card className="mb-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex gap-2">
                  {!isPlaying ? (
                    <Button onClick={startPlaying} size="sm">
                      <Play size={16} />
                      开始
                    </Button>
                  ) : (
                    <Button onClick={stopPlaying} size="sm" variant="danger">
                      <Square size={16} />
                      停止
                    </Button>
                  )}
                  <Button onClick={resetPlaying} size="sm" variant="ghost">
                    <RotateCcw size={16} />
                    重置
                  </Button>
                </div>

                <div className="w-40">
                  <Slider
                    label="速度"
                    value={speedRate}
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    suffix="x"
                    onChange={(e) => setSpeedRate(Number(e.target.value))}
                  />
                </div>

                <div className="ml-auto">
                  <ScoreDisplay
                    totalNotes={selectedSong.notes.length}
                    hitCount={hitNotes.size}
                    missCount={missedNotes.size}
                    isComplete={isComplete}
                  />
                </div>
              </div>
            </Card>
          )}

          {/* 瀑布流 */}
          {selectedSong && (
            <div className="mb-4">
              <WaterfallView
                song={selectedSong}
                currentBeat={currentBeat}
                isPlaying={isPlaying}
                hitNotes={hitNotes}
                missedNotes={missedNotes}
                startOctave={3}
              />
            </div>
          )}
        </>
      )}

      {/* 钢琴键盘 */}
      <Card>
        <PianoKeyboard
          startOctave={3}
          endOctave={5}
          activeNotes={activeNotes}
          onNoteOn={handleNoteOn}
          onNoteOff={handleNoteOff}
        />
      </Card>
    </div>
  );
}
