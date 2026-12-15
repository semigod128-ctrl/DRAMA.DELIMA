const VALID_TABS = ["discover", "feed", "watchlist"];
function parseHashRoute(rawHash) {
  const cleaned = String(rawHash || "").replace(/^#\/?/, "").trim();
  if (!cleaned) {
    return { tab: "discover", dramaId: null };
  }
  if (cleaned.startsWith("drama/")) {
    const rawId = cleaned.slice("drama/".length).split(/[?#&]/)[0] || "";
    let decoded = rawId;
    try {
      decoded = decodeURIComponent(rawId);
    } catch {
      decoded = rawId;
    }
    const safeId = decoded.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128);
    return {
      tab: "discover",
      dramaId: safeId || null
    };
  }
  const segment = cleaned.split(/[/?#&]/)[0].toLowerCase();
  if (VALID_TABS.includes(segment)) {
    return { tab: segment, dramaId: null };
  }
  return { tab: "discover", dramaId: null };
}
function buildHashRoute(tab, dramaId) {
  if (dramaId && dramaId.trim()) {
    const safeId = dramaId.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128);
    if (safeId) {
      return `#drama/${encodeURIComponent(safeId)}`;
    }
  }
  return `#${tab}`;
}
function buildShareableDramaUrl(currentHref, dramaId) {
  const baseHref = currentHref.split("#")[0];
  return `${baseHref}${buildHashRoute("discover", dramaId)}`;
}
export {
  buildHashRoute,
  buildShareableDramaUrl,
  parseHashRoute
};
