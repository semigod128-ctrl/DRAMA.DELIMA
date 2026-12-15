import { useState } from 'react';
import { DownloadCloud, Globe, Loader2, Search, X } from 'lucide-react';
import type {
  CatalogFilters,
  Drama,
  DubFilter,
  EraFilter,
  GridPreferences,
  RegionFilter,
  SortOption,
  WatchlistEntry,
} from '../types/drama';
import { getGridContainerClasses } from '../utils/gridPreferences';
import { DramaCard } from './DramaCard';
import { GridCustomizer } from './GridCustomizer';
import { RatingDistributionChart } from './RatingDistributionChart';
import {
  fetchWebArchiveBatch,
  searchWebDramas,
  WEB_ARCHIVE_PAGE_BATCHES,
} from '../utils/webArchive';

interface CatalogSectionProps {
  dramas: Drama[];
  allDramasForChart: Drama[];
  watchlist: WatchlistEntry[];
  theme: 'light' | 'dark';
  totalCount: number;
  curatedCount: number;
  webLibraryCount: number;
  existingDramaKeys: ReadonlySet<string>;
  regionCounts: Record<RegionFilter, number>;
  genres: string[];
  filters: CatalogFilters;
  gridPrefs: GridPreferences;
  savedIds: ReadonlySet<string>;
  onUpdateFilters: (patch: Partial<CatalogFilters>) => void;
  onResetFilters: () => void;
  onUpdateGridPrefs: (patch: Partial<GridPreferences>) => void;
  onResetGridPrefs: () => void;
  onOpenDetail: (drama: Drama) => void;
  onToggleWatchlist: (drama: Drama) => void;
  onAddWebDramas: (items: Drama[]) => void;
}

const REGIONS: RegionFilter[] = ['All', 'Pakistani', 'Turkish', 'Middle Eastern'];
const DUB_OPTIONS: Array<{ value: DubFilter; label: string }> = [
  { value: 'All', label: 'All audio & dubs' },
  { value: 'Urdu Dubbed', label: 'Urdu Dubbed' },
  { value: 'English Dubbed', label: 'English Dubbed' },
  { value: 'Urdu Original', label: 'Urdu Original' },
  { value: 'English Subtitles', label: 'English Subtitles' },
];
const ERA_OPTIONS: Array<{ value: EraFilter; label: string }> = [
  { value: 'All', label: 'All eras (through 2026)' },
  { value: '2025-2026', label: '2025–2026 Latest' },
  { value: '2020-2024', label: '2020–2024 Recent' },
  { value: '2010-2019', label: '2010–2019 Decade' },
  { value: 'classic', label: 'Classics (before 2010)' },
];
const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'editorial', label: 'Editorial order' },
  { value: 'newest', label: 'Newest first (2026 →)' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'shortest', label: 'Shortest run' },
  { value: 'title', label: 'Title (A–Z)' },
];

