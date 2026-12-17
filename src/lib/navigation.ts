const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CARD_SHARE_PATH =
  /^\/cards\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

// Ensures post-auth redirects only navigate to local relative paths.
export function getSafeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

export function extractCardTemplateId(path: string): string | null {
  const match = CARD_SHARE_PATH.exec(path);
  return match ? match[1] : null;
}
