import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Drama, WatchStatus, WatchlistEntry } from '../types/drama';
import type { CloudUser } from '../lib/firebase';
import { formatDubSummary } from '../utils/catalog';

interface WatchlistViewProps {
  entries: WatchlistEntry[];
  dramasById: ReadonlyMap<string, Drama>;
  user: CloudUser | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenDetail: (drama: Drama) => void;
  onUpdateEntry: (
    dramaId: string,
    patch: Pick<WatchlistEntry, 'watchStatus' | 'userRating' | 'episodesWatched' | 'notes'>
  ) => void;
  onRemoveEntry: (dramaId: string) => void;
  onBrowseCatalog: () => void;
}

const STATUS_TABS: Array<{ id: 'all' | WatchStatus; label: string }> = [
  { id: 'all', label: 'All saved' },
  { id: 'watching', label: 'Watching' },
  { id: 'plan', label: 'Plan to watch' },
  { id: 'completed', label: 'Completed' },
  { id: 'dropped', label: 'Dropped' },
];

function WatchlistRow({
  entry,
  drama,
  onOpenDetail,
  onUpdateEntry,
  onRemoveEntry,
}: {
  entry: WatchlistEntry;
  drama?: Drama;
  onOpenDetail: (drama: Drama) => void;
  onUpdateEntry: WatchlistViewProps['onUpdateEntry'];
  onRemoveEntry: (dramaId: string) => void;
}) {
  const [watchStatus, setWatchStatus] = useState<WatchStatus>(entry.watchStatus);
  const [episodesWatched, setEpisodesWatched] = useState<number>(entry.episodesWatched);
  const [userRating, setUserRating] = useState<number>(entry.userRating);
  const [notes, setNotes] = useState<string>(entry.notes);
  const [savedToast, setSavedToast] = useState<string>('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const clampedEps = Math.max(0, Math.min(entry.episodes, episodesWatched));
    const finalEps = watchStatus === 'completed' && clampedEps === 0 ? entry.episodes : clampedEps;
    setEpisodesWatched(finalEps);
    onUpdateEntry(entry.dramaId, {
      watchStatus,
      episodesWatched: finalEps,
      userRating,
      notes: notes.trim().slice(0, 500),
    });
    setSavedToast('Progress saved');
    window.setTimeout(() => setSavedToast(''), 2200);
  };

  return (
    <li
      data-testid="watchlist-item"
      className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] rounded-md p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            <span>{entry.region}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="font-mono tabular-nums">{entry.year}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{entry.network}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{formatDubSummary(entry.dubs)}</span>
          </p>

          <h2 className="mt-1.5 font-serif text-xl sm:text-2xl font-semibold text-stone-950 dark:text-stone-100">
            {drama ? (
              <button
                type="button"
                onClick={() => onOpenDetail(drama)}
                className="text-left hover:text-[#1D3A72] dark:hover:text-[#8AB0F4] transition-colors"
              >
                {entry.title}
              </button>
            ) : (
              entry.title
            )}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => onRemoveEntry(entry.dramaId)}
          aria-label={`Remove ${entry.title} from watchlist`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-700 rounded-md hover:text-red-700 hover:border-red-300 dark:hover:text-red-400 dark:hover:border-red-800 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remove</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
        <div className="sm:col-span-3">
          <label
            htmlFor={`status-${entry.dramaId}`}
            className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
          >
            Watch status
          </label>
          <select
            id={`status-${entry.dramaId}`}
            value={watchStatus}
            onChange={(e) => setWatchStatus(e.target.value as WatchStatus)}
            className="w-full h-9 rounded-md border border-stone-300 dark:border-stone-700 bg-[#F9F8F4] dark:bg-[#111214] px-2.5 text-sm text-stone-900 dark:text-stone-100"
          >
            <option value="plan">Plan to watch</option>
            <option value="watching">Watching</option>
            <option value="completed">Completed</option>
            <option value="dropped">Dropped</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor={`eps-${entry.dramaId}`}
            className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
          >
            Episodes ({entry.episodes} total)
          </label>
          <input
            id={`eps-${entry.dramaId}`}
            type="number"
            min={0}
            max={entry.episodes}
            value={episodesWatched}
            onChange={(e) => setEpisodesWatched(Number(e.target.value) || 0)}
            className="w-full h-9 rounded-md border border-stone-300 dark:border-stone-700 bg-[#F9F8F4] dark:bg-[#111214] px-2.5 font-mono text-sm tabular-nums text-stone-900 dark:text-stone-100"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`rating-${entry.dramaId}`}
            className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
          >
            Your rating
          </label>
          <select
            id={`rating-${entry.dramaId}`}
            value={userRating}
            onChange={(e) => setUserRating(Number(e.target.value))}
            className="w-full h-9 rounded-md border border-stone-300 dark:border-stone-700 bg-[#F9F8F4] dark:bg-[#111214] px-2.5 font-mono text-sm tabular-nums text-stone-900 dark:text-stone-100"
          >
            <option value={0}>Unrated</option>
            {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} / 10
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-4 flex items-center justify-end gap-3">
          {savedToast && (
            <span role="status" className="text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4]">
              {savedToast}
            </span>
          )}
          <button
            type="submit"
            className="h-9 px-4 text-xs font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md transition-colors whitespace-nowrap"
          >
            Save progress
          </button>
        </div>

        <div className="sm:col-span-12">
          <label
            htmlFor={`notes-${entry.dramaId}`}
            className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
          >
            Personal notes
          </label>
          <input
            id={`notes-${entry.dramaId}`}
            type="text"
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Episode reminder, favorite Urdu dub voice, or thoughts..."
            className="w-full h-9 rounded-md border border-stone-300 dark:border-stone-700 bg-[#F9F8F4] dark:bg-[#111214] px-3 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400"
          />
        </div>
      </form>
    </li>
  );
}

