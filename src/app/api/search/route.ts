import { NextRequest, NextResponse } from 'next/server';
import { SearchAggregator } from '@/lib/search/SearchAggregator';
import { DemoScraper } from '@/lib/search/scrapers/DemoScraper';

// 实例化爬虫
const aggregator = new SearchAggregator([
  new DemoScraper(),
  // 可在此添加更多爬虫：
  // new JianpuScraper(),
]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const keyword = searchParams.get('keyword') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('pageSize') || '20', 10);

  if (!keyword.trim()) {
    return NextResponse.json({ error: '请输入搜索关键词' }, { status: 400 });
  }

  if (pageSize > 50 || pageSize < 1) {
    return NextResponse.json({ error: 'pageSize 范围 1-50' }, { status: 400 });
  }

  try {
    const result = await aggregator.search(keyword.trim(), page, pageSize);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[/api/search] Error:', err);
    return NextResponse.json(
      { error: '搜索服务暂时不可用，请稍后重试' },
      { status: 500 }
    );
  }
}
