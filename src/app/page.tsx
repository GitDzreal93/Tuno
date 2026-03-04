import Link from 'next/link';
import { Music, Gauge, Piano, Search } from 'lucide-react';

const features = [
  {
    title: '听歌识谱',
    description: '通过麦克风录入或上传音频文件，AI 自动识别旋律并生成可视化简谱',
    href: '/listen',
    icon: Music,
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400',
    borderColor: 'hover:border-violet-300 dark:hover:border-violet-700',
  },
  {
    title: '调音器',
    description: '实时检测音高频率，精准显示偏差，帮助你快速完成调音',
    href: '/tuner',
    icon: Gauge,
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400',
    borderColor: 'hover:border-emerald-300 dark:hover:border-emerald-700',
  },
  {
    title: '指法练习',
    description: '虚拟钢琴键盘 + 音符瀑布流跟弹模式，实时评分反馈助你提升',
    href: '/practice',
    icon: Piano,
    color: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400',
    borderColor: 'hover:border-amber-300 dark:hover:border-amber-700',
  },
  {
    title: '搜简谱',
    description: '聚合全网简谱资源，一键搜索、预览、收藏你想弹的曲子',
    href: '/search',
    icon: Search,
    color: 'bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-400',
    borderColor: 'hover:border-sky-300 dark:hover:border-sky-700',
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-20">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          <span className="text-indigo-600">Tuno</span> — 你的智能学琴助手
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          听歌即出谱，精准调音，互动练习，海量曲谱。降低学琴门槛，让你随时随地高效练琴。
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {features.map(({ title, description, href, icon: Icon, color, borderColor }) => (
          <Link
            key={href}
            href={href}
            className={`
              group block rounded-xl border border-gray-200 bg-white p-6 
              shadow-sm transition-all duration-200 hover:shadow-md
              dark:border-gray-800 dark:bg-gray-900
              ${borderColor}
            `}
          >
            <div className={`inline-flex p-3 rounded-lg mb-4 ${color}`}>
              <Icon size={28} />
            </div>
            <h2 className="text-xl font-semibold mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {title}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
              {description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
