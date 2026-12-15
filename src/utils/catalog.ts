import type {
  CatalogFilters,
  CountryGenreItem,
  CountryGenreSummary,
  Drama,
  DramaRegion,
  DubOption,
  EraFilter,
  FeedItem,
  RatingBucket,
  RatingRangeFilter,
  RegionFilter,
  WatchStatus,
  WatchlistEntry,
} from '../types/drama';

const MS_PER_DAY = 86_400_000;
const VALID_SWATCH_PATTERN = /^#[0-9a-fA-F]{6}$/;
const VALID_WATCH_STATUSES: WatchStatus[] = ['plan', 'watching', 'completed', 'dropped'];
const VALID_REGIONS: DramaRegion[] = ['Pakistani', 'Turkish', 'Middle Eastern'];
const VALID_DUBS: DubOption[] = [
  'Urdu Dubbed',
  'English Dubbed',
  'Urdu Original',
  'English Subtitles',
];

const RATING_BUCKETS_META: Array<{
  id: Exclude<RatingRangeFilter, 'All'>;
  label: string;
  rangeMin: number;
  rangeMax: number;
}> = [
  { id: '<8.6', label: '8.0–8.5', rangeMin: 0, rangeMax: 8.59 },
  { id: '8.6-8.8', label: '8.6–8.8', rangeMin: 8.6, rangeMax: 8.89 },
  { id: '8.9-9.1', label: '8.9–9.1', rangeMin: 8.9, rangeMax: 9.19 },
  { id: '9.2+', label: '9.2–10', rangeMin: 9.2, rangeMax: 10 },
];

/**
 * Checks whether a numeric rating falls within a selected RatingRangeFilter.
 */
export function matchesRatingRange(rating: number, range: RatingRangeFilter): boolean {
  if (range === 'All') return true;
  const bucket = RATING_BUCKETS_META.find((b) => b.id === range);
  if (!bucket) return true;
  return rating >= bucket.rangeMin && rating <= bucket.rangeMax;
}

/**
 * Checks whether a drama's premiere year matches a selected Release Era filter.
 */
export function matchesEraFilter(year: number, era: EraFilter | undefined): boolean {
  if (!era || era === 'All') return true;
  if (era === '2025-2026') return year >= 2025;
  if (era === '2020-2024') return year >= 2020 && year <= 2024;
  if (era === '2010-2019') return year >= 2010 && year <= 2019;
  if (era === 'classic') return year < 2010;
  return true;
}

/**
 * Builds rating distribution histogram buckets for Recharts across featured shows,
 * plus overlays user-submitted ratings from the reader's watchlist.
 */
export function buildRatingDistribution(
  dramas: readonly Drama[],
  watchlist: readonly WatchlistEntry[] = []
): {
  buckets: RatingBucket[];
  meanRating: number;
  highestRating: number;
  totalShows: number;
  userRatedTotal: number;
} {
  const totalShows = dramas.length;
  const dramaIds = new Set(dramas.map((d) => d.id));
  const ratedWatchlist = watchlist.filter((w) => w.userRating > 0 && dramaIds.has(w.dramaId));

  const buckets: RatingBucket[] = RATING_BUCKETS_META.map((meta) => {
    let count = 0;
    let pakistaniCount = 0;
    let turkishCount = 0;
    let middleEasternCount = 0;

    for (const drama of dramas) {
      if (drama.rating >= meta.rangeMin && drama.rating <= meta.rangeMax) {
        count += 1;
        if (drama.region === 'Pakistani') pakistaniCount += 1;
        else if (drama.region === 'Turkish') turkishCount += 1;
        else middleEasternCount += 1;
      }
    }

    let userRatedCount = 0;
    for (const w of ratedWatchlist) {
      if (w.userRating >= meta.rangeMin && w.userRating <= meta.rangeMax) {
        userRatedCount += 1;
      }
    }

    return {
      ...meta,
      count,
      userRatedCount,
      pakistaniCount,
      turkishCount,
      middleEasternCount,
      sharePct: totalShows > 0 ? Math.round((count / totalShows) * 100) : 0,
    };
  });

  const meanRating =
    totalShows > 0
      ? Number((dramas.reduce((sum, d) => sum + d.rating, 0) / totalShows).toFixed(2))
      : 0;
  const highestRating =
    totalShows > 0 ? Math.max(...dramas.map((d) => d.rating)) : 0;

  return {
    buckets,
    meanRating,
    highestRating,
    totalShows,
    userRatedTotal: ratedWatchlist.length,
  };
}

