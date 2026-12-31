import { matchesEntry, mergeEntries, normalizeQuery, searchEntry, type SearchEntry } from '@/lib/search';
import type { SavedResultCard } from '@/lib/resultCards';
import { cleanStr, getCategoryEntries } from '@/lib/slotVideo';
import { getAthletes, getEntityEventId } from './adminHelpers';
import { buildEventSlots, type EventSlot } from './eventSlots';
import { divisionNames } from './savedCards';

/**
 * The admin portal has one search box. Every tab asks this object whether a row, folder or card
 * matches it, so a query means the same thing on every tab. With an empty box everything matches.
 */
export interface AdminSearch {
  active: boolean;
  /** Trimmed text, for messages. */
  query: string;
  /** Free-form row: plain fields, and phone / CNIC fields. */
  fields: (text: unknown[], numbers?: unknown[]) => boolean;
  /** The tournament's own details (title, venue, status…). */
  event: (event: any) => boolean;
  category: (category: any) => boolean;
  /** Team details, or any of its athletes. */
  registration: (registration: any) => boolean;
  /** Team details only. */
  team: (registration: any) => boolean;
  athlete: (athlete: any) => boolean;
  slot: (slot: EventSlot) => boolean;
  card: (card: SavedResultCard) => boolean;
}

const eventEntry = (event: any): SearchEntry =>
  searchEntry([event.title, event.name, event.venue, event.city, event.location, event.status, event.eventType]);

const categoryEntry = (category: any): SearchEntry => searchEntry([category.name, ...divisionNames(category)]);

const teamEntry = (reg: any): SearchEntry =>
  searchEntry(
    [
      reg.teamName, reg.teamId?.teamName, reg.coachName, reg.teamHead?.name, reg.teamId?.teamHeadName, reg.userId?.name,
      reg.coachEmail, reg.email, reg.userId?.email, reg.country, reg.city, reg.registrationStatus || reg.status,
      reg.transactionId, reg.remainingTransactionId,
    ],
    [reg.coachPhone, reg.phone, reg.teamHead?.phone, reg.teamId?.contactPhone, reg.userId?.phone, reg.userId?.phoneNumber]
  );

const personEntry = (athlete: any): SearchEntry =>
  searchEntry([athlete.name], [athlete.cnic, athlete.cnicOrBForm, athlete.bForm, athlete.phone]);

/** An athlete with all of their categories. */
const athleteEntry = (athlete: any, categoryNames: Map<string, string>): SearchEntry => {
  const entries = getCategoryEntries(athlete);
  const own = entries.length > 0 ? entries : [athlete];
  return mergeEntries(
    personEntry(athlete),
    searchEntry(
      own.flatMap((entry) =>
        typeof entry === 'object' && entry !== null
          ? [
              entry.categoryName || entry.category,
              categoryNames.get(String(entry.categoryId || entry._id || '')),
              entry.subCategory || entry.selectedSubcategory || entry.division || athlete.subCategory,
            ]
          : [categoryNames.get(String(entry)) || entry, athlete.subCategory]
      )
    )
  );
};

// Row text is kept between keystrokes. Records are replaced, never edited, when data changes, and the
// athlete text also depends on the category list, so it is kept per list.
const teamEntries = new WeakMap<object, SearchEntry>();
const athleteEntries = new WeakMap<object, WeakMap<object, SearchEntry>>();

const cached = (cache: WeakMap<object, SearchEntry>, item: object, build: () => SearchEntry): SearchEntry => {
  const known = cache.get(item);
  if (known) return known;
  const entry = build();
  cache.set(item, entry);
  return entry;
};

