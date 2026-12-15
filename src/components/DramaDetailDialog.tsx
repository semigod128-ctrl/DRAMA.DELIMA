import { useEffect, useRef, useState } from 'react';
import { Bookmark, BookmarkCheck, Check, ExternalLink, Share2, X } from 'lucide-react';
import type { Drama } from '../types/drama';
import { formatDubSummary } from '../utils/catalog';
import { buildShareableDramaUrl } from '../utils/hashRouter';
import {
  formatBroadcastDaysAndTime,
  formatViewerLocalSlot,
  getNextBroadcastCountdown,
} from '../utils/schedule';
import { DramaArtwork } from './DramaArtwork';

interface DramaDetailDialogProps {
  drama: Drama | null;
  isSaved: boolean;
  onClose: () => void;
  onToggleWatchlist: (drama: Drama) => void;
  onShareFeedback?: (message: string) => void;
}

export function DramaDetailDialog({
  drama,
  isSaved,
  onClose,
  onToggleWatchlist,
  onShareFeedback,
}: DramaDetailDialogProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!drama) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearInterval(timer);
    };
  }, [drama, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [drama?.id]);

  if (!drama) {
    return null;
  }

  const handleShare = async () => {
    const shareUrl = buildShareableDramaUrl(window.location.href, drama.id);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('textarea');
        input.value = shareUrl;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      onShareFeedback?.(`Copied share link for ${drama.title}`);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      onShareFeedback?.('Share URL ready in your browser address bar');
    }
  };

  const slotText = formatBroadcastDaysAndTime(drama.broadcastSlot);
  const localSlotText = formatViewerLocalSlot(drama.broadcastSlot, now);
  const countdown = getNextBroadcastCountdown(drama.broadcastSlot, now);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drama-dialog-title"
        className="relative sm:my-auto w-full max-w-3xl max-h-[92vh] sm:max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-md border border-stone-200 dark:border-stone-800 bg-[#F9F8F4] dark:bg-[#141619] text-stone-900 dark:text-stone-100 shadow-2xl"
      >
        {/* Mobile sheet drag-handle cue */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[#F9F8F4] dark:bg-[#141619]">
          <span className="h-1 w-10 rounded-full bg-stone-300 dark:bg-stone-700" aria-hidden="true" />
        </div>

        {/* Top Modal Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 bg-[#F9F8F4]/95 dark:bg-[#141619]/95 backdrop-blur-sm px-5 sm:px-6 py-3 sm:py-4">
          <p className="font-mono text-xs tracking-widest uppercase text-stone-500 dark:text-stone-400 truncate">
            {drama.accessionNo} · {drama.region} Archive
          </p>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close review"
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors shrink-0 active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-8 pb-10">
          <figure>
            <div className="overflow-hidden rounded-md border border-stone-200 dark:border-stone-800">
              <DramaArtwork drama={drama} aspectClass="aspect-[16/9]" preferLandscape priority />
            </div>
            {drama.imageCaption && (
              <figcaption className="mt-2 font-serif text-xs italic text-stone-500 dark:text-stone-400">
                {drama.imageCaption}
              </figcaption>
            )}
          </figure>

          <div className="mt-6">
            <p className="text-xs text-stone-500 dark:text-stone-400">
              <span>{drama.country}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{drama.genres.join(' / ')}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span className="font-mono tabular-nums">{drama.year}</span>
            </p>

            <h2
              id="drama-dialog-title"
              className="mt-2 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-950 dark:text-stone-100 headline-balance"
            >
              {drama.title}
            </h2>
            <p className="mt-1 font-serif text-lg italic text-stone-600 dark:text-stone-400">
              {drama.originalTitle}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-3 pb-6 border-b border-stone-200 dark:border-stone-800">
            <button
              type="button"
              aria-pressed={isSaved}
              onClick={() => onToggleWatchlist(drama)}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                isSaved
                  ? 'border border-[#1D3A72] text-[#1D3A72] dark:border-[#8AB0F4] dark:text-[#8AB0F4] bg-[#1D3A72]/5 dark:bg-[#8AB0F4]/10'
                  : 'bg-[#1D3A72] text-white hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D]'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Saved in watchlist</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>Save to watchlist</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="share-drama-btn"
              onClick={handleShare}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#181A1E] text-stone-800 dark:text-stone-200 hover:border-[#1D3A72] hover:text-[#1D3A72] dark:hover:border-[#8AB0F4] dark:hover:text-[#8AB0F4] transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Share link</span>
                </>
              )}
            </button>

            <div className="text-xs text-stone-600 dark:text-stone-400">
              <span className="font-mono font-medium tabular-nums text-stone-900 dark:text-stone-100">
                {drama.rating.toFixed(1)} / 10
              </span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span className="font-mono tabular-nums">
                {drama.episodes} episodes ({drama.seasonsCount}{' '}
                {drama.seasonsCount === 1 ? 'season' : 'seasons'})
              </span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{drama.status}</span>
            </div>
          </div>

          {/* Editorial Essay */}
          <div className="mt-7 max-w-prose">
            <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-[#7C5620] dark:text-[#D4A96A]">
              Editorial Note
            </h3>
            <p className="mt-3 editorial-dropcap text-[15.5px] leading-[1.78] text-stone-800 dark:text-stone-200">
              {drama.editorialNote}
            </p>

            <h3 className="mt-7 font-mono text-xs uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
              Synopsis
            </h3>
            <p className="mt-2.5 text-[15px] leading-[1.72] text-stone-700 dark:text-stone-300">
              {drama.synopsis}
            </p>
          </div>

          {/* Accession Metadata Grid (dl with hairline dividers) */}
          <dl className="mt-8 border-t border-stone-200 dark:border-stone-800 divide-y divide-stone-200 dark:divide-stone-800 text-sm">
            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
              <dt className="sm:col-span-4 text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Broadcast &amp; Dub Schedule
              </dt>
              <dd className="sm:col-span-8 text-stone-800 dark:text-stone-200">
                <p className="font-mono text-xs sm:text-sm font-medium text-stone-900 dark:text-stone-100">
                  {slotText}
                </p>
                <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">
                  {drama.broadcastSlot.slotNote} · Your local time: {localSlotText} · Next window in{' '}
                  <span className="font-mono font-medium tabular-nums text-[#1D3A72] dark:text-[#8AB0F4]">
                    {countdown.formatted}
                  </span>
                </p>
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
              <dt className="sm:col-span-4 text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Audio &amp; Dubbing
              </dt>
              <dd className="sm:col-span-8 text-stone-800 dark:text-stone-200">
                <p className="font-medium text-[#7C5620] dark:text-[#D4A96A]">
                  {formatDubSummary(drama.dubs)}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  {drama.dubDetails}
                </p>
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
              <dt className="sm:col-span-4 text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Original Language
              </dt>
              <dd className="sm:col-span-8 text-stone-800 dark:text-stone-200">
                {drama.originalLanguage} ({drama.network})
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
              <dt className="sm:col-span-4 text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Lead Cast
              </dt>
              <dd className="sm:col-span-8 text-stone-800 dark:text-stone-200">
                {drama.leadCast.join(', ')}
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
              <dt className="sm:col-span-4 text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Director &amp; Writer
              </dt>
              <dd className="sm:col-span-8 text-stone-800 dark:text-stone-200">
                Directed by {drama.director} · Written by {drama.writer}
              </dd>
            </div>

            <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
              <dt className="sm:col-span-4 text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Where to Watch
              </dt>
              <dd className="sm:col-span-8 flex flex-wrap gap-3">
                {drama.streamingOn.map((service) => (
                  <a
                    key={service}
                    href={`https://www.google.com/search?q=${encodeURIComponent(
                      `watch ${drama.title} ${service} urdu english`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:underline"
                  >
                    <span>{service}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ))}
              </dd>
            </div>
          </dl>
        </div>

        {/* Mobile Sticky Thumb-Zone Action Bar */}
        <div className="sm:hidden sticky bottom-0 z-20 flex items-center gap-2.5 border-t border-stone-200 dark:border-stone-800 bg-[#F9F8F4]/95 dark:bg-[#141619]/95 backdrop-blur-md px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            aria-pressed={isSaved}
            onClick={() => onToggleWatchlist(drama)}
            className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors active:scale-[0.98] whitespace-nowrap ${
              isSaved
                ? 'border border-[#1D3A72] text-[#1D3A72] dark:border-[#8AB0F4] dark:text-[#8AB0F4] bg-[#1D3A72]/5 dark:bg-[#8AB0F4]/10'
                : 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                <span>Saved in watchlist</span>
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                <span>Save to watchlist</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={`Copy share link for ${drama.title}`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 active:scale-[0.98] shrink-0"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-sm font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 active:scale-[0.98] whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