/**
 * Deterministically selects the editorial Daily Pick based on calendar date
 * (YYYY-MM-DD) plus an optional day offset so users can browse recent daily picks.
 */
export function getDailyPick(
  dramas: readonly Drama[],
  referenceDate: Date = new Date(),
  dayOffset = 0
): Drama {
  if (dramas.length === 0) {
    throw new Error('Cannot pick a daily drama from an empty catalog.');
  }
  const dayNumber = Math.floor(
    Date.UTC(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    ) / MS_PER_DAY
  );
  const idx = (((dayNumber + dayOffset) % dramas.length) + dramas.length) % dramas.length;
  return dramas[idx];
}

/**
 * Formats an ISO date (YYYY-MM-DD) into a human-friendly editorial label
 * relative to a reference date (defaults to current date).
 */
export function formatEditorialDate(
  isoDate: string,
  referenceDate: Date = new Date()
): string {
  const parts = isoDate.split('-').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const targetUtc = Date.UTC(year, month - 1, day);
  const todayUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffDays = Math.round((todayUtc - targetUtc) / MS_PER_DAY);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';

  const dateObj = new Date(year, month - 1, day);
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Normalizes text for accent-insensitive and Turkish-friendly search matching
 * (e.g., "Ertuğrul" -> "ertugrul", "Kayı" -> "kayi", "Çukur" -> "cukur").
 */
export function normalizeSearchText(input: string): string {
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/ğ/gi, 'g')
    .replace(/ş/gi, 's')
    .replace(/ç/gi, 'c')
    .replace(/ö/gi, 'o')
    .replace(/ü/gi, 'u')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Filters and sorts the catalog by search query, region,
 * Urdu/English dub availability, genre, rating tier, and sort criteria.
 */
export function filterAndSortDramas(
  dramas: readonly Drama[],
  filters: CatalogFilters
): Drama[] {
  const normalizedQuery = normalizeSearchText(filters.query.trim());

  const filtered = dramas.filter((drama) => {
    if (filters.region !== 'All' && drama.region !== filters.region) {
      return false;
    }

    if (filters.country && filters.country !== 'All' && !dramaMatchesCountry(drama, filters.country)) {
      return false;
    }

    if (filters.dub !== 'All' && !drama.dubs.includes(filters.dub)) {
      return false;
    }

    if (filters.genre !== 'All' && !drama.genres.includes(filters.genre)) {
      return false;
    }

    if (!matchesEraFilter(drama.year, filters.era)) {
      return false;
    }

    if (!matchesRatingRange(drama.rating, filters.ratingRange)) {
      return false;
    }

    if (normalizedQuery.length > 0) {
      const searchable = normalizeSearchText(
        [
          drama.title,
          drama.originalTitle,
          drama.region,
          drama.country,
          drama.network,
          drama.director,
          drama.writer,
          drama.synopsis,
          drama.editorialNote,
          drama.dubDetails,
          ...drama.leadCast,
          ...drama.genres,
          ...drama.dubs,
          ...drama.streamingOn,
        ].join(' ')
      );

      const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
      for (const token of tokens) {
        if (!searchable.includes(token)) {
          return false;
        }
      }
    }

    return true;
  });

  const sorted = filtered.slice();
  switch (filters.sort) {
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.year - a.year);
      break;
    case 'newest':
      sorted.sort((a, b) => b.year - a.year || b.rating - a.rating);
      break;
    case 'shortest':
      sorted.sort((a, b) => a.episodes - b.episodes || b.rating - a.rating);
      break;
    case 'title':
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'editorial':
    default:
      break;
  }

  return sorted;
}

