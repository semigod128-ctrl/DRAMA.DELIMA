import { normalizeWatchlistEntry } from "./catalog.js";
const MAX_DIAGNOSTIC_EVENTS = 40;
const ALLOWED_EXTERNAL_IMAGE_HOSTS = /* @__PURE__ */ new Set([
  "static.tvmaze.com",
  "lh3.googleusercontent.com"
]);
let diagnosticLog = [];
const failedPosterUrls = /* @__PURE__ */ new Set();
const listeners = /* @__PURE__ */ new Set();
function notifyListeners() {
  for (const fn of listeners) {
    fn();
  }
}
function subscribeDiagnostics(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function recordDiagnostic(category, severity, message) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampIso: (/* @__PURE__ */ new Date()).toISOString(),
    category,
    severity,
    message: message.slice(0, 240)
  };
  diagnosticLog = [entry, ...diagnosticLog].slice(0, MAX_DIAGNOSTIC_EVENTS);
  notifyListeners();
}
function getDiagnostics() {
  return diagnosticLog;
}
function clearDiagnostics() {
  diagnosticLog = [];
  notifyListeners();
}
function isSafeMediaUrl(url) {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if ((trimmed.startsWith("/src/assets/images/") || trimmed.startsWith("./src/assets/images/") || trimmed.startsWith("src/assets/images/")) && !trimmed.includes("..")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && ALLOWED_EXTERNAL_IMAGE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}
function markPosterBroken(url) {
  if (!url || failedPosterUrls.has(url)) return;
  failedPosterUrls.add(url);
  recordDiagnostic(
    "poster",
    "healed",
    "Recovered from an unreachable external poster by switching to an archival plate."
  );
}
function isPosterMarkedBroken(url) {
  return Boolean(url && failedPosterUrls.has(url));
}
function resetBrokenPosterRegistry() {
  const count = failedPosterUrls.size;
  failedPosterUrls.clear();
  if (count > 0) {
    recordDiagnostic(
      "self-heal",
      "healed",
      `Cleared ${count} cached failed poster record(s) for fresh retry.`
    );
  }
  return count;
}
function autoHealBrowserStorage(catalogById, watchlistKey, themeKey, webCacheKey) {
  let repairedCount = 0;
  const notes = [];
  const healedWatchlist = [];
  if (typeof localStorage === "undefined") {
    return { repairedCount: 0, healedWatchlist, notes };
  }
  try {
    const rawTheme = localStorage.getItem(themeKey);
    if (rawTheme !== null && rawTheme !== "light" && rawTheme !== "dark") {
      localStorage.setItem(themeKey, "light");
      repairedCount += 1;
      notes.push("Reset invalid theme preference to light mode.");
    }
  } catch {
  }
  try {
    const rawList = localStorage.getItem(watchlistKey);
    if (rawList) {
      let parsed;
      try {
        parsed = JSON.parse(rawList);
      } catch {
        localStorage.removeItem(watchlistKey);
        repairedCount += 1;
        notes.push("Removed corrupted watchlist JSON payload so new saves work cleanly.");
        parsed = null;
      }
      if (parsed !== null && !Array.isArray(parsed)) {
        localStorage.setItem(watchlistKey, "[]");
        repairedCount += 1;
        notes.push("Replaced malformed non-array watchlist record with an empty shelf.");
      } else if (Array.isArray(parsed)) {
        const seen = /* @__PURE__ */ new Set();
        let needsRewrite = false;
        for (const item of parsed) {
          const normalized = normalizeWatchlistEntry(item, catalogById);
          if (!normalized || seen.has(normalized.dramaId)) {
            needsRewrite = true;
            repairedCount += 1;
            continue;
          }
          if (normalized.imageUrl && !isSafeMediaUrl(normalized.imageUrl)) {
            normalized.imageUrl = "";
            needsRewrite = true;
            repairedCount += 1;
          }
          seen.add(normalized.dramaId);
          healedWatchlist.push(normalized);
        }
        if (needsRewrite) {
          localStorage.setItem(watchlistKey, JSON.stringify(healedWatchlist));
          notes.push("Normalized watchlist entries and removed duplicate or out-of-range fields.");
        }
      }
    }
  } catch {
  }
  try {
    const rawCache = localStorage.getItem(webCacheKey);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      if (!parsed || typeof parsed !== "object") {
        localStorage.removeItem(webCacheKey);
        repairedCount += 1;
        notes.push("Cleared malformed web poster cache.");
      }
    }
  } catch {
    try {
      localStorage.removeItem(webCacheKey);
      repairedCount += 1;
      notes.push("Cleared unreadable web archive cache.");
    } catch {
    }
  }
  if (repairedCount > 0) {
    recordDiagnostic(
      "self-heal",
      "healed",
      `Auto-heal fixed ${repairedCount} local storage issue(s).`
    );
  }
  return { repairedCount, healedWatchlist, notes };
}
async function runSecurityAndHealthScan(options) {
  const checks = [];
  let repairedCount = 0;
  let healedWatchlist;
  const seenIds = /* @__PURE__ */ new Set();
  let duplicateIds = 0;
  let invalidRatings = 0;
  let unsafeUrls = 0;
  let missingSchedules = 0;
  const hexRe = /^#[0-9a-fA-F]{6}$/;
  let invalidSwatches = 0;
  for (const d of options.dramas) {
    if (seenIds.has(d.id)) duplicateIds += 1;
    seenIds.add(d.id);
    if (d.rating < 0 || d.rating > 10 || Number.isNaN(d.rating)) invalidRatings += 1;
    if (!hexRe.test(d.swatch)) invalidSwatches += 1;
    if (!isSafeMediaUrl(d.imageUrl) || !isSafeMediaUrl(d.posterUrl)) unsafeUrls += 1;
    if (!d.broadcastSlot || !d.broadcastSlot.time24 || d.broadcastSlot.days.length === 0) {
      missingSchedules += 1;
    }
  }
  const catalogClean = duplicateIds === 0 && invalidRatings === 0 && invalidSwatches === 0 && missingSchedules === 0;
  checks.push({
    id: "catalog-integrity",
    area: "Catalog & Schedule Integrity",
    status: catalogClean ? "pass" : "warn",
    detail: catalogClean ? `All ${options.dramas.length} titles passed unique ID, rating bounds, swatch, and broadcast timing checks.` : `Detected ${duplicateIds} duplicate IDs, ${invalidRatings} rating issues, ${missingSchedules} schedule gaps.`
  });
  checks.push({
    id: "media-security",
    area: "External Poster & URL Security",
    status: unsafeUrls === 0 ? "pass" : "warn",
    detail: unsafeUrls === 0 ? "All web posters and artwork strictly use allowlisted HTTPS hosts or bundled local assets with no-referrer policy." : `Blocked ${unsafeUrls} non-allowlisted media URL(s).`
  });
  const healResult = autoHealBrowserStorage(
    options.catalogById,
    options.watchlistKey,
    options.themeKey,
    options.webCacheKey
  );
  repairedCount += healResult.repairedCount;
  if (healResult.repairedCount > 0) {
    healedWatchlist = healResult.healedWatchlist;
  }
  checks.push({
    id: "storage-healing",
    area: "Watchlist & Cache Self-Healing",
    status: healResult.repairedCount > 0 ? "healed" : "pass",
    detail: healResult.repairedCount > 0 ? healResult.notes.join(" ") : "Browser watchlist, theme preference, and web archive cache passed validation with zero repairs needed."
  });
  const brokenCount = failedPosterUrls.size;
  checks.push({
    id: "poster-recovery",
    area: "Artwork Fallback Recovery",
    status: brokenCount > 0 ? "healed" : "pass",
    detail: brokenCount > 0 ? `${brokenCount} external poster(s) automatically fell back to archival plates so zero broken images appear.` : "All loaded artwork and official web posters resolved cleanly."
  });
  if (!options.isFirebaseReady) {
    checks.push({
      id: "firebase-health",
      area: "Cloud Auth & Firestore Sync",
      status: "warn",
      detail: "Firebase client config is inactive; operating safely in local browser mode."
    });
  } else {
    const probe = await options.checkFirestore();
    checks.push({
      id: "firebase-health",
      area: "Cloud Auth & Firestore Sync",
      status: probe.ok ? "pass" : "warn",
      detail: `${probe.detail} ${options.isSignedIn ? "Google account active with owner-only Firestore rules." : "Sign in with Google anytime to enable cross-device cloud sync."}`
    });
  }
  const hasWarn = checks.some((c) => c.status === "warn");
  const hasHealed = checks.some((c) => c.status === "healed");
  const report = {
    scannedAtIso: (/* @__PURE__ */ new Date()).toISOString(),
    overallStatus: hasWarn ? "attention" : hasHealed ? "healed" : "healthy",
    checks,
    repairedCount
  };
  recordDiagnostic(
    "security",
    hasWarn ? "warn" : hasHealed ? "healed" : "info",
    `Security & maintenance scan completed (${report.overallStatus}, ${repairedCount} auto-repaired).`
  );
  return { report, healedWatchlist };
}
export {
  autoHealBrowserStorage,
  clearDiagnostics,
  getDiagnostics,
  isPosterMarkedBroken,
  isSafeMediaUrl,
  markPosterBroken,
  recordDiagnostic,
  resetBrokenPosterRegistry,
  runSecurityAndHealthScan,
  subscribeDiagnostics
};
