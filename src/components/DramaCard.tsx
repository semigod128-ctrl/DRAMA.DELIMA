import { Bookmark, BookmarkCheck } from 'lucide-react';
import type { Drama, GridPreferences } from '../types/drama';
import { formatDubSummary } from '../utils/catalog';
import { getPosterAspectClass } from '../utils/gridPreferences';
import { formatBroadcastDaysAndTime } from '../utils/schedule';
import { DramaArtwork } from './DramaArtwork';

interface DramaCardProps {
  drama: Drama;
  isSaved: boolean;
  gridPrefs: GridPreferences;
  onOpenDetail: (drama: Drama) => void;
  onToggleWatchlist: (drama: Drama) => void;
}

export function DramaCard({
  drama,
  isSaved,
  gridPrefs,
  onOpenDetail,
  onToggleWatchlist,
}: DramaCardProps) {
  const isCompact = gridPrefs.density === 'compact';
  const isPhonePosterWall = gridPrefs.layout === 'grid' && gridPrefs.mobileColumns === 3;
  const isPhoneTwoCol = gridPrefs.layout === 'grid' && gridPrefs.mobileColumns === 2;

  // MODE A: Editorial Horizontal List Row (fast scanning on phone & desktop)
  if (gridPrefs.layout === 'list') {
    return (
      <article
        data-testid="drama-card"
        data-layout="list"
        className={`group flex items-stretch gap-3.5 sm:gap-5 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] rounded-md overflow-hidden transition-colors duration-150 hover:border-stone-300 dark:hover:border-stone-700 ${
          isCompact ? 'p-2.5 sm:p-3.5' : 'p-3.5 sm:p-4'
        }`}
      >
        <button
          type="button"
          onClick={() => onOpenDetail(drama)}
          aria-label={`Read editorial review for ${drama.title}`}
          className={`shrink-0 overflow-hidden rounded border border-stone-200 dark:border-stone-800 focus-visible:outline-offset-[-2px] ${
            isCompact ? 'w-16 sm:w-20' : 'w-20 sm:w-24'
          }`}
        >
          <DramaArtwork drama={drama} aspectClass="aspect-[2/3]" compact />
        </button>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <p className="text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 truncate">
              <span>{drama.region}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span className="font-mono tabular-nums">{drama.year}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{drama.genres.slice(0, 2).join(', ')}</span>
            </p>

            <h3
              className={`mt-1 font-serif font-semibold leading-snug text-stone-950 dark:text-stone-100 ${
                isCompact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenDetail(drama)}
                className="text-left hover:text-[#1D3A72] dark:hover:text-[#8AB0F4] transition-colors duration-150 line-clamp-1"
              >
                {drama.title}
              </button>
            </h3>

            {gridPrefs.showSynopsis && (
              <p
                className={`mt-1 text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-stone-400 ${
                  isCompact ? 'line-clamp-1 sm:line-clamp-2' : 'line-clamp-2'
                }`}
              >
                {drama.synopsis}
              </p>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/70 dark:border-stone-800/80 pt-2">
            <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
              <span className="font-mono font-semibold tabular-nums text-stone-900 dark:text-stone-100">
                {drama.rating.toFixed(1)}
              </span>
              <span aria-hidden="true" className="text-stone-400">·</span>
              <span className="font-mono tabular-nums text-stone-600 dark:text-stone-400">
                {drama.episodes} eps
              </span>
              {gridPrefs.showDubs && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-stone-400">·</span>
                  <span className="hidden sm:inline font-medium text-[#7C5620] dark:text-[#D4A96A] truncate">
                    {formatDubSummary(drama.dubs)}
                  </span>
                </>
              )}
              {gridPrefs.showSchedule && (
                <>
                  <span aria-hidden="true" className="hidden md:inline text-stone-400">·</span>
                  <span className="hidden md:inline font-mono text-[11px] text-stone-500 dark:text-stone-400">
                    {formatBroadcastDaysAndTime(drama.broadcastSlot)}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenDetail(drama)}
                className="min-h-[40px] sm:min-h-0 px-2 text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:underline whitespace-nowrap"
              >
                Read review
              </button>
              <button
                type="button"
                aria-pressed={isSaved}
                aria-label={
                  isSaved
                    ? `Remove ${drama.title} from watchlist`
                    : `Save ${drama.title} to watchlist`
                }
                onClick={() => onToggleWatchlist(drama)}
                className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md text-stone-500 hover:text-stone-900 hover:bg-stone-100 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors active:scale-95"
              >
                {isSaved ? (
                  <BookmarkCheck
                    className="h-4 w-4 text-[#1D3A72] dark:text-[#8AB0F4]"
                    aria-hidden="true"
                  />
                ) : (
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  // MODE B: Customizable Card Grid (responsive 1/2/3 cols on phone, 2/3/4 cols on desktop)
  const useFullBleedArtwork =
    gridPrefs.posterAspect === 'portrait' || isPhonePosterWall;

  const artworkAspect = isPhonePosterWall
    ? 'aspect-[2/3]'
    : getPosterAspectClass(gridPrefs.posterAspect);

  const cardPadding = isPhonePosterWall
    ? isCompact
      ? 'p-2 sm:p-3.5'
      : 'p-2.5 sm:p-4'
    : isPhoneTwoCol
      ? isCompact
        ? 'p-2.5 sm:p-4'
        : 'p-3 sm:p-5'
      : isCompact
        ? 'p-3.5 sm:p-4'
        : 'p-4 sm:p-5';

  const titleClasses = isPhonePosterWall
    ? 'mt-1 font-serif text-[13px] sm:text-lg font-semibold leading-snug text-stone-950 dark:text-stone-100 line-clamp-2'
    : isPhoneTwoCol
      ? isCompact
        ? 'mt-1 font-serif text-[15px] sm:text-lg font-semibold leading-snug text-stone-950 dark:text-stone-100 line-clamp-2'
        : 'mt-1 font-serif text-base sm:text-xl font-semibold leading-snug text-stone-950 dark:text-stone-100 line-clamp-2'
      : isCompact
        ? 'mt-1 font-serif text-lg font-semibold leading-snug text-stone-950 dark:text-stone-100'
        : 'mt-1.5 font-serif text-xl font-semibold leading-snug text-stone-950 dark:text-stone-100';

  return (
    <article
      data-testid="drama-card"
      data-layout="grid"
      className="group flex flex-col border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] rounded-md overflow-hidden transition-colors duration-150 hover:border-stone-300 dark:hover:border-stone-700"
    >
      <button
        type="button"
        onClick={() => onOpenDetail(drama)}
        aria-label={`Read editorial review for ${drama.title}`}
        className="relative block w-full text-left focus-visible:outline-offset-[-2px]"
      >
        <DramaArtwork
          drama={drama}
          aspectClass={artworkAspect}
          compact={useFullBleedArtwork}
        />
        {/* Clean corner rating index when full-bleed portrait poster is active */}
        {useFullBleedArtwork && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 z-10 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-white/95 backdrop-blur-[2px]"
          >
            {drama.rating.toFixed(1)}
          </span>
        )}
      </button>

      <div className={`flex flex-1 flex-col ${cardPadding}`}>
        {/* Unboxed quiet 1-line metadata kicker (zero pills) */}
        <p
          className={`text-stone-500 dark:text-stone-400 truncate ${
            isPhonePosterWall ? 'text-[10px] sm:text-xs' : 'text-[11px] sm:text-xs'
          }`}
        >
          <span>{drama.region === 'Middle Eastern' && isPhonePosterWall ? 'MENA' : drama.region}</span>
          <span aria-hidden="true" className="mx-1 sm:mx-1.5">·</span>
          <span className="font-mono tabular-nums">{drama.year}</span>
          {!isPhonePosterWall && (
            <>
              <span aria-hidden="true" className="hidden sm:inline mx-1.5">·</span>
              <span className="hidden sm:inline">{drama.genres.slice(0, 2).join(', ')}</span>
            </>
          )}
        </p>

        <h3 className={titleClasses}>
          <button
            type="button"
            onClick={() => onOpenDetail(drama)}
            className="text-left hover:text-[#1D3A72] dark:hover:text-[#8AB0F4] transition-colors duration-150"
          >
            {drama.title}
          </button>
        </h3>

        {gridPrefs.showSynopsis && !isPhonePosterWall && (
          <p
            className={`mt-1.5 sm:mt-2 leading-relaxed text-stone-600 dark:text-stone-400 ${
              isPhoneTwoCol
                ? 'hidden sm:block text-sm line-clamp-2'
                : isCompact
                  ? 'text-xs sm:text-sm line-clamp-2'
                  : 'text-sm line-clamp-3'
            }`}
          >
            {drama.synopsis}
          </p>
        )}

        <div className={`mt-auto ${isPhonePosterWall ? 'pt-2 sm:pt-3' : 'pt-3 sm:pt-4'}`}>
          {gridPrefs.showDubs && !isPhonePosterWall && (
            <p className="text-[11px] sm:text-xs font-medium text-[#7C5620] dark:text-[#D4A96A] truncate">
              {formatDubSummary(drama.dubs)}
            </p>
          )}

          {gridPrefs.showSchedule && !isPhonePosterWall && (
            <p
              className={`mt-0.5 font-mono text-[10px] sm:text-[11px] text-stone-500 dark:text-stone-400 truncate ${
                isPhoneTwoCol ? 'hidden sm:block' : ''
              }`}
            >
              {formatBroadcastDaysAndTime(drama.broadcastSlot)}
            </p>
          )}

          <div
            className={`flex items-center justify-between border-t border-stone-200/80 dark:border-stone-800 text-stone-600 dark:text-stone-400 ${
              isPhonePosterWall
                ? 'mt-1.5 pt-1.5 text-[11px] sm:mt-2.5 sm:pt-2 sm:text-xs'
                : 'mt-2.5 sm:mt-3 pt-2 sm:pt-2.5 text-xs'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 font-mono tabular-nums min-w-0">
              <span className="font-medium text-stone-900 dark:text-stone-100">
                {drama.rating.toFixed(1)}
              </span>
              {!isPhonePosterWall && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{drama.episodes} eps</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenDetail(drama)}
                className={`${
                  isPhoneTwoCol || isPhonePosterWall ? 'hidden sm:inline-flex' : 'inline-flex'
                } min-h-[40px] sm:min-h-0 items-center px-1.5 text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:underline whitespace-nowrap`}
              >
                Read review
              </button>
              <button
                type="button"
                aria-pressed={isSaved}
                aria-label={
                  isSaved
                    ? `Remove ${drama.title} from watchlist`
                    : `Save ${drama.title} to watchlist`
                }
                onClick={() => onToggleWatchlist(drama)}
                className={`inline-flex items-center justify-center rounded-md text-stone-500 hover:text-stone-900 hover:bg-stone-100 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors active:scale-95 ${
                  isPhonePosterWall
                    ? 'h-8 w-8 sm:h-8 sm:w-8'
                    : 'h-10 w-10 sm:h-8 sm:w-8'
                }`}
              >
                {isSaved ? (
                  <BookmarkCheck
                    className="h-4 w-4 text-[#1D3A72] dark:text-[#8AB0F4]"
                    aria-hidden="true"
                  />
                ) : (
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
