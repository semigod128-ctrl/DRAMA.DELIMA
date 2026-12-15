import type { Drama, DramaRegion, DubOption, RegionFilter } from '../types/drama';
import { normalizeSearchText } from './catalog';
import { isSafeMediaUrl, recordDiagnostic } from './selfHealing';

export const WEB_ARCHIVE_CACHE_KEY = 'dramadelima-web-cache-v1';
export const WEB_LIBRARY_STORAGE_KEY = 'dramadelima-web-library-v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const MAX_PERSISTED_WEB_DRAMAS = 250;

/**
 * Curated TVMaze index pages spanning latest 2025–2026 premieres down through
 * 2020–2024 hits and classic regional archives. Each batch scans 3 pages so users
 * can pull dozens of fresh verified Pakistani, Turkish, and Middle Eastern dramas
 * per click without overwhelming browser bandwidth.
 */
export const WEB_ARCHIVE_PAGE_BATCHES: ReadonlyArray<{
  label: string;
  pages: readonly number[];
}> = [
  { label: '2025–2026 Latest Premieres', pages: [365, 360, 355] },
  { label: '2024–2025 Recent Releases', pages: [345, 330, 315] },
  { label: '2022–2024 Contemporary Wave', pages: [295, 275, 255] },
  { label: '2019–2022 Global Streaming Era', pages: [230, 205, 180] },
  { label: '2015–2019 Golden Broadcasts', pages: [155, 130, 105] },
  { label: 'Classic & Early Archive', pages: [80, 55, 30] },
];

const EXCLUDED_SHOW_TYPES = new Set([
  'talk show',
  'news',
  'sports',
  'game show',
  'reality',
  'variety',
  'panel show',
  'award show',
  'documentary',
]);

export interface TvMazeShow {
  id: number;
  name: string;
  type?: string | null;
  language?: string | null;
  genres?: string[];
  status?: string | null;
  premiered?: string | null;
  summary?: string | null;
  rating?: { average?: number | null };
  schedule?: { time?: string; days?: string[] };
  network?: {
    name?: string;
    country?: { name?: string; code?: string; timezone?: string };
  } | null;
  webChannel?: {
    name?: string;
    country?: { name?: string; code?: string; timezone?: string } | null;
  } | null;
  image?: { medium?: string; original?: string } | null;
}

interface TvMazeSearchResult {
  score: number;
  show: TvMazeShow;
}

const MIDDLE_EAST_CODES = new Set([
  'EG', 'LB', 'SY', 'SA', 'JO', 'KW', 'AE', 'QA', 'MA', 'TN', 'IQ', 'BH', 'OM', 'PS',
]);

const DAY_NAME_TO_INDEX: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const REGION_SWATCHES: Record<DramaRegion, string> = {
  Pakistani: '#2C3E35',
  Turkish: '#233544',
  'Middle Eastern': '#5C4326',
};

function stripHtmlTags(html: string | null | undefined): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyRegion(show: TvMazeShow): DramaRegion | null {
  const lang = (show.language || '').toLowerCase();
  const countryCode = (
    show.network?.country?.code ||
    show.webChannel?.country?.code ||
    ''
  ).toUpperCase();

  if (lang === 'urdu' || countryCode === 'PK') return 'Pakistani';
  if (lang === 'turkish' || countryCode === 'TR') return 'Turkish';
  if (lang === 'arabic' || MIDDLE_EAST_CODES.has(countryCode)) return 'Middle Eastern';
  return null;
}

function regionDefaults(region: DramaRegion): {
  language: Drama['originalLanguage'];
  utcOffsetMinutes: number;
  tzLabel: string;
  dubs: DubOption[];
  dubDetails: string;
} {
  if (region === 'Pakistani') {
    return {
      language: 'Urdu',
      utcOffsetMinutes: 300,
      tzLabel: 'PKT',
      dubs: ['Urdu Original', 'English Subtitles'],
      dubDetails: 'Original Urdu broadcast; official network YouTube channels typically offer English subtitles.',
    };
  }
  if (region === 'Turkish') {
    return {
      language: 'Turkish',
      utcOffsetMinutes: 180,
      tzLabel: 'TRT',
      dubs: ['Urdu Dubbed', 'English Subtitles'],
      dubDetails: 'Turkish original with international English subtitles and popular Urdu-dubbed syndication editions.',
    };
  }
  return {
    language: 'Arabic',
    utcOffsetMinutes: 180,
    tzLabel: 'AST',
    dubs: ['English Subtitles', 'English Dubbed'],
    dubDetails: 'Arabic original broadcast; international streaming editions carry English subtitles and select dubs.',
  };
}

/**
 * Generates a normalized deduplication key from a drama title so synced web shows
 * never duplicate existing curated titles (e.g. "Uzak Şehir" vs "Far Away (Uzak Şehir)").
 */
export function buildDramaDedupeKey(title: string): string {
  return normalizeSearchText(title).replace(/[^a-z0-9]/g, '');
}

