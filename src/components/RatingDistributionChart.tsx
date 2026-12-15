import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Drama, RatingBucket, RatingRangeFilter, WatchlistEntry } from '../types/drama';
import { buildRatingDistribution } from '../utils/catalog';

interface RatingDistributionChartProps {
  dramas: readonly Drama[];
  watchlist: readonly WatchlistEntry[];
  activeRange: RatingRangeFilter;
  onSelectRange: (range: RatingRangeFilter) => void;
  theme: 'light' | 'dark';
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: RatingBucket }>;
}

function EditorialTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div className="rounded-md border border-stone-200 dark:border-stone-700 bg-[#F9F8F4] dark:bg-[#181A1E] px-3.5 py-2.5 shadow-sm text-xs">
      <p className="font-serif font-semibold text-stone-950 dark:text-stone-100">
        Rating band {item.label}
      </p>
      <p className="mt-1 font-mono tabular-nums text-stone-700 dark:text-stone-300">
        {item.count} {item.count === 1 ? 'show' : 'shows'} ({item.sharePct}%)
      </p>
      <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
        Pakistani {item.pakistaniCount} · Turkish {item.turkishCount} · Middle Eastern {item.middleEasternCount}
      </p>
      {item.userRatedCount > 0 && (
        <p className="mt-1 font-mono text-[11px] text-[#7C5620] dark:text-[#D4A96A]">
          Your watchlist ratings here: {item.userRatedCount}
        </p>
      )}
    </div>
  );
}

export function RatingDistributionChart({
  dramas,
  watchlist,
  activeRange,
  onSelectRange,
  theme,
}: RatingDistributionChartProps) {
  const { buckets, meanRating, highestRating, totalShows, userRatedTotal } =
    buildRatingDistribution(dramas, watchlist);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#27292E' : '#E7E4DC';
  const axisColor = isDark ? '#A8A29E' : '#57534E';
  const defaultBarFill = isDark ? '#8AB0F4' : '#1D3A72';
  const activeBarFill = isDark ? '#D4A96A' : '#7C5620';
  const mutedBarFill = isDark ? '#323A4A' : '#CBD4E4';

  const handleBarClick = (entry: RatingBucket | undefined) => {
    if (!entry) return;
    onSelectRange(activeRange === entry.id ? 'All' : entry.id);
  };

  return (
    <div
      data-testid="rating-histogram"
      className="mt-6 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#7C5620] dark:text-[#D4A96A]">
            Ratings Breakdown
          </p>
          <h3 className="mt-1 font-serif text-lg sm:text-xl font-semibold text-stone-950 dark:text-stone-100">
            Featured Show Rating Distribution
          </h3>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            Click any rating tier below to filter the catalog by audience score.
          </p>
        </div>

        {/* Quiet Tabular Summary Figures */}
        <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <div>
            <dt className="text-stone-500 dark:text-stone-400">Catalog mean</dt>
            <dd className="font-mono text-sm font-semibold tabular-nums text-stone-950 dark:text-stone-100">
              {meanRating > 0 ? `${meanRating.toFixed(2)} / 10` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-stone-500 dark:text-stone-400">Peak score</dt>
            <dd className="font-mono text-sm font-semibold tabular-nums text-stone-950 dark:text-stone-100">
              {highestRating > 0 ? highestRating.toFixed(1) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-stone-500 dark:text-stone-400">Titles analyzed</dt>
            <dd className="font-mono text-sm font-semibold tabular-nums text-stone-950 dark:text-stone-100">
              {totalShows}
            </dd>
          </div>
          {userRatedTotal > 0 && (
            <div>
              <dt className="text-stone-500 dark:text-stone-400">Your scores</dt>
              <dd className="font-mono text-sm font-semibold tabular-nums text-[#7C5620] dark:text-[#D4A96A]">
                {userRatedTotal} rated
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Interactive Recharts Histogram */}
      <div className="mt-5 h-48 sm:h-52 w-full" aria-label="Rating distribution histogram chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={buckets}
            margin={{ top: 8, right: 12, left: -16, bottom: 2 }}
            barCategoryGap="24%"
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={gridColor} />
            <XAxis
              dataKey="label"
              tick={{ fill: axisColor, fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
              axisLine={{ stroke: gridColor }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: axisColor, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={<EditorialTooltip />}
              cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(29,58,114,0.05)' }}
            />
            <Bar
              dataKey="count"
              radius={[4, 4, 0, 0]}
              onClick={(data) => handleBarClick(data?.payload as RatingBucket | undefined)}
              className="cursor-pointer"
            >
              {buckets.map((bucket) => {
                const isSelected = activeRange === bucket.id;
                const fill =
                  activeRange === 'All'
                    ? defaultBarFill
                    : isSelected
                      ? activeBarFill
                      : mutedBarFill;
                return <Cell key={bucket.id} fill={fill} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Accessible Interactive Rating Band Buttons */}
      <div
        role="group"
        aria-label="Filter catalog by rating tier"
        className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
      >
        <button
          type="button"
          aria-pressed={activeRange === 'All'}
          onClick={() => onSelectRange('All')}
          className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            activeRange === 'All'
              ? 'border-[#1D3A72] bg-[#1D3A72] text-white dark:border-[#8AB0F4] dark:bg-[#8AB0F4] dark:text-[#0E131D]'
              : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-300 dark:hover:border-stone-600'
          }`}
        >
          All ratings
        </button>
        {buckets.map((bucket) => {
          const selected = activeRange === bucket.id;
          return (
            <button
              key={bucket.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelectRange(selected ? 'All' : bucket.id)}
              className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                selected
                  ? 'border-[#7C5620] bg-[#7C5620] text-white dark:border-[#D4A96A] dark:bg-[#D4A96A] dark:text-[#16120B]'
                  : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-300 dark:hover:border-stone-600'
              }`}
            >
              <span>{bucket.label}</span>
              <span className="ml-1.5 font-mono tabular-nums opacity-80">{bucket.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
