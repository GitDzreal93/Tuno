import { BaseScraper } from '../BaseScraper';
import type { SearchResult } from '@/types';

/**
 * 简谱搜索爬虫
 * 基于搜索引擎搜索简谱资源
 * 使用 Bing Search API 或直接爬取搜索结果
 */
export class JianpuScraper extends BaseScraper {
  readonly name = '简谱搜索';
  readonly baseUrl = 'https://www.bing.com';

  async search(keyword: string, page: number, pageSize: number): Promise<SearchResult[]> {
    try {
      const query = encodeURIComponent(`${keyword} 简谱 site:qupu123.com OR site:jianpu.cn OR site:tan8.com`);
      const offset = (page - 1) * pageSize;
      const url = `${this.baseUrl}/search?q=${query}&first=${offset + 1}&count=${pageSize}`;

      const response = await this.fetchWithTimeout(url, 8000);
      if (!response.ok) return [];

      const html = await response.text();
      return this.parseSearchResults(html, keyword);
    } catch (err) {
      console.warn('[JianpuScraper] search failed:', err);
      return [];
    }
  }

  private parseSearchResults(html: string, keyword: string): SearchResult[] {
    const results: SearchResult[] = [];

    // 简单正则解析搜索结果
    // 匹配 <a href="...">标题</a> 样式的链接
    const linkRegex = /<a[^>]+href="(https?:\/\/[^"]*(?:qupu123|jianpu|tan8)[^"]*)"[^>]*>([^<]*)/gi;
    let match: RegExpExecArray | null;

    while ((match = linkRegex.exec(html)) !== null) {
      const [, url, rawTitle] = match;
      const title = rawTitle.replace(/<[^>]*>/g, '').trim();
      if (!title || title.length < 2) continue;

      // 从 URL 提取来源
      let sourceName = '简谱网';
      if (url.includes('qupu123')) sourceName = '曲谱123';
      else if (url.includes('jianpu.cn')) sourceName = '简谱网';
      else if (url.includes('tan8')) sourceName = '弹吧';

      results.push({
        id: this.generateId(sourceName, url),
        title: title.replace(/简谱|钢琴谱|吉他谱/g, '').trim() || title,
        artist: '',
        sourceName,
        sourceUrl: url,
        thumbnailUrl: '',
        sheetImageUrl: '',
      });
    }

    // 去重
    const seen = new Set<string>();
    return results.filter((r) => {
      if (seen.has(r.sourceUrl)) return false;
      seen.add(r.sourceUrl);
      return true;
    }).slice(0, 20);
  }
}
