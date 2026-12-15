/**
 * Resolves local bundled asset paths so they work identically on root hosting
 * ("/"), Vite dev server, and GitHub Pages project subpaths ("/repo-name/").
 */
export function resolveAssetUrl(
  url: string | undefined,
  baseUrl: string = getRuntimeBaseUrl()
): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Keep absolute external HTTPS URLs untouched
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const normalizedBase = normalizeBaseUrl(baseUrl);

  // Convert "/src/assets/images/..." or "./src/assets/images/..." relative to BASE_URL
  if (trimmed.startsWith('/src/assets/')) {
    return `${normalizedBase}${trimmed.slice(1)}`;
  }
  if (trimmed.startsWith('./src/assets/')) {
    return `${normalizedBase}${trimmed.slice(2)}`;
  }
  if (trimmed.startsWith('src/assets/')) {
    return `${normalizedBase}${trimmed}`;
  }

  return trimmed;
}

export function normalizeBaseUrl(baseUrl: string): string {
  if (!baseUrl || baseUrl === '/') return '/';
  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
}

function getRuntimeBaseUrl(): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
    if (metaEnv && typeof metaEnv.BASE_URL === 'string' && metaEnv.BASE_URL.length > 0) {
      return metaEnv.BASE_URL;
    }
  } catch {
    // Node unit test runtime fallback
  }
  return './';
}
