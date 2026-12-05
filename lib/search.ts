/**
 * Case-insensitive text search across an object's values (nested objects and
 * arrays included, up to `maxDepth`). URLs, data URIs and very long strings are
 * skipped so that image links or base64 blobs don't produce false matches.
 * Every whitespace-separated term must match somewhere ("ali kyorugi").
 */
export function normalizeQuery(query: string): string[] {
  return query.toLowerCase().trim().split(/\s+/).filter(Boolean);
}

function collectText(value: unknown, out: string[], depth: number, maxDepth: number): void {
  if (value === null || value === undefined) return;
  if (typeof value === 'string') {
    if (value.length > 300 || /^(https?:|data:|blob:)/i.test(value)) return;
    out.push(value.toLowerCase());
    return;
  }
  if (typeof value === 'number') {
    out.push(String(value));
    return;
  }
  if (depth >= maxDepth || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const v of value) collectText(v, out, depth + 1, maxDepth);
    return;
  }
  for (const v of Object.values(value as Record<string, unknown>)) {
    collectText(v, out, depth + 1, maxDepth);
  }
}

export function searchableText(item: unknown, maxDepth = 6): string {
  const parts: string[] = [];
  collectText(item, parts, 0, maxDepth);
  return parts.join(' \u0001 ');
}

export function matchesSearch(item: unknown, query: string | string[], maxDepth = 6): boolean {
  const terms = Array.isArray(query) ? query : normalizeQuery(query);
  if (terms.length === 0) return true;
  const text = searchableText(item, maxDepth);
  return terms.every((t) => text.includes(t));
}
