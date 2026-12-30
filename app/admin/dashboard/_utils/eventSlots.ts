import { cleanStr, getCategoryEntries, resolveSlotVideo, type ResolvedSlotVideo } from '@/lib/slotVideo';
import { getAthletes, getEntityEventId, getRegId } from './adminHelpers';
import { divisionNames } from './savedCards';
import { poolNumber } from '@/lib/results';

/** One athlete + category + division entry of a tournament: one expected video. */
export interface EventSlot extends ResolvedSlotVideo {
  /** Same format as DivisionSlotRow.key. */
  key: string;
  registration: any;
  registrationId: string;
  player: any;
  athleteId: string;
  athleteIndex: number;
  playerName: string;
  teamName: string;
  /** The tournament's category, or null when the entry points to a category that no longer exists. */
  category: any | null;
  categoryId: string;
  categoryIndex: number;
  categoryName: string;
  subCategory: string;
  pool: number | null;
}

const isObjectId = (value: string) => /^[0-9a-f]{24}$/i.test(value);

/** First usable name: skips blanks and raw database ids. */
const firstName = (...values: unknown[]): string =>
  values.map((v) => (typeof v === 'string' ? v.trim() : '')).find((v) => v && !isObjectId(v)) || '';

/**
 * Every entry of a tournament. Unlike the category folders this starts from the athletes, so an entry
 * is still listed when its category was deleted or created again under a new id.
 */
export const buildEventSlots = (registrations: any[], categories: any[], eventId: string): EventSlot[] => {
  const eventCategories = categories.filter((c) => getEntityEventId(c) === eventId);
  const slots: EventSlot[] = [];

  registrations
    .filter((reg) => getEntityEventId(reg) === eventId)
    .forEach((reg) => {
      const registrationId = getRegId(reg);
      const teamName = firstName(reg.teamName, reg.teamId?.teamName) || 'Registered Team';

      getAthletes(reg).forEach((player: any, athleteIndex: number) => {
        const stored = getCategoryEntries(player);
        const entries: any[] =
          stored.length > 0
            ? stored
            : [{ categoryId: player.categoryId, categoryName: player.categoryName || player.category }];

        entries.forEach((entry, categoryIndex) => {
          const isObject = typeof entry === 'object' && entry !== null;
          const id = String((isObject ? entry.categoryId || entry._id || entry.id : entry) || '').trim();
          const name = isObject
            ? firstName(entry.categoryName, entry.name, entry.title)
            : firstName(entry);
          const category =
            eventCategories.find((c) => id && String(c._id) === id) ??
            eventCategories.find((c) => name && cleanStr(c.name) === cleanStr(name)) ??
            (!id && !name && eventCategories.length === 1 ? eventCategories[0] : null);

          const division = firstName(
            ...(isObject ? [entry.subCategory, entry.selectedSubcategory, entry.division, entry.subDivision] : []),
            player.subCategory,
            player.selectedSubcategory,
            player.division,
            player.subDivision,
            player.weightCategory,
            player.weight,
            player.belt
          );
          const configured = category
            ? divisionNames(category).find((d) => cleanStr(d) === cleanStr(division))
            : undefined;

          slots.push({
            key: `${registrationId}_${athleteIndex}_${categoryIndex}`,
            registration: reg,
            registrationId,
            player,
            athleteId: player._id ? String(player._id) : '',
            athleteIndex,
            playerName: String(player.name || '').trim() || `Athlete #${athleteIndex + 1}`,
            teamName,
            category,
            categoryId: String(category?._id || id),
            categoryIndex,
            categoryName: category?.name || name || 'No category',
            // 'white' is only the database default for "not set", unless the category really has it.
            subCategory: configured || (cleanStr(division) === 'white' ? '' : division) || 'Standard Open',
            pool: poolNumber(isObject && stored.length > 0 ? entry.pool : player.pool),
            ...resolveSlotVideo(player, categoryIndex, category?.name),
          });
        });
      });
    });

  return slots;
};
