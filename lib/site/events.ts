// Shapes and wording of the public events API, shared by the server and the browser.
import { pic } from './content';

export type PublicEvent = {
  _id: string;
  title: string;
  description?: string;
  coverImageUrl?: string;
  ruleBookPdfUrl?: string;
  ruleBookText?: string;
  eventDate?: string;
  standardDeadline?: string;
  lateFeeStartDate?: string;
  status?: 'upcoming' | 'live' | 'closed' | 'ended';
  eventType?: string;
  categoriesCount?: number;
  categories?: Array<{ _id?: string; name?: string } | string>;
  eventEnded?: boolean;
  registrationOpen?: boolean;
};

export type ResultEvent = {
  _id: string;
  title: string;
  eventDate?: string;
  eventType?: string;
  categoriesCount?: number;
  hasPublishedResults?: boolean;
};

export type PublicData = { events: PublicEvent[] | null; results: ResultEvent[] | null };

const parse = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

const time = (value?: string) => parse(value)?.getTime() ?? 0;

export const formatDay = (value?: string) =>
  parse(value)?.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) ??
  'Not listed';

/** [day, month, year] for the big figures on a ticket, or null when there is no date. */
export const dayParts = (value?: string) => (parse(value) ? formatDay(value).split(' ') : null);

export const isAhead = (value?: string) => time(value) > Date.now();

export const isOpen = (e: PublicEvent) => stateLabel(e) === 'Registration is open';

export function stateLabel(e: PublicEvent) {
  if (e.eventEnded || e.status === 'ended') return 'Event ended';
  if (e.status === 'closed') return 'Registration closed';
  if (e.status === 'live') return e.registrationOpen === false ? 'Registration closed' : 'Registration is open';
  return 'Coming soon';
}

/** Live events first, then upcoming by date, then finished ones with the latest first. */
export const sortEvents = (events: PublicEvent[]) =>
  [...events].sort(
    (a, b) =>
      Number(b.status === 'live') - Number(a.status === 'live') ||
      Number(Boolean(a.eventEnded)) - Number(Boolean(b.eventEnded)) ||
      (a.eventEnded ? time(b.eventDate) - time(a.eventDate) : time(a.eventDate) - time(b.eventDate)),
  );

export const sortResults = (results: ResultEvent[]) =>
  [...results].sort((a, b) => time(b.eventDate) - time(a.eventDate));

/** A photo from the archive for events without a poster. */
export const spareCover = (e: PublicEvent) => pic(/online international/i.test(e.title) ? 56 : 48);

/** The uploaded poster in a sensible size, made by the site's own image optimizer. */
export const coverOf = (e: PublicEvent) =>
  e.coverImageUrl?.startsWith('https://res.cloudinary.com/')
    ? `/_next/image?url=${encodeURIComponent(e.coverImageUrl)}&w=1200&q=75`
    : e.coverImageUrl || spareCover(e);

export const sentenceCase = (text: string) => {
  const lower = text.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

export const categoryCount = (e: PublicEvent) => e.categories?.length || e.categoriesCount || 0;

export type Bout = { name: string; male: boolean; female: boolean; open: boolean };

/** Categories named "X (MALE)" and "X (FEMALE)" become one line of the fight card. */
export function fightCard(e: PublicEvent): Bout[] {
  const bouts = new Map<string, Bout>();
  for (const c of e.categories ?? []) {
    const full = (typeof c === 'string' ? c : c.name) || 'Category';
    const match = full.match(/^(.*?)\s*\((MALE|FEMALE)\)$/i);
    const name = sentenceCase(match ? match[1] : full);
    const bout = bouts.get(name) ?? { name, male: false, female: false, open: false };
    if (!match) bout.open = true;
    else if (match[2].toLowerCase() === 'male') bout.male = true;
    else bout.female = true;
    bouts.set(name, bout);
  }
  return [...bouts.values()];
}

const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The description as paragraphs, without emoji, shouted headings and the category list shown elsewhere. */
export function storyOf(e: PublicEvent) {
  const lines = (e.description ?? '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .split('COMPETITION CATEGORIES')[0]
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => s && flat(s) !== flat(e.title));
  const sentences = lines.filter((s) => /[a-z]/.test(s));
  return sentences.length ? sentences : lines;
}

/** Guidelines as "Label: text" rows; the first line is a heading when it has no text of its own. */
export function rulesOf(e: PublicEvent) {
  const lines = (e.ruleBookText ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  if (lines.length > 1 && !lines[0].startsWith('- ') && !lines[0].includes(': ')) lines.shift();
  return lines.map((line) => {
    const [, label, text] = line.replace(/^- /, '').match(/^(.*?): (.*)$/) ?? [];
    if (text) return { label, text };
    const plain = line.replace(/^- /, '');
    return {
      text:
        plain === plain.toUpperCase()
          ? plain
              .split('|')
              .map((s) => sentenceCase(s.trim()))
              .join('. ')
          : plain,
    };
  });
}