/**
 * Builds the chronological daily editorial feed, optionally filtered by region.
 */
export function buildDailyFeed(
  dramas: readonly Drama[],
  regionFilter: RegionFilter = 'All',
  referenceDate: Date = new Date()
): FeedItem[] {
  return dramas
    .filter((d) => regionFilter === 'All' || d.region === regionFilter)
    .slice()
    .sort((a, b) => b.updated.localeCompare(a.updated) || b.rating - a.rating)
    .map((drama) => ({
      dramaId: drama.id,
      accessionNo: drama.accessionNo,
      title: drama.title,
      originalTitle: drama.originalTitle,
      region: drama.region,
      country: drama.country,
      network: drama.network,
      status: drama.status,
      dubs: drama.dubs,
      dateIso: drama.updated,
      dateLabel: formatEditorialDate(drama.updated, referenceDate),
      category: drama.feedCategory,
      headline: drama.feedHeadline,
      note: drama.feedNote,
      rating: drama.rating,
      swatch: drama.swatch,
      imageUrl: drama.imageUrl,
      posterUrl: drama.posterUrl,
      broadcastSlot: drama.broadcastSlot,
    }));
}

/**
 * Extracts a sorted unique list of genres from the catalog.
 */
export function getUniqueGenres(dramas: readonly Drama[]): string[] {
  const set = new Set<string>();
  for (const drama of dramas) {
    for (const genre of drama.genres) {
      set.add(genre);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Splits a drama's country string (including co-productions like "Lebanon / Syria / UAE")
 * into clean individual country names.
 */
export function parseCountries(countryField: string): string[] {
  return String(countryField || '')
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Checks whether a drama belongs to a selected country (including multi-country co-productions).
 */
export function dramaMatchesCountry(drama: Drama, country: string): boolean {
  if (!country || country === 'All') return true;
  return parseCountries(drama.country).some(
    (c) => c.toLowerCase() === country.trim().toLowerCase()
  );
}

/**
 * Builds a structured country-wise genre index ordered by country catalog volume,
 * with per-genre title counts, within-country share percentages, and representative top shows.
 */
export function buildCountryGenreIndex(dramas: readonly Drama[]): CountryGenreSummary[] {
  const byCountry = new Map<string, Drama[]>();

  for (const drama of dramas) {
    const countries = parseCountries(drama.country);
    for (const country of countries) {
      const list = byCountry.get(country);
      if (list) {
        list.push(drama);
      } else {
        byCountry.set(country, [drama]);
      }
    }
  }

  const summaries: CountryGenreSummary[] = [];

  for (const [country, countryDramas] of byCountry.entries()) {
    const totalShows = countryDramas.length;
    const avgRating =
      totalShows > 0
        ? Number((countryDramas.reduce((sum, d) => sum + d.rating, 0) / totalShows).toFixed(2))
        : 0;

    // Determine primary region for the country
    const regionCounts = new Map<DramaRegion, number>();
    for (const d of countryDramas) {
      regionCounts.set(d.region, (regionCounts.get(d.region) ?? 0) + 1);
    }
    let primaryRegion: DramaRegion = countryDramas[0]?.region ?? 'Middle Eastern';
    let bestRegionCount = 0;
    for (const [region, count] of regionCounts.entries()) {
      if (count > bestRegionCount) {
        bestRegionCount = count;
        primaryRegion = region;
      }
    }

    const byGenre = new Map<string, Drama[]>();
    for (const d of countryDramas) {
      for (const genre of d.genres) {
        const list = byGenre.get(genre);
        if (list) {
          list.push(d);
        } else {
          byGenre.set(genre, [d]);
        }
      }
    }

    const genres: CountryGenreItem[] = Array.from(byGenre.entries())
      .map(([genre, genreDramas]) => {
        const sorted = genreDramas
          .slice()
          .sort((a, b) => b.rating - a.rating || b.year - a.year);
        return {
          genre,
          count: sorted.length,
          sharePct: totalShows > 0 ? Math.round((sorted.length / totalShows) * 100) : 0,
          topDrama: sorted[0],
          sampleTitles: sorted.slice(0, 2).map((d) => d.title),
        };
      })
      .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre));

    summaries.push({
      country,
      region: primaryRegion,
      totalShows,
      avgRating,
      genres,
    });
  }

  return summaries.sort(
    (a, b) => b.totalShows - a.totalShows || a.country.localeCompare(b.country)
  );
}

/**
 * Counts catalog items per region for understated editorial index counters.
 */
export function countByRegion(dramas: readonly Drama[]): Record<RegionFilter, number> {
  const counts: Record<RegionFilter, number> = {
    All: dramas.length,
    Pakistani: 0,
    Turkish: 0,
    'Middle Eastern': 0,
  };
  for (const d of dramas) {
    counts[d.region] += 1;
  }
  return counts;
}

/**
 * Concise typographic label for audio/dubbing availability.
 */
export function formatDubSummary(dubs: readonly DubOption[]): string {
  return dubs.join(' · ');
}

/**
 * Defensive normalization for watchlist entries stored in localStorage or Firestore,
 * synchronized with firebase-blueprint.json volumetric constraints.
 */
export function normalizeWatchlistEntry(
  raw: Partial<WatchlistEntry> & { dramaId?: string; id?: string },
  catalogById: ReadonlyMap<string, Drama>
): WatchlistEntry | null {
  const rawId = String(raw.dramaId || raw.id || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  if (!rawId) {
    return null;
  }

  const base = catalogById.get(rawId);
  const region: DramaRegion =
    base?.region ||
    (VALID_REGIONS.includes(raw.region as DramaRegion)
      ? (raw.region as DramaRegion)
      : 'Pakistani');

  const episodes = Math.max(
    1,
    Math.min(2000, Math.floor(Number(base?.episodes ?? raw.episodes ?? 1) || 1))
  );

  const rawStatus = String(raw.watchStatus || 'plan') as WatchStatus;
  const watchStatus: WatchStatus = VALID_WATCH_STATUSES.includes(rawStatus)
    ? rawStatus
    : 'plan';

  const userRating = Math.max(
    0,
    Math.min(10, Math.floor(Number(raw.userRating ?? 0) || 0))
  );

  let episodesWatched = Math.max(
    0,
    Math.min(episodes, Math.floor(Number(raw.episodesWatched ?? 0) || 0))
  );
  if (watchStatus === 'completed' && episodesWatched === 0) {
    episodesWatched = episodes;
  }

  const rawSwatch = String(base?.swatch || raw.swatch || '#233544').trim();
  const swatch = VALID_SWATCH_PATTERN.test(rawSwatch) ? rawSwatch : '#233544';

  const dubsSource = base?.dubs || raw.dubs || [];
  const dubs = dubsSource.filter((d): d is DubOption => VALID_DUBS.includes(d)).slice(0, 4);

  const genres = (base?.genres || raw.genres || ['Drama'])
    .map((g) => String(g).trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 8);

  return {
    dramaId: rawId,
    title: String(base?.title || raw.title || 'Untitled').trim().slice(0, 200) || 'Untitled',
    region,
    country: String(base?.country || raw.country || 'Unknown').trim().slice(0, 64),
    year: Math.max(1950, Math.min(2035, Math.floor(Number(base?.year ?? raw.year ?? 2020) || 2020))),
    episodes,
    rating: Math.max(0, Math.min(10, Number(base?.rating ?? raw.rating ?? 0) || 0)),
    network: String(base?.network || raw.network || 'Network TBA').trim().slice(0, 120),
    swatch,
    imageUrl: String(base?.posterUrl || base?.imageUrl || raw.imageUrl || '').trim().slice(0, 500),
    genres: genres.length > 0 ? genres : ['Drama'],
    dubs: dubs.length > 0 ? dubs : ['English Subtitles'],
    watchStatus,
    userRating,
    episodesWatched,
    notes: String(raw.notes || '').trim().slice(0, 500),
    updatedAtMs: Number(raw.updatedAtMs) || Date.now(),
  };
}
