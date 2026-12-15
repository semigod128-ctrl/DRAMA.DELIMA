import { useEffect, useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, CalendarClock, Clock } from 'lucide-react';
import type { Drama, FeedItem, RegionFilter } from '../types/drama';
import { formatDubSummary } from '../utils/catalog';
import {
  formatBroadcastDaysAndTime,
  formatViewerLocalSlot,
  getNextBroadcastCountdown,
  getNextDailyPickCountdown,
  getNextUpcomingDrama,
} from '../utils/schedule';
import { DramaArtwork } from './DramaArtwork';

interface DailyFeedViewProps {
  feedItems: FeedItem[];
  regionFilter: RegionFilter;
  onChangeRegion: (region: RegionFilter) => void;
  dramasById: ReadonlyMap<string, Drama>;
  savedIds: ReadonlySet<string>;
  onOpenDetail: (drama: Drama) => void;
  onToggleWatchlist: (drama: Drama) => void;
}

const REGIONS: RegionFilter[] = ['All', 'Pakistani', 'Turkish', 'Middle Eastern'];

export function DailyFeedView({
  feedItems,
  regionFilter,
  onChangeRegion,
  dramasById,
  savedIds,
  onOpenDetail,
  onToggleWatchlist,
}: DailyFeedViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const feedDramas = useMemo(() => {
    const list: Drama[] = [];
    for (const item of feedItems) {
      const d = dramasById.get(item.dramaId);
      if (d) list.push(d);
    }
    return list;
  }, [feedItems, dramasById]);

  const dailyPickCountdown = getNextDailyPickCountdown(now);
  const nextUpcoming = useMemo(() => getNextUpcomingDrama(feedDramas, now), [feedDramas, now]);

  const leadItem = feedItems[0] ?? null;
  const archiveItems = feedItems.slice(1);

  return (
    <section aria-labelledby="daily-feed-heading" className="pt-6 sm:pt-8 pb-16">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6">
        <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#7C5620] dark:text-[#D4A96A]">
          Editorial Dispatches &amp; Airing Desk
        </p>
        <h1
          id="daily-feed-heading"
          className="mt-2 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-950 dark:text-stone-100 headline-balance"
        >
          Daily Feed, Timings &amp; Countdowns
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm sm:text-base leading-relaxed text-stone-600 dark:text-stone-400">
          Live airing and dub-drop countdowns across Islamabad (PKT), Istanbul (TRT), Riyadh (AST), and Cairo (EET), paired with our chronological dubbing dispatches.
        </p>

        {/* Live Broadcast & Daily Pick Countdown Strip */}
        <div
          data-testid="feed-countdown-strip"
          className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4"
        >
          <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <Clock className="h-3.5 w-3.5 text-[#7C5620] dark:text-[#D4A96A]" aria-hidden="true" />
              <span className="font-mono uppercase tracking-[0.12em]">
                Next Daily Pick Rotation
              </span>
            </div>
            <p
              data-testid="daily-pick-countdown"
              className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-stone-950 dark:text-stone-100"
            >
              {dailyPickCountdown.formatted}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Rotates automatically at local midnight with a fresh regional selection.
            </p>
          </div>

          {nextUpcoming && (
            <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span className="inline-flex items-center gap-2">
                  <CalendarClock
                    className="h-3.5 w-3.5 text-[#1D3A72] dark:text-[#8AB0F4]"
                    aria-hidden="true"
                  />
                  <span className="font-mono uppercase tracking-[0.12em]">
                    Next Scheduled Broadcast
                  </span>
                </span>
                <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400">
                  {nextUpcoming.drama.broadcastSlot.tzLabel}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <p
                  data-testid="next-broadcast-countdown"
                  className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-[#1D3A72] dark:text-[#8AB0F4]"
                >
                  {nextUpcoming.countdown.formatted}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenDetail(nextUpcoming.drama)}
                  className="text-xs font-medium text-stone-800 dark:text-stone-200 hover:text-[#1D3A72] dark:hover:text-[#8AB0F4] underline underline-offset-2 truncate max-w-[200px]"
                >
                  {nextUpcoming.drama.title}
                </button>
              </div>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400 truncate">
                {formatBroadcastDaysAndTime(nextUpcoming.drama.broadcastSlot)} · Your time:{' '}
                {formatViewerLocalSlot(nextUpcoming.drama.broadcastSlot, now)}
              </p>
            </div>
          )}
        </div>

        {/* Region Filter Strip — swipeable single row on phone */}
        <div
          role="group"
          aria-label="Filter daily feed by region"
          className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          {REGIONS.map((region) => {
            const active = regionFilter === region;
            return (
              <button
                key={region}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeRegion(region)}
                className={`min-h-[44px] sm:min-h-0 px-3.5 py-2 text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
                }`}
              >
                {region === 'All' ? 'All Dispatches' : region}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tier 1: Lead Editorial Dispatch */}
      {leadItem &&
        (() => {
          const leadDrama = dramasById.get(leadItem.dramaId);
          if (!leadDrama) return null;
          const isSaved = savedIds.has(leadDrama.id);
          const leadCountdown = getNextBroadcastCountdown(leadDrama.broadcastSlot, now);
          const leadSlotText = formatBroadcastDaysAndTime(leadDrama.broadcastSlot);
          const leadLocalText = formatViewerLocalSlot(leadDrama.broadcastSlot, now);

          return (
            <article className="mt-7 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] rounded-md p-5 sm:p-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-4">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(leadDrama)}
                    aria-label={`Open review for ${leadDrama.title}`}
                    className="block w-full overflow-hidden rounded-md border border-stone-200 dark:border-stone-800"
                  >
                    <DramaArtwork drama={leadDrama} aspectClass="aspect-[4/3]" />
                  </button>
                </div>

                <div className="md:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono uppercase tracking-wider text-[#7C5620] dark:text-[#D4A96A]">
                        {leadItem.dateLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{leadItem.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadItem.region}</span>
                    </div>
                    <span className="font-mono tabular-nums">{leadItem.accessionNo}</span>
                  </div>

                  <h2 className="mt-2.5 font-serif text-2xl sm:text-3xl font-semibold text-stone-950 dark:text-stone-100 headline-balance">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(leadDrama)}
                      className="text-left hover:text-[#1D3A72] dark:hover:text-[#8AB0F4] transition-colors"
                    >
                      {leadItem.headline}
                    </button>
                  </h2>

                  <p className="mt-1.5 font-serif text-sm italic text-stone-500 dark:text-stone-400">
                    {leadItem.title} ({leadItem.originalTitle}) — {leadItem.country} ·{' '}
                    {formatDubSummary(leadItem.dubs)}
                  </p>

                  <p className="mt-3.5 text-[15px] leading-relaxed text-stone-700 dark:text-stone-300">
                    {leadItem.note} {leadDrama.editorialNote}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-stone-200/80 dark:border-stone-800 pt-3.5 text-xs text-stone-600 dark:text-stone-400">
                    <span>
                      <strong className="font-medium text-stone-900 dark:text-stone-200">
                        Timing:{' '}
                      </strong>
                      <span className="font-mono">{leadSlotText}</span> ({leadLocalText} local)
                    </span>
                    <span className="font-mono font-medium tabular-nums text-[#1D3A72] dark:text-[#8AB0F4]">
                      Next window in {leadCountdown.shortFormatted}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(leadDrama)}
                      className="min-h-[44px] sm:min-h-0 px-4 py-2 text-sm font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md transition-colors whitespace-nowrap"
                    >
                      Read full review
                    </button>
                    <button
                      type="button"
                      aria-pressed={isSaved}
                      onClick={() => onToggleWatchlist(leadDrama)}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-stone-700 dark:text-stone-200 border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors whitespace-nowrap"
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck
                            className="h-4 w-4 text-[#1D3A72] dark:text-[#8AB0F4]"
                            aria-hidden="true"
                          />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-4 w-4" aria-hidden="true" />
                          <span>Save to watchlist</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })()}

      {/* Tier 2 & 3: Chronological Broadsheet Archive Rows with Timings & Live Countdowns */}
      <ol
        data-testid="feed-list"
        className="mt-8 divide-y divide-stone-200 dark:divide-stone-800 border-t border-b border-stone-200 dark:border-stone-800"
      >
        {archiveItems.map((item) => {
          const drama = dramasById.get(item.dramaId);
          if (!drama) return null;
          const isSaved = savedIds.has(drama.id);
          const slotCountdown = getNextBroadcastCountdown(drama.broadcastSlot, now);
          const regionalSlot = formatBroadcastDaysAndTime(drama.broadcastSlot);
          const localSlot = formatViewerLocalSlot(drama.broadcastSlot, now);

          return (
            <li
              key={item.dramaId}
              className="py-5 sm:py-6 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start"
            >
              <div className="md:col-span-3 flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenDetail(drama)}
                  aria-label={`Inspect ${drama.title}`}
                  className="w-16 shrink-0 overflow-hidden rounded border border-stone-200 dark:border-stone-800"
                >
                  <DramaArtwork drama={drama} aspectClass="aspect-[3/4]" compact />
                </button>
                <div className="min-w-0 text-xs text-stone-500 dark:text-stone-400">
                  <p className="font-mono font-medium text-stone-800 dark:text-stone-200">
                    {item.dateLabel}
                  </p>
                  <p className="mt-1">
                    {item.category} · {item.region}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-stone-700 dark:text-stone-300">
                    {regionalSlot}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#1D3A72] dark:text-[#8AB0F4]">
                    In {slotCountdown.shortFormatted}
                  </p>
                </div>
              </div>

              <div className="md:col-span-7">
                <h3 className="font-serif text-xl font-semibold text-stone-950 dark:text-stone-100 leading-snug">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(drama)}
                    className="text-left hover:text-[#1D3A72] dark:hover:text-[#8AB0F4] transition-colors"
                  >
                    {item.headline}
                  </button>
                </h3>
                <p className="mt-1 text-xs font-medium text-[#7C5620] dark:text-[#D4A96A]">
                  {item.title} · {formatDubSummary(item.dubs)} ·{' '}
                  <span className="font-mono text-stone-500 dark:text-stone-400">
                    {item.rating.toFixed(1)}/10
                  </span>
                </p>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                  {item.note}
                </p>
                <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
                  {drama.broadcastSlot.slotNote} · Local time: {localSlot}
                </p>
              </div>

              <div className="md:col-span-2 flex md:flex-col items-center md:items-end justify-start gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenDetail(drama)}
                  className="min-h-[40px] sm:min-h-0 inline-flex items-center text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:underline whitespace-nowrap"
                >
                  Read review
                </button>
                <button
                  type="button"
                  aria-pressed={isSaved}
                  onClick={() => onToggleWatchlist(drama)}
                  className="min-h-[40px] sm:min-h-0 inline-flex items-center text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100 whitespace-nowrap"
                >
                  {isSaved ? 'Saved in watchlist' : 'Save'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
