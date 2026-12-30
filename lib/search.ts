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

/** Pre-built text of one row, folder or card. `digits` holds phone and CNIC numbers without separators. */
export interface SearchEntry {
  text: string;
  digits: string;
}

const FIELD_GAP = ' \u0001 ';

const strings = (values: unknown[]): string[] =>
  values
    .filter((v) => typeof v === 'string' || typeof v === 'number')
    .map((v) => String(v).toLowerCase().replace(/\s+/g, ' ').trim())
    .filter(Boolean);

/** Digits of a phone / CNIC, plus the 0300… form of a +92300… number and the other way round. */
const digitForms = (value: string): string[] => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return [];
  if (/^92\d{10}$/.test(digits)) return [digits, `0${digits.slice(2)}`];
  if (/^0\d{10}$/.test(digits)) return [digits, `92${digits.slice(1)}`];
  return [digits];
};

export function searchEntry(fields: unknown[], numbers: unknown[] = []): SearchEntry {
  const text = strings(fields);
  return {
    text: text.join(FIELD_GAP),
    digits: strings(numbers).flatMap(digitForms).join(' '),
  };
}

export const mergeEntries = (...entries: SearchEntry[]): SearchEntry => ({
  text: entries.map((e) => e.text).join(FIELD_GAP),
  digits: entries.map((e) => e.digits).join(' '),
});

const isNumberTerm = (term: string) => /^[+\d()-]*\d[\d()-]*$/.test(term);
const compact = (value: string) => value.replace(/[^\p{L}\p{N}\u0001]/gu, '');

/**
 * True when every term is found in the entry.
 * - "0300-123", "+92 300 123" and "0300123" all find the same phone; CNICs work with or without dashes.
 * - In a mixed query a short number belongs to the words around it: "under 7" must not match a 7 inside a
 *   phone number, or "Under 17".
 */
export function matchesEntry(entry: SearchEntry, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const numbersOnly = terms.every(isNumberTerm);
  if (numbersOnly && entry.digits.includes(terms.join('').replace(/\D/g, ''))) return true;

  return terms.every((term) => {
    if (isNumberTerm(term)) {
      const digits = term.replace(/\D/g, '');
      if ((numbersOnly || digits.length >= 4) && entry.digits.includes(digits)) return true;
      if (numbersOnly || digits !== term) return entry.text.includes(term);
      return new RegExp(`(^|\\D)${digits}`).test(entry.text);
    }
    if (entry.text.includes(term)) return true;
    // "54kg" / "al-falah": also try without spaces and punctuation, but not for plain words
    // ("ali" must not match "Kamal Iqbal").
    const squeezed = compact(term);
    const isMixed = squeezed !== term || /\d/.test(term);
    return isMixed && squeezed.length >= 2 && compact(entry.text).includes(squeezed);
  });
}
