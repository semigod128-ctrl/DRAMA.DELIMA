import { useEffect, useRef, useState } from 'react';
import {
  Columns2,
  Grid3x3,
  LayoutGrid,
  List,
  RotateCcw,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import type {
  CardDensity,
  DesktopGridColumns,
  GridPreferences,
  MobileGridColumns,
  PosterAspect,
} from '../types/drama';
import { countCustomizedGridOptions } from '../utils/gridPreferences';

interface GridCustomizerProps {
  prefs: GridPreferences;
  visibleCount: number;
  totalCount: number;
  onUpdate: (patch: Partial<GridPreferences>) => void;
  onReset: () => void;
}

const MOBILE_COL_OPTIONS: Array<{
  value: MobileGridColumns;
  label: string;
  caption: string;
  icon: typeof Square;
}> = [
  { value: 1, label: '1 Col', caption: 'Editorial', icon: Square },
  { value: 2, label: '2 Cols', caption: 'Showcase', icon: Columns2 },
  { value: 3, label: '3 Cols', caption: 'Poster wall', icon: Grid3x3 },
];

const DESKTOP_COL_OPTIONS: Array<{
  value: DesktopGridColumns;
  label: string;
  caption: string;
  icon: typeof Columns2;
}> = [
  { value: 2, label: '2 Cols', caption: 'Wide', icon: Columns2 },
  { value: 3, label: '3 Cols', caption: 'Gallery', icon: LayoutGrid },
  { value: 4, label: '4 Cols', caption: 'Archive', icon: Grid3x3 },
];

const ASPECT_OPTIONS: Array<{ value: PosterAspect; label: string; hint: string }> = [
  { value: 'gallery', label: 'Gallery 4:3', hint: 'Matted plate' },
  { value: 'portrait', label: 'Portrait 2:3', hint: 'Full poster' },
  { value: 'cinema', label: 'Cinema 16:9', hint: 'Widescreen' },
];

const DENSITY_OPTIONS: Array<{ value: CardDensity; label: string; hint: string }> = [
  { value: 'comfortable', label: 'Comfortable', hint: 'Airy spacing' },
  { value: 'compact', label: 'Compact', hint: 'More per screen' },
];

export function GridCustomizer({
  prefs,
  visibleCount,
  totalCount,
  onUpdate,
  onReset,
}: GridCustomizerProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const customizedCount = countCustomizedGridOptions(prefs);

  useEffect(() => {
    if (!sheetOpen) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSheetOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sheetOpen]);

  const applyPreset = (preset: 'editorial' | 'poster-wall' | 'list') => {
    if (preset === 'editorial') {
      onUpdate({
        layout: 'grid',
        mobileColumns: 1,
        desktopColumns: 3,
        posterAspect: 'gallery',
        density: 'comfortable',
        showSynopsis: true,
        showSchedule: true,
        showDubs: true,
      });
    } else if (preset === 'poster-wall') {
      onUpdate({
        layout: 'grid',
        mobileColumns: 2,
        desktopColumns: 4,
        posterAspect: 'portrait',
        density: 'compact',
        showSynopsis: false,
        showSchedule: false,
        showDubs: true,
      });
    } else {
      onUpdate({
        layout: 'list',
        density: 'compact',
        showSynopsis: true,
        showSchedule: true,
        showDubs: true,
      });
    }
  };

  return (
    <>
      {/* Inline Catalog Grid Control Bar */}
      <div
        data-testid="grid-toolbar"
        className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-y border-stone-200/90 dark:border-stone-800 py-2.5"
      >
        <p
          data-testid="result-count"
          aria-live="polite"
          className="font-mono text-xs tabular-nums text-stone-600 dark:text-stone-400"
        >
          Showing {visibleCount} of {totalCount} dramas
        </p>

        <div className="flex items-center gap-2">
          {/* Mobile Quick Column + List Switcher */}
          <div
            role="group"
            aria-label="Phone grid columns"
            className="flex sm:hidden items-center rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] p-0.5"
          >
            {MOBILE_COL_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = prefs.layout === 'grid' && prefs.mobileColumns === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${opt.value} column mobile grid`}
                  onClick={() => onUpdate({ layout: 'grid', mobileColumns: opt.value })}
                  className={`inline-flex h-9 min-w-[38px] items-center justify-center gap-1 rounded px-2 text-xs font-medium transition-colors active:scale-95 whitespace-nowrap ${
                    active
                      ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                      : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono text-[11px] tabular-nums">{opt.value}</span>
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={prefs.layout === 'list'}
              aria-label="List view"
              onClick={() => onUpdate({ layout: 'list' })}
              className={`inline-flex h-9 min-w-[38px] items-center justify-center rounded px-2 text-xs font-medium transition-colors active:scale-95 ${
                prefs.layout === 'list'
                  ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Desktop Quick Column + List Switcher */}
          <div
            role="group"
            aria-label="Desktop grid columns"
            className="hidden sm:flex items-center rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] p-0.5"
          >
            {DESKTOP_COL_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = prefs.layout === 'grid' && prefs.desktopColumns === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${opt.value} column grid`}
                  onClick={() => onUpdate({ layout: 'grid', desktopColumns: opt.value })}
                  className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-stone-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={prefs.layout === 'list'}
              aria-label="List view"
              onClick={() => onUpdate({ layout: 'list' })}
              className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                prefs.layout === 'list'
                  ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-stone-100'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
          </div>

          {/* Open Full Grid Customizer Sheet / Panel */}
          <button
            type="button"
            data-testid="open-grid-customizer"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
            className={`inline-flex min-h-[40px] sm:min-h-0 sm:h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 active:scale-[0.98] ${
              customizedCount > 0
                ? 'border-[#1D3A72] bg-[#1D3A72]/10 text-[#1D3A72] dark:border-[#8AB0F4] dark:bg-[#8AB0F4]/15 dark:text-[#8AB0F4]'
                : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-[#181A1E] text-stone-700 dark:text-stone-200 hover:border-stone-400 dark:hover:border-stone-600'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Customize{customizedCount > 0 ? ` (${customizedCount})` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Responsive Bottom Sheet (Mobile) / Editorial Modal Panel (Desktop) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSheetOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="grid-customizer-title"
            data-testid="grid-customizer-sheet"
            className="relative flex w-full max-w-lg max-h-[88vh] flex-col overflow-hidden rounded-t-3xl sm:rounded-md border border-stone-200 dark:border-stone-800 bg-[#F9F8F4] dark:bg-[#141619] text-stone-900 dark:text-stone-100 shadow-2xl"
          >
            {/* Mobile Sheet Grab Handle */}
            <div className="sm:hidden flex justify-center pt-3 pb-1">
              <span
                className="h-1.5 w-10 rounded-full bg-stone-300 dark:bg-stone-700"
                aria-hidden="true"
              />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 px-5 py-3.5 sm:px-6 sm:py-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7C5620] dark:text-[#D4A96A]">
                  Catalog Layout
                </p>
                <h2
                  id="grid-customizer-title"
                  className="font-serif text-xl font-semibold text-stone-950 dark:text-stone-100"
                >
                  Customize Grid
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close grid customizer"
                className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6">
              {/* One-Tap Presets */}
              <div>
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                  Quick presets
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => applyPreset('editorial')}
                    className="min-h-[44px] rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] px-2.5 py-2 text-center text-xs font-medium text-stone-800 dark:text-stone-200 hover:border-[#1D3A72] dark:hover:border-[#8AB0F4] transition-colors"
                  >
                    Editorial
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('poster-wall')}
                    className="min-h-[44px] rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] px-2.5 py-2 text-center text-xs font-medium text-stone-800 dark:text-stone-200 hover:border-[#1D3A72] dark:hover:border-[#8AB0F4] transition-colors"
                  >
                    Poster Wall
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('list')}
                    className="min-h-[44px] rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] px-2.5 py-2 text-center text-xs font-medium text-stone-800 dark:text-stone-200 hover:border-[#1D3A72] dark:hover:border-[#8AB0F4] transition-colors"
                  >
                    Compact List
                  </button>
                </div>
              </div>

              {/* Layout Mode */}
              <div>
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                  View mode
                </p>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose view mode">
                  <button
                    type="button"
                    aria-pressed={prefs.layout === 'grid'}
                    onClick={() => onUpdate({ layout: 'grid' })}
                    className={`min-h-[44px] flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                      prefs.layout === 'grid'
                        ? 'border-[#1D3A72] bg-[#1D3A72] text-white dark:border-[#8AB0F4] dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                        : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                    <span>Card Grid</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={prefs.layout === 'list'}
                    onClick={() => onUpdate({ layout: 'list' })}
                    className={`min-h-[44px] flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                      prefs.layout === 'list'
                        ? 'border-[#1D3A72] bg-[#1D3A72] text-white dark:border-[#8AB0F4] dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                        : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <List className="h-4 w-4" aria-hidden="true" />
                    <span>Editorial List</span>
                  </button>
                </div>
              </div>

              {/* Column Selectors (when in Grid mode) */}
              {prefs.layout === 'grid' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                        Phone columns
                      </p>
                      <div
                        className="grid grid-cols-3 gap-1.5"
                        role="group"
                        aria-label="Phone grid column count"
                      >
                        {MOBILE_COL_OPTIONS.map((opt) => {
                          const active = prefs.mobileColumns === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() => onUpdate({ mobileColumns: opt.value })}
                              className={`min-h-[48px] flex flex-col items-center justify-center rounded-md border px-2 py-1.5 transition-colors ${
                                active
                                  ? 'border-[#1D3A72] bg-[#1D3A72]/10 text-[#1D3A72] dark:border-[#8AB0F4] dark:bg-[#8AB0F4]/15 dark:text-[#8AB0F4]'
                                  : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] text-stone-700 dark:text-stone-300'
                              }`}
                            >
                              <span className="font-mono text-sm font-semibold tabular-nums">
                                {opt.value}
                              </span>
                              <span className="text-[10px] opacity-80">{opt.caption}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                        Desktop columns
                      </p>
                      <div
                        className="grid grid-cols-3 gap-1.5"
                        role="group"
                        aria-label="Desktop grid column count"
                      >
                        {DESKTOP_COL_OPTIONS.map((opt) => {
                          const active = prefs.desktopColumns === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() => onUpdate({ desktopColumns: opt.value })}
                              className={`min-h-[48px] flex flex-col items-center justify-center rounded-md border px-2 py-1.5 transition-colors ${
                                active
                                  ? 'border-[#1D3A72] bg-[#1D3A72]/10 text-[#1D3A72] dark:border-[#8AB0F4] dark:bg-[#8AB0F4]/15 dark:text-[#8AB0F4]'
                                  : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] text-stone-700 dark:text-stone-300'
                              }`}
                            >
                              <span className="font-mono text-sm font-semibold tabular-nums">
                                {opt.value}
                              </span>
                              <span className="text-[10px] opacity-80">{opt.caption}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Poster Framing */}
                  <div>
                    <p className="text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                      Poster framing
                    </p>
                    <div
                      className="grid grid-cols-3 gap-2"
                      role="group"
                      aria-label="Poster aspect ratio"
                    >
                      {ASPECT_OPTIONS.map((opt) => {
                        const active = prefs.posterAspect === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onUpdate({ posterAspect: opt.value })}
                            className={`min-h-[52px] flex flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition-colors ${
                              active
                                ? 'border-[#1D3A72] bg-[#1D3A72]/10 text-[#1D3A72] dark:border-[#8AB0F4] dark:bg-[#8AB0F4]/15 dark:text-[#8AB0F4]'
                                : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            <span className="text-xs font-medium whitespace-nowrap">
                              {opt.label}
                            </span>
                            <span className="mt-0.5 text-[10px] opacity-75">{opt.hint}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* Card Density */}
              <div>
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                  Spacing density
                </p>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Card spacing density">
                  {DENSITY_OPTIONS.map((opt) => {
                    const active = prefs.density === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdate({ density: opt.value })}
                        className={`min-h-[48px] flex flex-col items-start justify-center rounded-md border px-3.5 py-2 text-left transition-colors ${
                          active
                            ? 'border-[#1D3A72] bg-[#1D3A72]/10 text-[#1D3A72] dark:border-[#8AB0F4] dark:bg-[#8AB0F4]/15 dark:text-[#8AB0F4]'
                            : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        <span className="text-xs font-semibold">{opt.label}</span>
                        <span className="text-[11px] opacity-75">{opt.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Metadata Visibility Toggles */}
              <div>
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                  Show on cards
                </p>
                <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E]">
                  {(
                    [
                      {
                        key: 'showSynopsis',
                        label: 'Synopsis excerpt',
                        description: 'Display plot summary lines beneath the title',
                      },
                      {
                        key: 'showDubs',
                        label: 'Audio & dubbing guide',
                        description: 'Show Urdu / English dub and subtitle availability',
                      },
                      {
                        key: 'showSchedule',
                        label: 'Broadcast schedule',
                        description: 'Show regional airing day and time slot',
                      },
                    ] as const
                  ).map((item) => {
                    const checked = prefs[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        onClick={() => onUpdate({ [item.key]: !checked })}
                        className="flex w-full min-h-[52px] items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-stone-50 dark:hover:bg-stone-900/60"
                      >
                        <div className="min-w-0">
                          <span className="block text-sm font-medium text-stone-900 dark:text-stone-100">
                            {item.label}
                          </span>
                          <span className="block text-xs text-stone-500 dark:text-stone-400">
                            {item.description}
                          </span>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                            checked
                              ? 'bg-[#1D3A72] dark:bg-[#8AB0F4]'
                              : 'bg-stone-300 dark:bg-stone-700'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-[#0E131D] transition-transform ${
                              checked ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky Sheet Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-stone-200 dark:border-stone-800 bg-[#F9F8F4] dark:bg-[#141619] px-5 py-3.5 sm:px-6 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={onReset}
                disabled={customizedCount === 0}
                className="inline-flex min-h-[44px] sm:min-h-0 sm:h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors disabled:opacity-40 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset defaults</span>
              </button>

              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[44px] sm:min-h-0 sm:h-9 flex-1 sm:flex-initial px-6 text-sm font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md transition-colors whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