export const createAdminSearch = (rawQuery: string, categories: any[]): AdminSearch => {
  const terms = normalizeQuery(rawQuery);
  const active = terms.length > 0;
  const matches = (entry: () => SearchEntry) => !active || matchesEntry(entry(), terms);

  const categoryNames = new Map<string, string>(categories.map((c) => [String(c._id), String(c.name || '')]));
  const listCache = athleteEntries.get(categories) ?? new WeakMap<object, SearchEntry>();
  athleteEntries.set(categories, listCache);
  const teamEntryOf = (reg: any) => cached(teamEntries, reg, () => teamEntry(reg));
  const athleteEntryOf = (athlete: any) => cached(listCache, athlete, () => athleteEntry(athlete, categoryNames));

  const matchesRegistration = (reg: any) =>
    matches(() => teamEntryOf(reg)) ||
    // Checked per athlete, so "ali khan" does not match a team with one Ali and another Khan.
    getAthletes(reg).some((a) => matches(() => mergeEntries(teamEntryOf(reg), athleteEntryOf(a))));
  // Several lists on a tab ask about the same registrations.
  const registrationMatches = new WeakMap<object, boolean>();

  return {
    active,
    query: rawQuery.trim(),
    fields: (text, numbers) => matches(() => searchEntry(text, numbers)),
    event: (event) => matches(() => eventEntry(event)),
    category: (category) => matches(() => categoryEntry(category)),
    team: (reg) => matches(() => teamEntryOf(reg)),
    registration: (reg) => {
      const result = registrationMatches.get(reg) ?? matchesRegistration(reg);
      registrationMatches.set(reg, result);
      return result;
    },
    athlete: (athlete) => matches(() => athleteEntryOf(athlete)),
    slot: (slot) =>
      matches(() =>
        mergeEntries(
          teamEntryOf(slot.registration),
          personEntry(slot.player),
          searchEntry([slot.categoryName, slot.subCategory])
        )
      ),
    card: (card) =>
      matches(() =>
        searchEntry([
          card.categoryName, card.subCategory, card.pool ? `Poll ${card.pool} Pool ${card.pool}` : '',
          ...card.rows.flatMap((row) => [row.name, row.team, row.city]),
        ])
      ),
  };
};

/**
 * Filters a list. When nothing in it matches but the query names the place that is open (say, the
 * tournament's title), the whole list is shown instead of an empty page.
 */
export const filterOrAll = <T>(items: T[], matches: (item: T) => boolean, placeMatches: boolean): T[] => {
  const found = items.filter(matches);
  return found.length === 0 && placeMatches ? items : found;
};

/** Which folders and rows of one open tournament match the search. */
export interface FolderSearch {
  /** Nothing is hidden: no search, or the query is the tournament's own title. */
  showsAll: boolean;
  category: (category: any) => boolean;
  division: (category: any, division: string) => boolean;
  /** Row key: registrationId_athleteIndex_categoryIndex. */
  row: (key: string) => boolean;
}

export const createFolderSearch = (
  search: AdminSearch,
  event: any | null,
  registrations: any[],
  categories: any[]
): FolderSearch => {
  const everything: FolderSearch = { showsAll: true, category: () => true, division: () => true, row: () => true };
  if (!search.active || !event) return everything;

  const eventId = String(event._id || event.id);
  const found = buildEventSlots(registrations, categories, eventId).filter(search.slot);
  const eventCategories = categories.filter((c) => getEntityEventId(c) === eventId);
  if (found.length === 0 && !eventCategories.some(search.category) && search.event(event)) return everything;

  const divisionKey = (categoryId: unknown, division: string) => `${categoryId}|${cleanStr(division)}`;
  const rows = new Set(found.map((s) => s.key));
  const foundCategories = new Set(found.map((s) => s.categoryId));
  const foundDivisions = new Set(found.map((s) => divisionKey(s.categoryId, s.subCategory)));

  return {
    showsAll: false,
    category: (category) => foundCategories.has(String(category._id)) || search.category(category),
    division: (category, division) =>
      foundDivisions.has(divisionKey(category._id, division)) || search.fields([category.name, division]),
    row: (key) => rows.has(key),
  };
};