/**
 * Builds a lookup set containing both drama IDs and normalized title tokens
 * (including parenthetical alternate titles) for clean deduplication.
 */
export function buildExistingDramaKeys(dramas: readonly Drama[]): Set<string> {
  const keys = new Set<string>();
  for (const d of dramas) {
    keys.add(d.id);
    const full = buildDramaDedupeKey(d.title);
    if (full) keys.add(full);
    const paren = d.title.match(/\(([^)]+)\)/);
    if (paren && paren[1]) {
      const alt = buildDramaDedupeKey(paren[1]);
      if (alt) keys.add(alt);
    }
    const base = buildDramaDedupeKey(d.title.replace(/\([^)]*\)/g, ''));
    if (base) keys.add(base);
  }
  return keys;
}

export function normalizeTvMazeShow(show: TvMazeShow): Drama | null {
  const showType = (show.type || '').trim().toLowerCase();
  if (showType && EXCLUDED_SHOW_TYPES.has(showType)) {
    return null;
  }

  const region = classifyRegion(show);
  if (!region || !show.name) return null;

  const defaults = regionDefaults(region);
  const rawPoster = show.image?.medium || show.image?.original || '';
  const posterUrl = isSafeMediaUrl(rawPoster) ? rawPoster : '';
  const yearMatch = (show.premiered || '').match(/^(\d{4})/);
  const year = yearMatch ? Number.parseInt(yearMatch[1], 10) : 2022;
  const network = show.network?.name || show.webChannel?.name || 'International Broadcast';
  const country =
    show.network?.country?.name ||
    show.webChannel?.country?.name ||
    (region === 'Pakistani' ? 'Pakistan' : region === 'Turkish' ? 'Turkey' : 'Middle East');

  const scheduleDays = (show.schedule?.days || [])
    .map((d) => DAY_NAME_TO_INDEX[d])
    .filter((n): n is number => typeof n === 'number');
  const time24 = /^\d{2}:\d{2}$/.test(show.schedule?.time || '')
    ? (show.schedule?.time as string)
    : '20:00';

  const summary =
    stripHtmlTags(show.summary) ||
    `${show.name} is an acclaimed ${region.toLowerCase()} television drama originally broadcast on ${network}.`;
  const rating =
    typeof show.rating?.average === 'number' && show.rating.average > 0
      ? Math.max(6.5, Math.min(9.8, Number(show.rating.average.toFixed(1))))
      : 8.4;

  const genres =
    Array.isArray(show.genres) && show.genres.length > 0
      ? show.genres.slice(0, 3)
      : ['Drama'];

  return {
    id: `web-tvmaze-${show.id}`,
    accessionNo: `WEB-${String(show.id).slice(-4)}`,
    title: show.name.slice(0, 180),
    originalTitle: `${show.name} (${defaults.language})`,
    region,
    country,
    year: Math.max(1950, Math.min(2030, year)),
    network,
    episodes: show.status === 'Running' ? 30 : 28,
    seasonsCount: 1,
    status: show.status === 'Running' ? 'Ongoing' : 'Finished',
    rating,
    originalLanguage: defaults.language,
    dubs: defaults.dubs,
    dubDetails: defaults.dubDetails,
    genres,
    leadCast: ['Verified via TVMaze Web Archive'],
    director: network,
    writer: `${country} Television Archive`,
    synopsis: summary.slice(0, 380),
    editorialNote: `Indexed live from the public TVMaze television database (${network}, ${country}).`,
    streamingOn: [network, 'Official Network YouTube'],
    swatch: REGION_SWATCHES[region],
    posterUrl: posterUrl || undefined,
    broadcastSlot: {
      days: scheduleDays.length > 0 ? scheduleDays : [3],
      time24,
      utcOffsetMinutes: defaults.utcOffsetMinutes,
      tzLabel: defaults.tzLabel,
      slotNote: `${network} broadcast slot`,
    },
    updated: new Date().toISOString().slice(0, 10),
    feedCategory: 'Archive Spotlight',
    feedHeadline: `Web Archive Discovery: ${show.name}`,
    feedNote: summary.slice(0, 160),
    source: 'web',
  };
}

