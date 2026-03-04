import type { SearchResult, SearchResponse } from '@/types';
import { BaseScraper } from './BaseScraper';

// 简单的内存缓存
interface CacheEntry {
  results: SearchResult[];
  timestamp: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 30 * 60 * 1000; // 30 分钟

/**
 * 搜索聚合器
 * 并行请求多个来源，合并去重排序
 */
export class SearchAggregator {
  private scrapers: BaseScraper[];

  constructor(scrapers: BaseScraper[]) {
    this.scrapers = scrapers;
  }

  async search(keyword: string, page: number = 1, pageSize: number = 20): Promise<SearchResponse> {
    const cacheKey = `${keyword}:${page}:${pageSize}`;

    // 检查缓存
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return {
        results: cached.results,
        total: cached.results.length,
        page,
        hasMore: cached.results.length >= pageSize,
      };
    }

    // 并行抓取所有来源
    const promises = this.scrapers.map((scraper) =>
      scraper
        .search(keyword, page, pageSize)
        .catch((err): SearchResult[] => {
          console.warn(`[SearchAggregator] ${scraper.name} failed:`, err);
          return [];
        })
    );

    const results = await Promise.allSettled(promises);

    // 合并结果
    const allResults: SearchResult[] = [];
    for (const result of results) {
      if (result.status === 'fulfilled') {
        allResults.push(...result.value);
      }
    }

    // 去重（按标题+来源）
    const seen = new Set<string>();
    const deduped = allResults.filter((r) => {
      const key = `${r.title}:${r.sourceName}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // 排序（优先展示有图片的、标题匹配度高的）
    deduped.sort((a, b) => {
      // 标题精确包含关键词的排前面
      const aMatch = a.title.includes(keyword) ? 1 : 0;
      const bMatch = b.title.includes(keyword) ? 1 : 0;
      if (bMatch !== aMatch) return bMatch - aMatch;

      // 有缩略图的排前面
      const aImg = a.thumbnailUrl ? 1 : 0;
      const bImg = b.thumbnailUrl ? 1 : 0;
      return bImg - aImg;
    });

    // 分页
    const start = 0; // 因为爬虫已经分页了
    const paged = deduped.slice(start, start + pageSize);

    // 缓存
    cache.set(cacheKey, { results: paged, timestamp: Date.now() });

    return {
      results: paged,
      total: deduped.length,
      page,
      hasMore: deduped.length > page * pageSize,
    };
  }
}
