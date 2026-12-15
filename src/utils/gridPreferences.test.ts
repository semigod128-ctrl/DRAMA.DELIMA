import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countCustomizedGridOptions,
  DEFAULT_GRID_PREFERENCES,
  getGridContainerClasses,
  getPosterAspectClass,
  GRID_PREFS_STORAGE_KEY,
  loadGridPreferences,
  normalizeGridPreferences,
  saveGridPreferences,
} from './gridPreferences';

test('normalizeGridPreferences falls back cleanly on invalid or malformed inputs', () => {
  assert.deepEqual(normalizeGridPreferences(null), DEFAULT_GRID_PREFERENCES);
  assert.deepEqual(normalizeGridPreferences('corrupt'), DEFAULT_GRID_PREFERENCES);
  assert.deepEqual(
    normalizeGridPreferences({
      layout: 'masonry',
      mobileColumns: 9,
      desktopColumns: 1,
      posterAspect: 'square',
      density: 'huge',
      showSynopsis: 'yes',
    }),
    DEFAULT_GRID_PREFERENCES
  );
});

test('normalizeGridPreferences preserves valid user customizations', () => {
  const custom = normalizeGridPreferences({
    layout: 'grid',
    mobileColumns: 3,
    desktopColumns: 4,
    posterAspect: 'portrait',
    density: 'compact',
    showSynopsis: false,
    showSchedule: false,
    showDubs: true,
  });

  assert.equal(custom.mobileColumns, 3);
  assert.equal(custom.desktopColumns, 4);
  assert.equal(custom.posterAspect, 'portrait');
  assert.equal(custom.density, 'compact');
  assert.equal(custom.showSynopsis, false);
  assert.equal(custom.showSchedule, false);
  assert.equal(custom.showDubs, true);
  assert.equal(countCustomizedGridOptions(custom), 6);
  assert.equal(countCustomizedGridOptions(DEFAULT_GRID_PREFERENCES), 0);
});

test('loadGridPreferences and saveGridPreferences round-trip safely through storage', () => {
  const bag = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => bag.get(k) ?? null,
    setItem: (k: string, v: string) => {
      bag.set(k, v);
    },
  };

  const prefs = {
    ...DEFAULT_GRID_PREFERENCES,
    layout: 'list' as const,
    posterAspect: 'portrait' as const,
    showSynopsis: false,
  };
  saveGridPreferences(prefs, mockStorage);
  assert.ok(bag.has(GRID_PREFS_STORAGE_KEY));

  const restored = loadGridPreferences(mockStorage);
  assert.deepEqual(restored, prefs);

  // Corrupted JSON falls back gracefully without throwing
  bag.set(GRID_PREFS_STORAGE_KEY, '{not-valid-json');
  assert.deepEqual(loadGridPreferences(mockStorage), DEFAULT_GRID_PREFERENCES);
});

test('getGridContainerClasses emits exact responsive Tailwind classes for grid and list modes', () => {
  const defaultClasses = getGridContainerClasses(DEFAULT_GRID_PREFERENCES);
  assert.match(defaultClasses, /\bgrid-cols-2\b/);
  assert.match(defaultClasses, /\blg:grid-cols-3\b/);

  const denseWall = getGridContainerClasses({
    ...DEFAULT_GRID_PREFERENCES,
    mobileColumns: 3,
    desktopColumns: 4,
    density: 'compact',
  });
  assert.match(denseWall, /\bgrid-cols-3\b/);
  assert.match(denseWall, /\bsm:grid-cols-3\b/);
  assert.match(denseWall, /\blg:grid-cols-4\b/);

  const listClasses = getGridContainerClasses({
    ...DEFAULT_GRID_PREFERENCES,
    layout: 'list',
  });
  assert.match(listClasses, /\bflex flex-col\b/);
  assert.doesNotMatch(listClasses, /\bgrid-cols-/);

  assert.equal(getPosterAspectClass('gallery'), 'aspect-[4/3]');
  assert.equal(getPosterAspectClass('portrait'), 'aspect-[2/3]');
  assert.equal(getPosterAspectClass('cinema'), 'aspect-[16/9]');
});