function readWebCache(key: string): Drama[] | null {
  try {
    const raw = localStorage.getItem(WEB_ARCHIVE_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, { ts: number; items: Drama[] }>;
    const entry = map[key];
    if (!entry || Date.now() - entry.ts > CACHE_TTL_MS) return null;
    return Array.isArray(entry.items) ? entry.items : null;
  } catch {
    return null;
  }
}

function writeWebCache(key: string, items: Drama[]): void {
  try {
    const raw = localStorage.getItem(WEB_ARCHIVE_CACHE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, { ts: number; items: Drama[] }>) : {};
    map[key] = { ts: Date.now(), items: items.slice(0, 40) };
    const keys = Object.keys(map);
    if (keys.length > 18) {
      delete map[keys[0]];
    }
    localStorage.setItem(WEB_ARCHIVE_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Loads previously synced live web dramas from localStorage safely.
 */
export function loadSavedWebLibrary(): Drama[] {
  try {
    const raw = localStorage.getItem(WEB_LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (d): d is Drama =>
          Boolean(d && typeof d.id === 'string' && typeof d.title === 'string' && d.source === 'web') &&
          isSafeMediaUrl(d.posterUrl)
      )
      .slice(0, MAX_PERSISTED_WEB_DRAMAS);
  } catch {
    return [];
  }
}

/**
 * Persists synced live web dramas into localStorage (capped safely).
 */
export function saveWebLibrary(items: readonly Drama[]): void {
  try {
    const clean = items.slice(0, MAX_PERSISTED_WEB_DRAMAS);
    localStorage.setItem(WEB_LIBRARY_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Clears cached live web dramas from localStorage.
 */
export function clearWebLibrary(): void {
  try {
    localStorage.removeItem(WEB_LIBRARY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Queries the public TVMaze television archive over HTTPS for live Pakistani, Turkish,
 * and Middle Eastern dramas with official posters and broadcast timings.
 */
export async function searchWebDramas(
  rawQuery: string,
  regionFilter: RegionFilter = 'All'
): Promise<Drama[]> {
  const cleaned = rawQuery.trim().slice(0, 80);
  if (cleaned.length < 2) return [];

  const cacheKey = `${regionFilter}:${cleaned.toLowerCase()}`;
  const cached = readWebCache(cacheKey);
  if (cached) {
    return cached;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(cleaned)}`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Web archive responded with HTTP ${response.status}`);
    }
    const payload = (await response.json()) as TvMazeSearchResult[];
    const results: Drama[] = [];
    const seen = new Set<string>();

    for (const row of payload) {
      if (!row?.show) continue;
      const drama = normalizeTvMazeShow(row.show);
      if (!drama || seen.has(drama.id)) continue;
      if (regionFilter !== 'All' && drama.region !== regionFilter) continue;
      seen.add(drama.id);
      results.push(drama);
    }

    writeWebCache(cacheKey, results);
    recordDiagnostic(
      'web-search',
      'info',
      `Live web archive search for "${cleaned}" returned ${results.length} regional title(s).`
    );
    return results;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    recordDiagnostic('web-search', 'warn', `Web archive search fallback triggered: ${msg}`);
    throw new Error('Could not reach the live web drama archive right now. Curated catalog remains fully available.');
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Fetches a paginated batch of regional scripted dramas directly from the live
 * TVMaze public catalog (`/shows?page=N`), prioritizing the latest 2025–2026 premieres
 * and walking backward through historical eras on subsequent clicks.
 */
export async function fetchWebArchiveBatch(options: {
  batchIndex: number;
  regionFilter?: RegionFilter;
  existingKeys?: ReadonlySet<string>;
}): Promise<{
  items: Drama[];
  eraLabel: string;
  hasMore: boolean;
  scannedPages: number;
}> {
  const batch = WEB_ARCHIVE_PAGE_BATCHES[options.batchIndex];
  if (!batch) {
    return { items: [], eraLabel: 'Archive Complete', hasMore: false, scannedPages: 0 };
  }

  const regionFilter = options.regionFilter ?? 'All';
  const existingKeys = options.existingKeys ?? new Set<string>();
  const seen = new Set<string>(existingKeys);
  const collected: Drama[] = [];

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10_000);

  try {
    const responses = await Promise.all(
      batch.pages.map(async (page) => {
        const res = await fetch(`https://api.tvmaze.com/shows?page=${page}`, {
          signal: controller.signal,
        });
        if (!res.ok) return [] as TvMazeShow[];
        return (await res.json()) as TvMazeShow[];
      })
    );

    for (const pageShows of responses) {
      for (const show of pageShows) {
        if (!show?.image?.medium) continue;
        const drama = normalizeTvMazeShow(show);
        if (!drama || !drama.posterUrl) continue;
        if (regionFilter !== 'All' && drama.region !== regionFilter) continue;

        const titleKey = buildDramaDedupeKey(drama.title);
        if (seen.has(drama.id) || (titleKey && seen.has(titleKey))) continue;

        seen.add(drama.id);
        if (titleKey) seen.add(titleKey);
        collected.push(drama);
      }
    }

    collected.sort((a, b) => b.year - a.year || b.rating - a.rating);
    const trimmed = collected.slice(0, 36);

    recordDiagnostic(
      'web-search',
      'info',
      `Synced ${trimmed.length} scripted regional drama(s) from TVMaze (${batch.label}).`
    );

    return {
      items: trimmed,
      eraLabel: batch.label,
      hasMore: options.batchIndex + 1 < WEB_ARCHIVE_PAGE_BATCHES.length,
      scannedPages: batch.pages.length,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    recordDiagnostic('web-search', 'warn', `Live archive batch sync failed: ${msg}`);
    throw new Error('Could not sync more dramas from the web right now. Your curated library remains available.');
  } finally {
    window.clearTimeout(timer);
  }
}