export function CatalogSection({
  dramas,
  allDramasForChart,
  watchlist,
  theme,
  totalCount,
  curatedCount,
  webLibraryCount,
  existingDramaKeys,
  regionCounts,
  genres,
  filters,
  gridPrefs,
  savedIds,
  onUpdateFilters,
  onResetFilters,
  onUpdateGridPrefs,
  onResetGridPrefs,
  onOpenDetail,
  onToggleWatchlist,
  onAddWebDramas,
}: CatalogSectionProps) {
  const [webBusy, setWebBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [archiveBatchIndex, setArchiveBatchIndex] = useState(0);
  const [webStatus, setWebStatus] = useState('');
  const [webError, setWebError] = useState('');

  const activeEra: EraFilter = filters.era ?? 'All';
  const hasMoreArchiveBatches = archiveBatchIndex < WEB_ARCHIVE_PAGE_BATCHES.length;
  const nextBatchLabel = hasMoreArchiveBatches
    ? WEB_ARCHIVE_PAGE_BATCHES[archiveBatchIndex].label
    : 'All archive eras loaded';

  const hasActiveFilter =
    filters.query.trim().length > 0 ||
    filters.region !== 'All' ||
    filters.country !== 'All' ||
    filters.dub !== 'All' ||
    filters.genre !== 'All' ||
    activeEra !== 'All' ||
    filters.ratingRange !== 'All' ||
    filters.sort !== 'editorial';

  const handleWebSearch = async () => {
    const q = filters.query.trim() || (filters.region !== 'All' ? filters.region : 'Istanbul');
    setWebBusy(true);
    setWebError('');
    setWebStatus('');
    try {
      const found = await searchWebDramas(q, filters.region);
      if (found.length === 0) {
        setWebStatus(`No additional regional TV titles found on the web for "${q}".`);
      } else {
        onAddWebDramas(found);
        setWebStatus(
          `Imported ${found.length} live title${found.length === 1 ? '' : 's'} with web posters from the TVMaze archive.`
        );
      }
    } catch (err) {
      setWebError(err instanceof Error ? err.message : 'Live web lookup failed.');
    } finally {
      setWebBusy(false);
    }
  };

  const handleSyncWebArchiveBatch = async () => {
    if (!hasMoreArchiveBatches || syncBusy) return;
    setSyncBusy(true);
    setWebError('');
    setWebStatus('');
    try {
      const result = await fetchWebArchiveBatch({
        batchIndex: archiveBatchIndex,
        regionFilter: filters.region,
        existingKeys: existingDramaKeys,
      });
      setArchiveBatchIndex((prev) => prev + 1);
      if (result.items.length === 0) {
        setWebStatus(
          `Scanned ${result.eraLabel} — all available titles in this batch are already in your catalog.`
        );
      } else {
        onAddWebDramas(result.items);
        setWebStatus(
          `Added ${result.items.length} verified drama${result.items.length === 1 ? '' : 's'} from ${result.eraLabel} into your live catalog.`
        );
      }
    } catch (err) {
      setWebError(err instanceof Error ? err.message : 'Live web archive sync failed.');
    } finally {
      setSyncBusy(false);
    }
  };

  return (
    <section
      id="catalog"
      aria-labelledby="catalog-heading"
      className="border-t border-stone-200 dark:border-stone-800 pt-9 pb-14 sm:pt-10 sm:pb-16"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="catalog-heading"
            className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950 dark:text-stone-100"
          >
            The Complete Archive
          </h2>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
            Browse {totalCount} Pakistani, Turkish, and Middle Eastern dramas from classics through 2026 ({curatedCount} curated{webLibraryCount > 0 ? ` + ${webLibraryCount} synced live from web` : ''}), or load even more titles on demand.
          </p>
        </div>

        <button
          type="button"
          data-testid="sync-web-archive-btn"
          onClick={handleSyncWebArchiveBatch}
          disabled={syncBusy || !hasMoreArchiveBatches}
          className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-2 rounded-md border border-[#1D3A72] dark:border-[#8AB0F4] bg-[#1D3A72]/5 dark:bg-[#8AB0F4]/10 px-3.5 py-2 text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:bg-[#1D3A72] hover:text-white dark:hover:bg-[#8AB0F4] dark:hover:text-[#0E131D] transition-colors disabled:opacity-50"
        >
          {syncBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <DownloadCloud className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {syncBusy
              ? 'Syncing web archive...'
              : hasMoreArchiveBatches
                ? `Load More From Web`
                : 'Archive Batches Synced'}
          </span>
        </button>
      </div>

      {/* Region Segmented Tabs — single-row scrollable on phone, wrapping cleanly on desktop */}
      <div
        role="group"
        aria-label="Filter by region"
        className="mt-5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-stone-200 dark:border-stone-800 pb-3.5 sm:flex-wrap sm:overflow-visible"
      >
        {REGIONS.map((region) => {
          const active = filters.region === region;
          return (
            <button
              key={region}
              type="button"
              aria-pressed={active}
              onClick={() => onUpdateFilters({ region, country: 'All' })}
              className={`min-h-[44px] sm:min-h-0 px-3.5 py-2 text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                  : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
              }`}
            >
              <span>{region === 'All' ? 'All Regions' : region}</span>
              <span
                className={`ml-1.5 font-mono text-xs tabular-nums ${
                  active
                    ? 'text-white/80 dark:text-[#0E131D]/80'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                {regionCounts[region]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Visual Rating Distribution Histogram (Recharts) */}
      <RatingDistributionChart
        dramas={allDramasForChart}
        watchlist={watchlist}
        activeRange={filters.ratingRange}
        onSelectRange={(ratingRange) => onUpdateFilters({ ratingRange })}
        theme={theme}
      />

      {/* Search + Live Web Archive Lookup + Release Era + Audio/Dub + Sort Row */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-end">
        <div className="lg:col-span-5">
          <label
            htmlFor="catalog-search"
            className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
          >
            Search catalog or live web archive
          </label>
          <div className="flex items-stretch gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={filters.query}
                onChange={(e) => onUpdateFilters({ query: e.target.value })}
                placeholder="Title, actor, network, or language..."
                autoComplete="off"
                className="w-full h-11 sm:h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#181A1E] pl-9 pr-9 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500"
              />
              {filters.query.length > 0 && (
                <button
                  type="button"
                  aria-label="Clear search query"
                  onClick={() => onUpdateFilters({ query: '' })}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleWebSearch}
              disabled={webBusy}
              className="inline-flex h-11 sm:h-10 items-center justify-center gap-1.5 px-3.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#181A1E] text-stone-800 dark:text-stone-200 hover:border-[#1D3A72] hover:text-[#1D3A72] dark:hover:border-[#8AB0F4] dark:hover:text-[#8AB0F4] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {webBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{webBusy ? 'Searching...' : 'Search Web'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:contents gap-3">
          <div className="lg:col-span-2">
            <label
              htmlFor="era-select"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
            >
              Release era
            </label>
            <select
              id="era-select"
              data-testid="era-select"
              value={activeEra}
              onChange={(e) => onUpdateFilters({ era: e.target.value as EraFilter })}
              className="w-full h-11 sm:h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#181A1E] px-3 text-sm text-stone-900 dark:text-stone-100"
            >
              {ERA_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="dub-select"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
            >
              Audio &amp; dubbing
            </label>
            <select
              id="dub-select"
              value={filters.dub}
              onChange={(e) => onUpdateFilters({ dub: e.target.value as DubFilter })}
              className="w-full h-11 sm:h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#181A1E] px-3 text-sm text-stone-900 dark:text-stone-100"
            >
              {DUB_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="sort-select"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
            >
              Sort by
            </label>
            <select
              id="sort-select"
              value={filters.sort}
              onChange={(e) => onUpdateFilters({ sort: e.target.value as SortOption })}
              className="w-full h-11 sm:h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#181A1E] px-3 text-sm text-stone-900 dark:text-stone-100"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {(webStatus || webError) && (
        <p
          role="status"
          data-testid="web-sync-status"
          className={`mt-3 text-xs ${
            webError
              ? 'text-red-700 dark:text-red-400'
              : 'text-[#1D3A72] dark:text-[#8AB0F4]'
          }`}
        >
          {webError || webStatus}
        </p>
      )}

      {/* Genre Filter Bar — swipeable on phone, wrapped on desktop */}
      <div
        className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
        role="group"
        aria-label="Filter by genre"
      >
        {filters.country !== 'All' && (
          <button
            type="button"
            data-testid="active-country-filter"
            onClick={() => onUpdateFilters({ country: 'All' })}
            aria-label={`Clear country filter ${filters.country}`}
            className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#7C5620] bg-[#7C5620]/10 text-[#7C5620] dark:border-[#D4A96A] dark:bg-[#D4A96A]/15 dark:text-[#D4A96A] whitespace-nowrap shrink-0"
          >
            <span>Country: {filters.country}</span>
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        )}
        <span className="text-xs font-medium text-stone-500 dark:text-stone-400 mr-1 shrink-0">
          Genre:
        </span>
        {['All', ...genres].map((genre) => {
          const active = filters.genre === genre;
          return (
            <button
              key={genre}
              type="button"
              aria-pressed={active}
              onClick={() => onUpdateFilters({ genre })}
              className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#1D3A72] bg-[#1D3A72]/10 text-[#1D3A72] dark:border-[#8AB0F4] dark:bg-[#8AB0F4]/15 dark:text-[#8AB0F4]'
                  : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] text-stone-600 dark:text-stone-300 hover:border-stone-300 dark:hover:border-stone-700'
              }`}
            >
              {genre === 'All' ? 'All Genres' : genre}
            </button>
          );
        })}

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            className="ml-auto min-h-[40px] sm:min-h-0 px-2 text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:underline whitespace-nowrap shrink-0"
          >
            Reset all
          </button>
        )}
      </div>

      {/* Customizable Grid Controls & Live Result Count */}
      <GridCustomizer
        prefs={gridPrefs}
        visibleCount={dramas.length}
        totalCount={totalCount}
        onUpdate={onUpdateGridPrefs}
        onReset={onResetGridPrefs}
      />

      {/* Results Grid or Empty State */}
      {dramas.length > 0 ? (
        <>
          <div
            data-testid="catalog-grid"
            data-layout={gridPrefs.layout}
            data-mobile-cols={gridPrefs.mobileColumns}
            data-desktop-cols={gridPrefs.desktopColumns}
            className={getGridContainerClasses(gridPrefs)}
          >
            {dramas.map((drama) => (
              <DramaCard
                key={drama.id}
                drama={drama}
                isSaved={savedIds.has(drama.id)}
                gridPrefs={gridPrefs}
                onOpenDetail={onOpenDetail}
                onToggleWatchlist={onToggleWatchlist}
              />
            ))}
          </div>

          {/* Live Web Archive Expansion Footer Bar */}
          <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-stone-200 dark:border-stone-800 pt-6">
            <div>
              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                Looking for even more dramas from 2000 through 2026?
              </p>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                {hasMoreArchiveBatches
                  ? `Next live TVMaze archive batch: ${nextBatchLabel}. Synced titles stay saved in this browser.`
                  : `All curated eras plus ${webLibraryCount} live web titles are indexed. Use Search Web above for any specific title.`}
              </p>
            </div>
            {hasMoreArchiveBatches && (
              <button
                type="button"
                onClick={handleSyncWebArchiveBatch}
                disabled={syncBusy}
                className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:hover:bg-[#A6C4F8] px-4 py-2 text-xs font-medium text-white dark:text-[#0E131D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {syncBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <DownloadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{syncBusy ? 'Loading batch...' : `Sync ${nextBatchLabel}`}</span>
              </button>
            )}
          </div>
        </>
      ) : (
        <div
          data-testid="catalog-empty"
          className="mt-10 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] rounded-md px-6 py-12 text-center"
        >
          <h3 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
            No matching dramas in this filter
          </h3>
          <p className="mt-2 max-w-md mx-auto text-sm text-stone-600 dark:text-stone-400">
            Try clearing your search term, clicking Search Web to check TVMaze for live titles, or resetting your active filters.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[44px] sm:min-h-0 px-4 py-2 text-sm font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md transition-colors"
            >
              Clear filters
            </button>
            {filters.query.trim().length >= 2 && (
              <button
                type="button"
                onClick={handleWebSearch}
                disabled={webBusy}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 text-sm font-medium text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                Search live web archive
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
