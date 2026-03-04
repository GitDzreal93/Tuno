'use client';

import { Trophy, Target, Music } from 'lucide-react';

interface ScoreDisplayProps {
  totalNotes: number;
  hitCount: number;
  missCount: number;
  isComplete: boolean;
}

export default function ScoreDisplay({
  totalNotes,
  hitCount,
  missCount,
  isComplete,
}: ScoreDisplayProps) {
  const played = hitCount + missCount;
  const accuracy = played > 0 ? Math.round((hitCount / played) * 100) : 0;

  const getGrade = (acc: number) => {
    if (acc >= 95) return { label: 'S', color: 'text-yellow-500' };
    if (acc >= 85) return { label: 'A', color: 'text-emerald-500' };
    if (acc >= 70) return { label: 'B', color: 'text-blue-500' };
    if (acc >= 50) return { label: 'C', color: 'text-orange-500' };
    return { label: 'D', color: 'text-red-500' };
  };

  const grade = getGrade(accuracy);

  return (
    <div className="flex items-center gap-6 text-sm">
      {/* 正确率 */}
      <div className="flex items-center gap-1.5">
        <Target size={16} className="text-indigo-500" />
        <span className="text-gray-500 dark:text-gray-400">正确率</span>
        <span className="font-semibold">{accuracy}%</span>
      </div>

      {/* 命中/总数 */}
      <div className="flex items-center gap-1.5">
        <Music size={16} className="text-emerald-500" />
        <span className="text-gray-500 dark:text-gray-400">命中</span>
        <span className="font-semibold text-emerald-600">{hitCount}</span>
        <span className="text-gray-400">/</span>
        <span>{totalNotes}</span>
      </div>

      {/* 评级 */}
      {isComplete && (
        <div className="flex items-center gap-1.5">
          <Trophy size={16} className="text-yellow-500" />
          <span className="text-gray-500 dark:text-gray-400">评级</span>
          <span className={`text-2xl font-bold ${grade.color}`}>{grade.label}</span>
        </div>
      )}
    </div>
  );
}
