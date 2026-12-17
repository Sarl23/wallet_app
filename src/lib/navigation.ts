const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CARD_SHARE_PATH =
  /^\/cards\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const BASE_ORIGIN = "http://local.invalid";

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

// Ensures post-auth redirects stay on the current origin (rejects protocol-relative and backslash URLs).
export function getSafeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  try {
    const parsed = new URL(next, BASE_ORIGIN);
    if (parsed.origin !== BASE_ORIGIN) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function extractCardTemplateId(path: string): string | null {
  const match = CARD_SHARE_PATH.exec(path);
  return match ? match[1] : null;
}
