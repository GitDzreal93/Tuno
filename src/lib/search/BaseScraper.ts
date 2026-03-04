import type { SearchResult } from '@/types';

/**
 * 爬虫基类
 * 各简谱来源继承此类实现具体的搜索逻辑
 */
export abstract class BaseScraper {
  abstract readonly name: string;
  abstract readonly baseUrl: string;

  /** 搜索简谱 */
  abstract search(keyword: string, page: number, pageSize: number): Promise<SearchResult[]>;

  /** 带超时的 fetch */
  protected async fetchWithTimeout(
    url: string,
    timeoutMs: number = 5000,
    options?: RequestInit
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          ...options?.headers,
        },
      });
      return response;
    } finally {
      clearTimeout(timer);
    }
  }

  /** 生成唯一 ID */
  protected generateId(source: string, rawId: string): string {
    // 简单哈希
    const str = `${source}:${rawId}`;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + ch;
      hash |= 0;
    }
    return Math.abs(hash).toString(36);
  }
}
