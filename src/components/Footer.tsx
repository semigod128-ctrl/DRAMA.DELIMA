import { Moon, ShieldCheck, Sun } from 'lucide-react';

interface FooterProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMaintenance: () => void;
}

export function Footer({ theme, onToggleTheme, onOpenMaintenance }: FooterProps) {
  return (
    <footer className="mt-auto border-t border-stone-200 dark:border-stone-800 bg-[#F4F2EC] dark:bg-[#141619]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-6 text-xs text-stone-600 dark:text-stone-400">
        <p>
          <span className="font-serif font-semibold text-stone-900 dark:text-stone-200">
            DRAMA.DELIMA
          </span>{' '}
          — Editorial guide to Pakistani, Turkish, and Middle Eastern television in Urdu &amp; English.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="open-maintenance-btn"
            onClick={onOpenMaintenance}
            className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>System &amp; maintenance</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light edition</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark edition</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
