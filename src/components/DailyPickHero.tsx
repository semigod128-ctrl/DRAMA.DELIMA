import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { HERO_FEATURE_IMAGE } from '../data/dramas';
import type { Drama } from '../types/drama';
import { formatDubSummary } from '../utils/catalog';
import {
  formatBroadcastDaysAndTime,
  formatViewerLocalSlot,
  getNextDailyPickCountdown,
} from '../utils/schedule';
import { DramaArtwork } from './DramaArtwork';

interface DailyPickHeroProps {
  drama: Drama;
  dayOffset: number;
  onStepDay: (delta: number) => void;
  onResetToday: () => void;
  onOpenDetail: (drama: Drama) => void;
  isSaved: boolean;
  onToggleWatchlist: (drama: Drama) => void;
}

export function DailyPickHero({
  drama,
  dayOffset,
  onStepDay,
  onResetToday,
  onOpenDetail,
  isSaved,
  onToggleWatchlist,
}: DailyPickHeroProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const displayDate = new Date(now);
  displayDate.setDate(displayDate.getDate() + dayOffset);
  const formattedIssueDate = displayDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const nextPickCountdown = getNextDailyPickCountdown(now);
  const regionalSlot = formatBroadcastDaysAndTime(drama.broadcastSlot);
  const localSlot = formatViewerLocalSlot(drama.broadcastSlot, now);

  return (
    <section aria-labelledby="daily-pick-heading" className="pt-4 pb-8 sm:pt-10 sm:pb-14">
      {/* Editorial Dateline, Live Next-Pick Countdown & Issue Controls */}
      <div className="flex items-center justify-between gap-2.5 sm:gap-3 border-b border-stone-200 dark:border-stone-800 pb-3 text-xs text-stone-500 dark:text-stone-400">
        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-mono uppercase tracking-[0.14em] text-[#7C5620] dark:text-[#D4A96A]">
            {dayOffset === 0 ? "Today's Pick" : 'Archive Pick'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{formattedIssueDate}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] sm:text-xs tabular-nums text-stone-600 dark:text-stone-300">
            <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#7C5620] dark:text-[#D4A96A]" aria-hidden="true" />
            <span>Next pick in {nextPickCountdown.formatted}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {dayOffset !== 0 && (
            <button
              type="button"
              onClick={onResetToday}
              className="min-h-[44px] sm:min-h-0 px-2.5 py-1 text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:underline whitespace-nowrap"
            >
              Today
            </button>
          )}
          <button
            type="button"
            onClick={() => onStepDay(-1)}
            aria-label="Previous daily pick"
            className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-md border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStepDay(1)}
            aria-label="Next daily pick"
            className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-md border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors active:scale-95"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Balanced 2-Column Editorial Hero */}
      <div className="mt-6 sm:mt-7 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
        <figure className="lg:col-span-7 flex flex-col">
          <div className="group flex-1 overflow-hidden rounded-md border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900">
            <DramaArtwork
              drama={drama}
              fallbackHeroImage={HERO_FEATURE_IMAGE}
              aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[380px]"
              preferLandscape
              priority
            />
          </div>
          <figcaption className="mt-2.5 font-serif text-xs italic text-stone-500 dark:text-stone-400">
            {drama.imageCaption ||
              `Plate ${drama.accessionNo} — ${drama.region} television archive (${drama.network}, ${drama.year}).`}
          </figcaption>
        </figure>

        <div className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              <span>{drama.region}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{drama.country}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{formatDubSummary(drama.dubs)}</span>
            </p>

            <h1
              id="daily-pick-heading"
              className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-[1.12] tracking-tight text-stone-950 dark:text-stone-100 headline-balance"
            >
              {drama.title}
            </h1>

            <p className="mt-2 font-serif text-base italic text-stone-600 dark:text-stone-400">
              {drama.originalTitle} — directed by {drama.director}
            </p>

            <p className="mt-4 sm:mt-5 text-[15px] leading-[1.7] text-stone-700 dark:text-stone-300">
              {drama.editorialNote}
            </p>

            <p className="mt-3.5 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              <strong className="font-medium text-stone-900 dark:text-stone-200">Audio guide: </strong>
              {drama.dubDetails}
            </p>

            <p className="mt-2.5 text-xs text-stone-500 dark:text-stone-400">
              <strong className="font-medium text-stone-800 dark:text-stone-200">
                Broadcast slot:{' '}
              </strong>
              <span className="font-mono">{regionalSlot}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>Your time: {localSlot}</span>
            </p>
          </div>

          <div className="mt-6 sm:mt-7 pt-5 border-t border-stone-200 dark:border-stone-800">
            <dl className="grid grid-cols-3 gap-4 text-xs">
              <div>
                <dt className="text-stone-500 dark:text-stone-400">Rating</dt>
                <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100">
                  {drama.rating.toFixed(1)} / 10
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 dark:text-stone-400">Run</dt>
                <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100">
                  {drama.episodes} eps
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 dark:text-stone-400">Network</dt>
                <dd className="mt-0.5 text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                  {drama.network}
                </dd>
              </div>
            </dl>

            <div className="mt-5 sm:mt-6 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onOpenDetail(drama)}
                className="min-h-[44px] sm:min-h-0 px-4 sm:px-5 py-2.5 text-sm font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] dark:hover:bg-[#A3C2F7] rounded-md transition-colors duration-150 whitespace-nowrap active:scale-[0.98]"
              >
                Read review
              </button>
              <button
                type="button"
                aria-pressed={isSaved}
                onClick={() => onToggleWatchlist(drama)}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2.5 text-sm font-medium text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors duration-150 whitespace-nowrap active:scale-[0.98]"
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-[#1D3A72] dark:text-[#8AB0F4]" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                    <span>Watchlist</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
