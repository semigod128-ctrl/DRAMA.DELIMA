import { Bookmark, Clock, Compass } from 'lucide-react';
import type { ActiveTab } from '../types/drama';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  watchlistCount: number;
  onSelectTab: (tab: ActiveTab) => void;
}

export function MobileBottomNav({
  activeTab,
  watchlistCount,
  onSelectTab,
}: MobileBottomNavProps) {
  const tabs: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof Compass;
    count?: number;
  }> = [
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'feed', label: 'Daily Feed', icon: Clock },
    { id: 'watchlist', label: 'Watchlist', icon: Bookmark, count: watchlistCount },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      data-testid="mobile-bottom-nav"
      className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-stone-200 dark:border-stone-800 bg-[#F9F8F4]/92 dark:bg-[#111214]/92 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid h-14 grid-cols-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-all active:scale-95 ${
                isActive
                  ? 'text-[#1D3A72] dark:text-[#8AB0F4]'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-7 h-[2px] rounded-full bg-[#1D3A72] dark:bg-[#8AB0F4]"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className="h-5 w-5"
                  strokeWidth={isActive ? 2.25 : 1.75}
                  aria-hidden="true"
                />
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span className="ml-1 font-mono text-[10px] tabular-nums">
                    ({tab.count})
                  </span>
                )}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
