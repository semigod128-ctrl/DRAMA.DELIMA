import type {
  CardDensity,
  DesktopGridColumns,
  GridLayoutMode,
  GridPreferences,
  MobileGridColumns,
  PosterAspect,
} from '../types/drama';

export const GRID_PREFS_STORAGE_KEY = 'dramadelima-grid-prefs-v1';

export const DEFAULT_GRID_PREFERENCES: GridPreferences = {
  layout: 'grid',
  mobileColumns: 2,
  desktopColumns: 3,
  posterAspect: 'gallery',
  density: 'comfortable',
  showSynopsis: true,
  showSchedule: true,
  showDubs: true,
};

const VALID_LAYOUTS = new Set<GridLayoutMode>(['grid', 'list']);
const VALID_MOBILE_COLS = new Set<MobileGridColumns>([1, 2, 3]);
const VALID_DESKTOP_COLS = new Set<DesktopGridColumns>([2, 3, 4]);
const VALID_ASPECTS = new Set<PosterAspect>(['gallery', 'portrait', 'cinema']);
const VALID_DENSITIES = new Set<CardDensity>(['comfortable', 'compact']);

export function normalizeGridPreferences(raw: unknown): GridPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_GRID_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;

  const layout: GridLayoutMode = VALID_LAYOUTS.has(obj.layout as GridLayoutMode)
    ? (obj.layout as GridLayoutMode)
    : DEFAULT_GRID_PREFERENCES.layout;

  const mobileColumns: MobileGridColumns = VALID_MOBILE_COLS.has(
    obj.mobileColumns as MobileGridColumns
  )
    ? (obj.mobileColumns as MobileGridColumns)
    : DEFAULT_GRID_PREFERENCES.mobileColumns;

  const desktopColumns: DesktopGridColumns = VALID_DESKTOP_COLS.has(
    obj.desktopColumns as DesktopGridColumns
  )
    ? (obj.desktopColumns as DesktopGridColumns)
    : DEFAULT_GRID_PREFERENCES.desktopColumns;

  const posterAspect: PosterAspect = VALID_ASPECTS.has(obj.posterAspect as PosterAspect)
    ? (obj.posterAspect as PosterAspect)
    : DEFAULT_GRID_PREFERENCES.posterAspect;

  const density: CardDensity = VALID_DENSITIES.has(obj.density as CardDensity)
    ? (obj.density as CardDensity)
    : DEFAULT_GRID_PREFERENCES.density;

  return {
    layout,
    mobileColumns,
    desktopColumns,
    posterAspect,
    density,
    showSynopsis:
      typeof obj.showSynopsis === 'boolean'
        ? obj.showSynopsis
        : DEFAULT_GRID_PREFERENCES.showSynopsis,
    showSchedule:
      typeof obj.showSchedule === 'boolean'
        ? obj.showSchedule
        : DEFAULT_GRID_PREFERENCES.showSchedule,
    showDubs:
      typeof obj.showDubs === 'boolean' ? obj.showDubs : DEFAULT_GRID_PREFERENCES.showDubs,
  };
}

export function loadGridPreferences(
  storage?: Pick<Storage, 'getItem'> | null
): GridPreferences {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return { ...DEFAULT_GRID_PREFERENCES };
    const raw = store.getItem(GRID_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GRID_PREFERENCES };
    return normalizeGridPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_GRID_PREFERENCES };
  }
}

export function saveGridPreferences(
  prefs: GridPreferences,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return;
    store.setItem(GRID_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

// Explicit static class maps so Tailwind v4 JIT reliably emits every grid utility
const MOBILE_COL_CLASSES: Record<MobileGridColumns, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
};

const TABLET_COL_CLASSES: Record<DesktopGridColumns, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2',
  4: 'sm:grid-cols-3',
};

const DESKTOP_COL_CLASSES: Record<DesktopGridColumns, string> = {
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
};

export function getGridContainerClasses(prefs: GridPreferences): string {
  if (prefs.layout === 'list') {
    return prefs.density === 'compact'
      ? 'mt-5 flex flex-col gap-2.5 sm:gap-3'
      : 'mt-6 flex flex-col gap-3.5 sm:gap-4';
  }

  const mobileGap =
    prefs.mobileColumns === 3
      ? 'gap-2.5'
      : prefs.mobileColumns === 2 || prefs.density === 'compact'
        ? 'gap-3'
        : 'gap-5';

  const desktopGap =
    prefs.density === 'compact' || prefs.desktopColumns === 4
      ? 'sm:gap-4 lg:gap-5'
      : 'sm:gap-6 lg:gap-7';

  return [
    'mt-6 grid',
    MOBILE_COL_CLASSES[prefs.mobileColumns],
    TABLET_COL_CLASSES[prefs.desktopColumns],
    DESKTOP_COL_CLASSES[prefs.desktopColumns],
    mobileGap,
    desktopGap,
  ].join(' ');
}

const POSTER_ASPECT_CLASSES: Record<PosterAspect, string> = {
  gallery: 'aspect-[4/3]',
  portrait: 'aspect-[2/3]',
  cinema: 'aspect-[16/9]',
};

export function getPosterAspectClass(aspect: PosterAspect): string {
  return POSTER_ASPECT_CLASSES[aspect];
}

export function countCustomizedGridOptions(prefs: GridPreferences): number {
  let count = 0;
  if (prefs.layout !== DEFAULT_GRID_PREFERENCES.layout) count += 1;
  if (prefs.mobileColumns !== DEFAULT_GRID_PREFERENCES.mobileColumns) count += 1;
  if (prefs.desktopColumns !== DEFAULT_GRID_PREFERENCES.desktopColumns) count += 1;
  if (prefs.posterAspect !== DEFAULT_GRID_PREFERENCES.posterAspect) count += 1;
  if (prefs.density !== DEFAULT_GRID_PREFERENCES.density) count += 1;
  if (prefs.showSynopsis !== DEFAULT_GRID_PREFERENCES.showSynopsis) count += 1;
  if (prefs.showSchedule !== DEFAULT_GRID_PREFERENCES.showSchedule) count += 1;
  if (prefs.showDubs !== DEFAULT_GRID_PREFERENCES.showDubs) count += 1;
  return count;
}
