function resolveAssetUrl(url, baseUrl = getRuntimeBaseUrl()) {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const normalizedBase = normalizeBaseUrl(baseUrl);
  if (trimmed.startsWith("/src/assets/")) {
    return `${normalizedBase}${trimmed.slice(1)}`;
  }
  if (trimmed.startsWith("./src/assets/")) {
    return `${normalizedBase}${trimmed.slice(2)}`;
  }
  if (trimmed.startsWith("src/assets/")) {
    return `${normalizedBase}${trimmed}`;
  }
  return trimmed;
}
function normalizeBaseUrl(baseUrl) {
  if (!baseUrl || baseUrl === "/") return "/";
  return baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
}
function getRuntimeBaseUrl() {
  try {
    const metaEnv = import.meta.env;
    if (metaEnv && typeof metaEnv.BASE_URL === "string" && metaEnv.BASE_URL.length > 0) {
      return metaEnv.BASE_URL;
    }
  } catch {
  }
  return "./";
}
export {
  normalizeBaseUrl,
  resolveAssetUrl
};
