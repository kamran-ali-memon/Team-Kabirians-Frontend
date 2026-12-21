import { getAthletes, getEntityEventId, getMatchingCategoryVideoSlots, getRegId } from './adminHelpers';
import { poolNumber } from '@/lib/results';

/** One athlete + category + sub-category entry of a division (the unit that is pooled and scored). */
export interface DivisionSlotRow {
  key: string;
  registrationId: string;
  athleteId: string;
  athleteIndex: number;
  playerName: string;
  teamName: string;
  gender?: string;
  age?: number;
  categoryId: string;
  categoryName: string;
  categoryIndex: number;
  subCategory: string;
  pool: number | null;
  videoUrl: string;
  videoProvider: string | null;
  youtubeId: string | null;
}

export const ALL_ATHLETES = 'All Athletes';

/**
 * Lists every slot of an (event + category [+ sub-category]) division. Pass subName 'All Athletes'
 * (or '') for every sub-category of the category.
 */
export const buildDivisionSlotRows = (
  registrations: any[],
  categories: any[],
  eventId: string,
  category: { _id?: string; name?: string },
  subName: string
): DivisionSlotRow[] => {
  const targetEvId = String(eventId || '');
  const eventCatsCount = categories.filter((c) => getEntityEventId(c) === targetEvId).length;
  const rows: DivisionSlotRow[] = [];

  registrations
    .filter((r) => getEntityEventId(r) === targetEvId)
    .forEach((reg) => {
      const regId = getRegId(reg);
      const teamName = reg.teamName || reg.teamId?.teamName || 'Registered Team';
      getAthletes(reg).forEach((player: any, athIdx: number) => {
        getMatchingCategoryVideoSlots(
          player,
          reg,
          athIdx,
          String(category._id || ''),
          String(category.name || ''),
          subName === ALL_ATHLETES ? '' : subName,
          eventCatsCount
        ).forEach((slot) => {
          rows.push({
            key: `${regId}_${athIdx}_${slot.categoryIndex}`,
            registrationId: regId,
            athleteId: player._id ? String(player._id) : '',
            athleteIndex: athIdx,
            playerName: String(player.name || '').trim(),
            teamName,
            gender: player.gender,
            age: player.age,
            categoryId: String(category._id || slot.categoryId || ''),
            categoryName: String(category.name || slot.categoryName || ''),
            categoryIndex: slot.categoryIndex,
            subCategory: slot.subName,
            pool: poolNumber(slot.pool),
            videoUrl: slot.videoUrl || '',
            videoProvider: slot.videoProvider,
            youtubeId: slot.youtubeId,
          });
        });
      });
    });

  return rows;
};

/** Payload the pool endpoints use to find a slot. */
export const slotPayload = (row: DivisionSlotRow) => ({
  registrationId: row.registrationId,
  athleteId: row.athleteId,
  athleteIndex: row.athleteIndex,
  categoryId: row.categoryId,
  categoryIndex: row.categoryIndex,
  categoryName: row.categoryName,
  subCategory: row.subCategory,
});

export type PoolFilter = 'all' | 'unassigned' | number;

export const filterRowsByPool = <T extends { pool: number | null }>(rows: T[], filter: PoolFilter): T[] => {
  if (filter === 'all') return rows;
  if (filter === 'unassigned') return rows.filter((r) => !r.pool);
  return rows.filter((r) => r.pool === filter);
};

/** Falls back to "All" when the selected pool no longer exists (pools cleared or re-split smaller). */
export const effectivePoolFilter = (filter: PoolFilter, rows: Array<{ pool: number | null }>): PoolFilter => {
  if (typeof filter !== 'number') return filter === 'unassigned' && !rows.some((r) => r.pool) ? 'all' : filter;
  return rows.some((r) => r.pool === filter) ? filter : 'all';
};
