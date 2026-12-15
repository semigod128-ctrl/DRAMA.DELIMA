import { Moon, Sun } from 'lucide-react';
import type { ActiveTab } from '../types/drama';
import type { CloudUser } from '../lib/firebase';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  watchlistCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  user: CloudUser | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  watchlistCount,
  theme,
  onToggleTheme,
  user,
  authBusy,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const navItems: Array<{ id: ActiveTab; label: string; count?: number }> = [
    { id: 'discover', label: 'Discover' },
    { id: 'feed', label: 'Daily Feed' },
    { id: 'watchlist', label: 'Watchlist', count: watchlistCount },
  ];

  const firstName = user?.displayName ? user.displayName.split(/\s+/)[0] : '';

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 dark:border-stone-800 bg-[#F9F8F4]/95 dark:bg-[#111214]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[52px] sm:h-16 max-w-6xl items-center justify-between gap-3 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Editorial Wordmark */}
        <a
          href="#discover"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('discover');
          }}
          className="flex items-center font-serif text-lg sm:text-xl font-bold tracking-tight text-stone-950 dark:text-stone-100 whitespace-nowrap shrink-0"
        >
          DRAMA.DELIMA
        </a>

        {/* Zone 2: Desktop Primary Navigation (mobile uses thumb-zone bottom bar) */}
        <nav aria-label="Primary" className="hidden sm:flex items-center justify-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectTab(item.id);
                }}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#1D3A72] dark:text-[#8AB0F4]'
                    : 'text-stone-600 hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="ml-1 font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
                    ({item.count})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#1D3A72] dark:bg-[#8AB0F4]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Google Account Action */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="header-theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors active:scale-95"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full border border-stone-300 dark:border-stone-700 object-cover hidden sm:block"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="hidden sm:inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1D3A72] text-xs font-medium text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]"
                >
                  {(firstName || 'R').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="hidden md:inline text-xs font-medium text-stone-700 dark:text-stone-300 max-w-[96px] truncate">
                {firstName}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="h-9 px-3 text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="google-signin-btn"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex h-10 sm:h-9 items-center gap-1.5 px-3.5 text-xs sm:text-sm font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] dark:hover:bg-[#A3C2F7] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-60 active:scale-[0.98]"
            >
              <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.69 4.34-5.27 4.34-3.17 0-5.76-2.63-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.1 14.69 3.2 12.17 3.2 7.1 3.2 3 7.3 3 12.5s4.1 9.3 9.17 9.3c5.29 0 8.8-3.72 8.8-8.96 0-.6-.06-1.15-.16-1.74h.54z"
                />
              </svg>
              <span>{authBusy ? 'Signing in...' : 'Sign in'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
