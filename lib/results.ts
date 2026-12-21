// Shared result helpers: medal / position options, legacy label mapping, pools and slot matching.
// Must stay in step with backend-cloned/utils/resultPositions.js.

export const RESULT_POSITIONS = ['Gold', 'Silver', '1st Bronze', '2nd Bronze', 'Participation'] as const;
export type ResultPosition = (typeof RESULT_POSITIONS)[number];

export const POOL_COUNT_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export type MedalKind = 'gold' | 'silver' | 'bronze' | 'participation' | 'pending';

const cleanStr = (val: any): string =>
  String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/**
 * Canonical position for a stored value. New records already hold one of RESULT_POSITIONS;
 * older records hold labels such as "1st (Gold 🥇)", "3rd (Bronze 🥉)", "Bronze" or "Participant".
 * Returns '' when nothing is assigned. Legacy bronze (single 3rd place) maps to "Bronze".
 */
export const displayPosition = (raw: any): string => {
  const value = String(raw ?? '').trim();
  if (!value) return '';
  const exact = RESULT_POSITIONS.find((p) => p.toLowerCase() === value.toLowerCase());
  if (exact) return exact;
  const lower = value.toLowerCase();
  if (lower.includes('gold') || lower === '1' || lower === '1st') return 'Gold';
  if (lower.includes('silver') || lower === '2' || lower === '2nd') return 'Silver';
  if (lower.includes('bronze') || lower === '3' || lower === '3rd') {
    if (/1st\s*bronze/.test(lower)) return '1st Bronze';
    if (/2nd\s*bronze/.test(lower)) return '2nd Bronze';
    return 'Bronze';
  }
  if (lower.startsWith('particip') || lower.includes('finisher')) return 'Participation';
  return value;
};

/** Value to preselect in a position <select> (legacy single bronze opens as 1st Bronze). */
export const positionSelectValue = (raw: any): ResultPosition | '' => {
  const shown = displayPosition(raw);
  if (shown === 'Bronze') return '1st Bronze';
  return (RESULT_POSITIONS as readonly string[]).includes(shown) ? (shown as ResultPosition) : '';
};

export const medalKind = (raw: any): MedalKind => {
  const shown = displayPosition(raw);
  if (shown === 'Gold') return 'gold';
  if (shown === 'Silver') return 'silver';
  if (shown.includes('Bronze')) return 'bronze';
  if (shown === 'Participation') return 'participation';
  return 'pending';
};

export const isMedal = (raw: any) => ['gold', 'silver', 'bronze'].includes(medalKind(raw));

export const MEDAL_EMOJI: Record<MedalKind, string> = {
  gold: '🥇',
  silver: '🥈',
  bronze: '🥉',
  participation: '🎖️',
  pending: '',
};

export const MEDAL_BADGE_CLASS: Record<MedalKind, string> = {
  gold: 'bg-amber-50 text-amber-800 border-amber-300',
  silver: 'bg-slate-100 text-slate-800 border-slate-300',
  bronze: 'bg-orange-50 text-orange-900 border-orange-300',
  participation: 'bg-blue-50 text-blue-800 border-blue-200',
  pending: 'bg-slate-50 text-slate-500 border-slate-200',
};

/** Numeric score or null (legacy text scores such as "3-0" are not numeric). */
export const scoreNumber = (raw: any): number | null => {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = typeof raw === 'number' ? raw : Number(String(raw).trim());
  return Number.isFinite(num) ? num : null;
};

export const formatScore = (raw: any): string => {
  if (raw === null || raw === undefined || raw === '') return '';
  const num = scoreNumber(raw);
  return num === null ? String(raw) : String(Math.round(num * 1000) / 1000);
};

export const poolNumber = (raw: any): number | null => {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(String(raw).replace(/^pool\s*/i, ''));
  return Number.isInteger(num) && num > 0 ? num : null;
};

export const poolLabel = (raw: any): string => {
  const num = poolNumber(raw);
  return num ? `Pool ${num}` : 'Unassigned';
};

const idStr = (val: any): string => {
  if (!val) return '';
  if (typeof val === 'object') return String(val._id || val.id || '');
  return String(val);
};

export interface SlotIdentity {
  eventId: string;
  registrationId?: string;
  athleteId?: string;
  playerName: string;
  teamName?: string;
  categoryId?: string;
  categoryName?: string;
  categoryIndex?: number;
  subCategory?: string;
}

/**
 * Finds the result saved for one (athlete + category + sub-category) slot.
 * Priority: registration + category index, then registration + sub-category, then legacy records
 * (saved before slot ids existed, one per event + player + category).
 */
export const findSlotResult = (results: any[], slot: SlotIdentity): any | null => {
  if (!Array.isArray(results) || results.length === 0) return null;
  const playerKey = String(slot.playerName || '').trim().toLowerCase();
  const catId = String(slot.categoryId || '').trim().toLowerCase();
  const catName = cleanStr(slot.categoryName);
  const subKey = cleanStr(slot.subCategory);
  const regId = String(slot.registrationId || '');

  const candidates = results.filter((r) => {
    if (idStr(r.eventId) !== String(slot.eventId)) return false;
    if (String(r.playerName || '').trim().toLowerCase() !== playerKey) return false;
    const rCatId = String(r.categoryId || '').trim().toLowerCase();
    const sameCat = (catId && rCatId && rCatId === catId) || (catName && cleanStr(r.categoryName) === catName);
    return Boolean(sameCat);
  });
  if (candidates.length === 0) return null;

  if (regId) {
    const ownReg = candidates.filter((r) => r.registrationId && idStr(r.registrationId) === regId);
    const byIndex = ownReg.find(
      (r) => slot.categoryIndex !== undefined && r.categoryIndex !== null && r.categoryIndex !== undefined && r.categoryIndex === slot.categoryIndex
    );
    if (byIndex) return byIndex;
    const bySub = ownReg.find((r) => (r.categoryIndex === null || r.categoryIndex === undefined) && cleanStr(r.subCategory) === subKey);
    if (bySub) return bySub;
  } else {
    const bySub = candidates.find((r) => cleanStr(r.subCategory) === subKey);
    if (bySub) return bySub;
  }

  const teamKey = String(slot.teamName || '').trim().toLowerCase();
  return (
    candidates.find(
      (r) =>
        !r.registrationId &&
        (!teamKey || !r.teamName || String(r.teamName).trim().toLowerCase() === teamKey)
    ) || null
  );
};

/** Sorts rows with a numeric score first (high -> low), then the rest in their original order. */
export const sortByScoreDesc = <T,>(rows: T[], getScore: (row: T) => any): T[] =>
  rows
    .map((row, idx) => ({ row, idx, score: scoreNumber(getScore(row)) }))
    .sort((a, b) => {
      if (a.score === null && b.score === null) return a.idx - b.idx;
      if (a.score === null) return 1;
      if (b.score === null) return -1;
      return b.score - a.score || a.idx - b.idx;
    })
    .map((x) => x.row);
