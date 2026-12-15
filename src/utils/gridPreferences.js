const GRID_PREFS_STORAGE_KEY = "dramadelima-grid-prefs-v1";
const DEFAULT_GRID_PREFERENCES = {
  layout: "grid",
  mobileColumns: 2,
  desktopColumns: 3,
  posterAspect: "gallery",
  density: "comfortable",
  showSynopsis: true,
  showSchedule: true,
  showDubs: true
};
const VALID_LAYOUTS = /* @__PURE__ */ new Set(["grid", "list"]);
const VALID_MOBILE_COLS = /* @__PURE__ */ new Set([1, 2, 3]);
const VALID_DESKTOP_COLS = /* @__PURE__ */ new Set([2, 3, 4]);
const VALID_ASPECTS = /* @__PURE__ */ new Set(["gallery", "portrait", "cinema"]);
const VALID_DENSITIES = /* @__PURE__ */ new Set(["comfortable", "compact"]);
function normalizeGridPreferences(raw) {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_GRID_PREFERENCES };
  }
  const obj = raw;
  const layout = VALID_LAYOUTS.has(obj.layout) ? obj.layout : DEFAULT_GRID_PREFERENCES.layout;
  const mobileColumns = VALID_MOBILE_COLS.has(
    obj.mobileColumns
  ) ? obj.mobileColumns : DEFAULT_GRID_PREFERENCES.mobileColumns;
  const desktopColumns = VALID_DESKTOP_COLS.has(
    obj.desktopColumns
  ) ? obj.desktopColumns : DEFAULT_GRID_PREFERENCES.desktopColumns;
  const posterAspect = VALID_ASPECTS.has(obj.posterAspect) ? obj.posterAspect : DEFAULT_GRID_PREFERENCES.posterAspect;
  const density = VALID_DENSITIES.has(obj.density) ? obj.density : DEFAULT_GRID_PREFERENCES.density;
  return {
    layout,
    mobileColumns,
    desktopColumns,
    posterAspect,
    density,
    showSynopsis: typeof obj.showSynopsis === "boolean" ? obj.showSynopsis : DEFAULT_GRID_PREFERENCES.showSynopsis,
    showSchedule: typeof obj.showSchedule === "boolean" ? obj.showSchedule : DEFAULT_GRID_PREFERENCES.showSchedule,
    showDubs: typeof obj.showDubs === "boolean" ? obj.showDubs : DEFAULT_GRID_PREFERENCES.showDubs
  };
}
function loadGridPreferences(storage) {
  try {
    const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return { ...DEFAULT_GRID_PREFERENCES };
    const raw = store.getItem(GRID_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GRID_PREFERENCES };
    return normalizeGridPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_GRID_PREFERENCES };
  }
}
function saveGridPreferences(prefs, storage) {
  try {
    const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return;
    store.setItem(GRID_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
  }
}
const MOBILE_COL_CLASSES = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3"
};
const TABLET_COL_CLASSES = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2",
  4: "sm:grid-cols-3"
};
const DESKTOP_COL_CLASSES = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4"
};
function getGridContainerClasses(prefs) {
  if (prefs.layout === "list") {
    return prefs.density === "compact" ? "mt-5 flex flex-col gap-2.5 sm:gap-3" : "mt-6 flex flex-col gap-3.5 sm:gap-4";
  }
  const mobileGap = prefs.mobileColumns === 3 ? "gap-2.5" : prefs.mobileColumns === 2 || prefs.density === "compact" ? "gap-3" : "gap-5";
  const desktopGap = prefs.density === "compact" || prefs.desktopColumns === 4 ? "sm:gap-4 lg:gap-5" : "sm:gap-6 lg:gap-7";
  return [
    "mt-6 grid",
    MOBILE_COL_CLASSES[prefs.mobileColumns],
    TABLET_COL_CLASSES[prefs.desktopColumns],
    DESKTOP_COL_CLASSES[prefs.desktopColumns],
    mobileGap,
    desktopGap
  ].join(" ");
}
const POSTER_ASPECT_CLASSES = {
  gallery: "aspect-[4/3]",
  portrait: "aspect-[2/3]",
  cinema: "aspect-[16/9]"
};
function getPosterAspectClass(aspect) {
  return POSTER_ASPECT_CLASSES[aspect];
}
function countCustomizedGridOptions(prefs) {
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
export {
  DEFAULT_GRID_PREFERENCES,
  GRID_PREFS_STORAGE_KEY,
  countCustomizedGridOptions,
  getGridContainerClasses,
  getPosterAspectClass,
  loadGridPreferences,
  normalizeGridPreferences,
  saveGridPreferences
};
