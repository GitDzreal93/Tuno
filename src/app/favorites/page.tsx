'use client';

import { useEffect } from 'react';
import { Heart, Trash2, ExternalLink, BookOpen } from 'lucide-react';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useFavoritesStore } from '@/store/favoritesStore';

export default function FavoritesPage() {
  const { items, loadFromStorage, removeFavorite } = useFavoritesStore();

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Heart size={28} className="text-red-500" />
          我的收藏
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          已收藏 {items.length} 首曲谱
        </p>
      </div>

      {items.length === 0 ? (
        <Card className="text-center py-16 border-dashed">
          <BookOpen size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-gray-400 dark:text-gray-500 mb-2">暂无收藏</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mb-4">
            在搜索页面找到喜欢的曲谱，点击 ❤️ 收藏
          </p>
          <Link href="/search">
            <Button variant="secondary">去搜简谱</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="flex items-start gap-4 !p-4">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-lg truncate">{item.searchResult.title}</h3>
                {item.searchResult.artist && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {item.searchResult.artist}
                  </p>
                )}
                <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                  <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
                    {item.searchResult.sourceName}
                  </span>
                  <span>收藏于 {formatDate(item.savedAt)}</span>
                  {item.searchResult.sourceUrl && !item.searchResult.sourceUrl.startsWith('#') && (
                    <a
                      href={item.searchResult.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 hover:text-indigo-500 transition-colors"
                    >
                      <ExternalLink size={12} />
                      查看原文
                    </a>
                  )}
                </div>
              </div>

              <button
                onClick={() => removeFavorite(item.id)}
                className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950 transition-colors cursor-pointer"
                title="取消收藏"
              >
                <Trash2 size={18} />
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