export function WatchlistView({
  entries,
  dramasById,
  user,
  authBusy,
  onSignIn,
  onSignOut,
  onOpenDetail,
  onUpdateEntry,
  onRemoveEntry,
  onBrowseCatalog,
}: WatchlistViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | WatchStatus>('all');

  const filtered =
    statusFilter === 'all'
      ? entries
      : entries.filter((item) => item.watchStatus === statusFilter);

  return (
    <section aria-labelledby="watchlist-heading" className="pt-8 pb-16">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6">
        <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#7C5620] dark:text-[#D4A96A]">
          Personal Shelf
        </p>
        <h1
          id="watchlist-heading"
          className="mt-2 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-950 dark:text-stone-100"
        >
          Your Watchlist
        </h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base text-stone-600 dark:text-stone-400">
          Keep track of Pakistani, Turkish, and Middle Eastern dramas you plan to watch, episode progress, personal scores, and notes.
        </p>
      </div>

      {/* Quiet Sync Strip */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] rounded-md px-5 py-4">
        {user ? (
          <>
            <div>
              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                Signed in as {user.displayName}
              </p>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                {entries.length} saved · Synced to your Google account across devices
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <div>
              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                Saved in this browser
              </p>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                Sign in with Google to sync your saved dramas, episode counts, and notes across devices.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md transition-colors whitespace-nowrap"
            >
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </>
        )}
      </div>

      {entries.length > 0 && (
        <div
          role="group"
          aria-label="Filter watchlist shelf"
          className="mt-6 flex flex-wrap items-center gap-1.5"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const count =
              tab.id === 'all'
                ? entries.length
                : entries.filter((e) => e.watchStatus === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
                }`}
              >
                <span>{tab.label}</span>
                <span className="ml-1.5 font-mono tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {filtered.length > 0 ? (
        <ul data-testid="watchlist-list" className="mt-6 space-y-4">
          {filtered.map((entry) => (
            <WatchlistRow
              key={`${entry.dramaId}-${entry.updatedAtMs}`}
              entry={entry}
              drama={dramasById.get(entry.dramaId)}
              onOpenDetail={onOpenDetail}
              onUpdateEntry={onUpdateEntry}
              onRemoveEntry={onRemoveEntry}
            />
          ))}
        </ul>
      ) : (
        <div
          data-testid="watchlist-empty"
          className="mt-8 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] rounded-md px-6 py-12 text-center"
        >
          <h2 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
            {entries.length === 0 ? 'Your watchlist is empty' : 'No dramas in this status'}
          </h2>
          <p className="mt-2 max-w-md mx-auto text-sm text-stone-600 dark:text-stone-400">
            {entries.length === 0
              ? 'Save any drama from the Daily Pick, Catalog, or Daily Feed to keep track of episodes and notes.'
              : 'Choose another watch status filter above or add more dramas from the catalog.'}
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md transition-colors"
          >
            Browse the catalog
          </button>
        </div>
      )}
    </section>
  );
}
