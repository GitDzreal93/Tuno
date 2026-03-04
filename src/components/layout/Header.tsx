'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Music, Gauge, Piano, Search } from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';

const NAV_ITEMS = [
  { label: '听歌识谱', href: '/listen', icon: Music },
  { label: '调音器', href: '/tuner', icon: Gauge },
  { label: '指法练习', href: '/practice', icon: Piano },
  { label: '搜简谱', href: '/search', icon: Search },
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/80 backdrop-blur-md dark:border-gray-800 dark:bg-gray-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-indigo-600">
          <Music size={28} strokeWidth={2.5} />
          <span>Tuno</span>
        </Link>

        {/* Navigation */}
        <nav className="hidden sm:flex items-center gap-1">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(href + '/');
            return (
              <Link
                key={href}
                href={href}
                className={`
                  flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                  ${isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                  }
                `}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>

      {/* Mobile Navigation */}
      <nav className="sm:hidden flex items-center justify-around border-t border-gray-100 dark:border-gray-800 px-2 py-1">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              className={`
                flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-xs transition-colors
                ${isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-gray-500 dark:text-gray-400'
                }
              `}
            >
              <Icon size={20} />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
