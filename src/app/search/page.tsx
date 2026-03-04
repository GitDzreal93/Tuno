'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  Search, Loader2, Heart, ExternalLink, AlertCircle, Star,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import type { SearchResult, SearchResponse } from '@/types';
import { useFavoritesStore } from '@/store/favoritesStore';

export default function SearchPage() {
  const [keyword, setKeyword] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const { items: favorites, loadFromStorage, addFavorite, removeFavorite, isFavorite } =
    useFavoritesStore();

  // 初始加载收藏
  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const doSearch = useCallback(
    async (kw: string, p: number, append: boolean = false) => {
      if (!kw.trim()) return;
      setIsLoading(true);
      setError(null);

      try {
        const resp = await fetch(
          `/api/search?keyword=${encodeURIComponent(kw.trim())}&page=${p}&pageSize=20`
        );
        if (!resp.ok) {
          const data = await resp.json().catch(() => ({}));
          throw new Error(data.error || `搜索失败 (${resp.status})`);
        }
        const data: SearchResponse = await resp.json();

        setResults((prev) => (append ? [...prev, ...data.results] : data.results));
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(p);
        setHasSearched(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : '搜索失败');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handleSearch = useCallback(() => {
    doSearch(keyword, 1);
  }, [keyword, doSearch]);

  const handleLoadMore = useCallback(() => {
    doSearch(keyword, page + 1, true);
  }, [keyword, page, doSearch]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') handleSearch();
    },
    [handleSearch]
  );

  const difficultyLabel = (d?: string) => {
    if (d === 'easy') return { text: '简单', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300' };
    if (d === 'medium') return { text: '中等', cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300' };
    if (d === 'hard') return { text: '困难', cls: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' };
    return null;
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Search size={28} className="text-violet-600" />
          搜简谱
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          聚合全网简谱资源，输入歌名或歌手即可搜索
        </p>
      </div>

      {/* 搜索栏 */}
      <div className="flex gap-2 mb-6">
        <input
          ref={inputRef}
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入歌名或歌手..."
          className="flex-1 px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
        />
        <Button onClick={handleSearch} disabled={!keyword.trim() || isLoading} size="lg">
          {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
          搜索
        </Button>
      </div>

      {/* 错误 */}
      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-sm">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* 热门推荐 */}
      {!hasSearched && (
        <Card className="mb-6">
          <h3 className="font-semibold mb-3 flex items-center gap-1.5">
            <Star size={16} className="text-amber-500" />
            热门推荐
          </h3>
          <div className="flex flex-wrap gap-2">
            {['小星星', '天空之城', '卡农', '致爱丽丝', '月亮代表我的心', '菊次郎的夏天', '起风了', '大鱼'].map(
              (name) => (
                <button
                  key={name}
                  onClick={() => {
                    setKeyword(name);
                    doSearch(name, 1);
                  }}
                  className="px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 text-sm hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors cursor-pointer"
                >
                  {name}
                </button>
              )
            )}
          </div>
        </Card>
      )}

      {/* 搜索结果 */}
      {hasSearched && (
        <div className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          {isLoading
            ? '搜索中...'
            : `共找到 ${total} 个结果`}
        </div>
      )}

      <div className="space-y-3">
        {results.map((result) => {
          const diff = difficultyLabel(result.difficulty);
          const faved = isFavorite(result.id);

          return (
            <Card key={result.id} className="flex items-start gap-4 !p-4">
              {/* 信息 */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-lg truncate">{result.title}</h3>
                  {diff && (
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${diff.cls}`}>
                      {diff.text}
                    </span>
                  )}
                </div>

                {result.artist && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                    {result.artist}
                  </p>
                )}

                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
                    {result.sourceName}
                  </span>
                  {result.sourceUrl && !result.sourceUrl.startsWith('#') && (
                    <a
                      href={result.sourceUrl}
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

              {/* 操作 */}
              <button
                onClick={() => (faved ? removeFavorite(result.id) : addFavorite(result))}
                className={`
                  p-2 rounded-lg transition-colors cursor-pointer
                  ${faved
                    ? 'text-red-500 bg-red-50 dark:bg-red-950 hover:bg-red-100 dark:hover:bg-red-900'
                    : 'text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950'
                  }
                `}
                title={faved ? '取消收藏' : '收藏'}
              >
                <Heart size={20} fill={faved ? 'currentColor' : 'none'} />
              </button>
            </Card>
          );
        })}
      </div>

      {/* 加载更多 */}
      {hasMore && !isLoading && (
        <div className="text-center mt-6">
          <Button variant="secondary" onClick={handleLoadMore}>
            加载更多
          </Button>
        </div>
      )}

      {isLoading && hasSearched && (
        <div className="text-center mt-6 py-4">
          <Loader2 size={24} className="inline animate-spin text-indigo-500" />
        </div>
      )}

      {/* 空状态 */}
      {hasSearched && !isLoading && results.length === 0 && (
        <Card className="text-center py-12 border-dashed">
          <Search size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-gray-400 dark:text-gray-500">未找到相关简谱</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
            请尝试其他关键词
          </p>
        </Card>
      )}
    </div>
  );
}
