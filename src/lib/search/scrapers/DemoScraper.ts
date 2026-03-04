import { BaseScraper } from '../BaseScraper';
import type { SearchResult } from '@/types';

/**
 * 演示数据爬虫
 * 返回预设的简谱搜索结果，用于开发/演示阶段
 */
export class DemoScraper extends BaseScraper {
  readonly name = '内置曲库';
  readonly baseUrl = '';

  private readonly demoData: Array<{
    title: string;
    artist: string;
    tags: string[];
    difficulty: 'easy' | 'medium' | 'hard';
  }> = [
    { title: '小星星', artist: '莫扎特', tags: ['儿歌', '入门'], difficulty: 'easy' },
    { title: '欢乐颂', artist: '贝多芬', tags: ['古典', '入门'], difficulty: 'easy' },
    { title: '两只老虎', artist: '法国民歌', tags: ['儿歌', '入门'], difficulty: 'easy' },
    { title: '生日快乐', artist: '传统', tags: ['节日', '入门'], difficulty: 'easy' },
    { title: '茉莉花', artist: '中国民歌', tags: ['民歌', '中级'], difficulty: 'medium' },
    { title: '月亮代表我的心', artist: '邓丽君', tags: ['流行', '经典'], difficulty: 'medium' },
    { title: '天空之城', artist: '久石让', tags: ['动画', '经典'], difficulty: 'medium' },
    { title: '卡农', artist: '帕赫贝尔', tags: ['古典', '经典'], difficulty: 'medium' },
    { title: '梦中的婚礼', artist: 'Richard Clayderman', tags: ['浪漫', '经典'], difficulty: 'hard' },
    { title: '致爱丽丝', artist: '贝多芬', tags: ['古典', '经典'], difficulty: 'medium' },
    { title: '夜的钢琴曲', artist: '石进', tags: ['流行', '治愈'], difficulty: 'medium' },
    { title: '克罗地亚狂想曲', artist: '马克西姆', tags: ['古典', '炫技'], difficulty: 'hard' },
    { title: 'River Flows In You', artist: 'Yiruma', tags: ['新世纪', '浪漫'], difficulty: 'medium' },
    { title: '菊次郎的夏天', artist: '久石让', tags: ['动画', '轻快'], difficulty: 'medium' },
    { title: '送别', artist: '李叔同', tags: ['民歌', '经典'], difficulty: 'easy' },
    { title: '彩虹', artist: '周杰伦', tags: ['流行', '华语'], difficulty: 'medium' },
    { title: '蒲公英的约定', artist: '周杰伦', tags: ['流行', '华语'], difficulty: 'medium' },
    { title: '安静', artist: '周杰伦', tags: ['流行', '华语'], difficulty: 'medium' },
    { title: '童年', artist: '罗大佑', tags: ['流行', '怀旧'], difficulty: 'easy' },
    { title: '虫儿飞', artist: '儿歌', tags: ['儿歌', '入门'], difficulty: 'easy' },
    { title: '世上只有妈妈好', artist: '传统', tags: ['儿歌', '入门'], difficulty: 'easy' },
    { title: '让我们荡起双桨', artist: '刘炽', tags: ['儿歌', '经典'], difficulty: 'easy' },
    { title: '春天在哪里', artist: '儿歌', tags: ['儿歌', '入门'], difficulty: 'easy' },
    { title: '摇篮曲', artist: '舒伯特', tags: ['古典', '轻柔'], difficulty: 'easy' },
    { title: '小步舞曲', artist: '巴赫', tags: ['古典', '入门'], difficulty: 'medium' },
    { title: '秋日私语', artist: 'Richard Clayderman', tags: ['浪漫', '经典'], difficulty: 'medium' },
    { title: '星月神话', artist: '金莎', tags: ['流行', '影视'], difficulty: 'medium' },
    { title: '大鱼', artist: '周深', tags: ['动画', '流行'], difficulty: 'medium' },
    { title: '起风了', artist: '买辣椒也用券', tags: ['流行', '华语'], difficulty: 'medium' },
    { title: '海阔天空', artist: 'Beyond', tags: ['摇滚', '经典'], difficulty: 'medium' },
  ];

  async search(keyword: string, page: number, pageSize: number): Promise<SearchResult[]> {
    // 模拟网络延迟
    await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 300));

    // 关键词匹配
    const kw = keyword.toLowerCase();
    const matched = this.demoData.filter(
      (item) =>
        item.title.toLowerCase().includes(kw) ||
        item.artist.toLowerCase().includes(kw) ||
        item.tags.some((t) => t.includes(kw))
    );

    // 分页
    const start = (page - 1) * pageSize;
    const paged = matched.slice(start, start + pageSize);

    return paged.map((item) => ({
      id: this.generateId('demo', item.title + item.artist),
      title: item.title,
      artist: item.artist,
      sourceName: '内置曲库',
      sourceUrl: `#demo-${encodeURIComponent(item.title)}`,
      thumbnailUrl: '',
      sheetImageUrl: '',
      difficulty: item.difficulty,
    }));
  }
}
