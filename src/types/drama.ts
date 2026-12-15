export type DramaRegion = 'Pakistani' | 'Turkish' | 'Middle Eastern';

export type RegionFilter = 'All' | DramaRegion;

export type DubOption =
  | 'Urdu Dubbed'
  | 'English Dubbed'
  | 'Urdu Original'
  | 'English Subtitles';

export type DubFilter = 'All' | DubOption;

export type RatingRangeFilter = 'All' | '9.2+' | '8.9-9.1' | '8.6-8.8' | '<8.6';

export type EraFilter = 'All' | '2025-2026' | '2020-2024' | '2010-2019' | 'classic';

export type DramaStatus = 'Finished' | 'Ongoing';

export type SortOption = 'editorial' | 'rating' | 'newest' | 'shortest' | 'title';

export type WatchStatus = 'plan' | 'watching' | 'completed' | 'dropped';

export type ActiveTab = 'discover' | 'feed' | 'watchlist';

export type GridLayoutMode = 'grid' | 'list';
export type MobileGridColumns = 1 | 2 | 3;
export type DesktopGridColumns = 2 | 3 | 4;
export type PosterAspect = 'gallery' | 'portrait' | 'cinema';
export type CardDensity = 'comfortable' | 'compact';

export interface GridPreferences {
  layout: GridLayoutMode;
  mobileColumns: MobileGridColumns;
  desktopColumns: DesktopGridColumns;
  posterAspect: PosterAspect;
  density: CardDensity;
  showSynopsis: boolean;
  showSchedule: boolean;
  showDubs: boolean;
}

export interface BroadcastSlot {
  /** Days of week in 0 (Sun) .. 6 (Sat) in the broadcast's local timezone */
  days: number[];
  /** 24-hour local broadcast time, e.g. "20:00" */
  time24: string;
  /** UTC offset in minutes for deterministic cross-browser math (e.g. PKT = +300, TRT/AST = +180, EET = +120) */
  utcOffsetMinutes: number;
  /** Short regional timezone label, e.g. "PKT", "TRT", "AST", "EET" */
  tzLabel: string;
  /** Short human schedule caption */
  slotNote: string;
}

export interface Drama {
  id: string;
  accessionNo: string;
  title: string;
  originalTitle: string;
  region: DramaRegion;
  country: string;
  year: number;
  network: string;
  episodes: number;
  seasonsCount: number;
  status: DramaStatus;
  rating: number;
  originalLanguage: 'Urdu' | 'Turkish' | 'Arabic';
  dubs: DubOption[];
  dubDetails: string;
  genres: string[];
  leadCast: string[];
  director: string;
  writer: string;
  synopsis: string;
  editorialNote: string;
  streamingOn: string[];
  swatch: string;
  /** Bundled editorial cinema still (16:9 / 4:3) */
  imageUrl?: string;
  /** Verified official web poster from TVMaze (https://static.tvmaze.com/...) */
  posterUrl?: string;
  imageCaption?: string;
  broadcastSlot: BroadcastSlot;
  updated: string;
  feedCategory: 'Daily Pick' | 'Dub Release' | 'Editorial Note' | 'Archive Spotlight';
  feedHeadline: string;
  feedNote: string;
  source?: 'curated' | 'web';
}

export interface CatalogFilters {
  query: string;
  region: RegionFilter;
  country: string;
  dub: DubFilter;
  genre: string;
  era?: EraFilter;
  ratingRange: RatingRangeFilter;
  sort: SortOption;
}

export interface CountryGenreItem {
  genre: string;
  count: number;
  sharePct: number;
  topDrama: Drama;
  sampleTitles: string[];
}

export interface CountryGenreSummary {
  country: string;
  region: DramaRegion;
  totalShows: number;
  avgRating: number;
  genres: CountryGenreItem[];
}

export interface RatingBucket {
  id: Exclude<RatingRangeFilter, 'All'>;
  label: string;
  rangeMin: number;
  rangeMax: number;
  count: number;
  userRatedCount: number;
  pakistaniCount: number;
  turkishCount: number;
  middleEasternCount: number;
  sharePct: number;
}

export interface WatchlistEntry {
  dramaId: string;
  title: string;
  region: DramaRegion;
  country: string;
  year: number;
  episodes: number;
  rating: number;
  network: string;
  swatch: string;
  imageUrl: string;
  genres: string[];
  dubs: DubOption[];
  watchStatus: WatchStatus;
  userRating: number;
  episodesWatched: number;
  notes: string;
  updatedAtMs: number;
}

export interface FeedItem {
  dramaId: string;
  accessionNo: string;
  title: string;
  originalTitle: string;
  region: DramaRegion;
  country: string;
  network: string;
  status: DramaStatus;
  dubs: DubOption[];
  dateIso: string;
  dateLabel: string;
  category: Drama['feedCategory'];
  headline: string;
  note: string;
  rating: number;
  swatch: string;
  imageUrl?: string;
  posterUrl?: string;
  broadcastSlot: BroadcastSlot;
}

export interface CountdownParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
  shortFormatted: string;
}

export interface DiagnosticEvent {
  id: string;
  timestampIso: string;
  category: 'auth' | 'sync' | 'poster' | 'web-search' | 'self-heal' | 'security';
  severity: 'info' | 'warn' | 'healed' | 'error';
  message: string;
}

export interface HealthCheckItem {
  id: string;
  area: string;
  status: 'pass' | 'healed' | 'warn';
  detail: string;
}

export interface HealthScanReport {
  scannedAtIso: string;
  overallStatus: 'healthy' | 'healed' | 'attention';
  checks: HealthCheckItem[];
  repairedCount: number;
}
