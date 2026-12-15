import type { ActiveTab } from '../types/drama';

export interface HashRouteState {
  tab: ActiveTab;
  dramaId: string | null;
}

const VALID_TABS: readonly ActiveTab[] = ['discover', 'feed', 'watchlist'];

/**
 * Parses a URL hash fragment (e.g. "#feed", "#watchlist", "#drama/parizaad")
 * into a deterministic app route state suitable for static GitHub Pages hosting.
 */
export function parseHashRoute(rawHash: string): HashRouteState {
  const cleaned = String(rawHash || '')
    .replace(/^#\/?/, '')
    .trim();

  if (!cleaned) {
    return { tab: 'discover', dramaId: null };
  }

  if (cleaned.startsWith('drama/')) {
    const rawId = cleaned.slice('drama/'.length).split(/[?#&]/)[0] || '';
    let decoded = rawId;
    try {
      decoded = decodeURIComponent(rawId);
    } catch {
      decoded = rawId;
    }
    const safeId = decoded.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    return {
      tab: 'discover',
      dramaId: safeId || null,
    };
  }

  const segment = cleaned.split(/[/?#&]/)[0].toLowerCase() as ActiveTab;
  if (VALID_TABS.includes(segment)) {
    return { tab: segment, dramaId: null };
  }

  return { tab: 'discover', dramaId: null };
}

/**
 * Serializes active tab or open drama detail into a clean hash fragment.
 */
export function buildHashRoute(tab: ActiveTab, dramaId?: string | null): string {
  if (dramaId && dramaId.trim()) {
    const safeId = dramaId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    if (safeId) {
      return `#drama/${encodeURIComponent(safeId)}`;
    }
  }
  return `#${tab}`;
}

/**
 * Builds a complete shareable URL preserving any GitHub Pages repository subpath.
 */
export function buildShareableDramaUrl(currentHref: string, dramaId: string): string {
  const baseHref = currentHref.split('#')[0];
  return `${baseHref}${buildHashRoute('discover', dramaId)}`;
}
