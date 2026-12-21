import { getEntityEventId } from './adminHelpers';
import { ALL_ATHLETES, buildDivisionSlotRows } from './resultRows';
import { displayPosition, findSlotResult, formatScore, medalKind, scoreNumber } from '@/lib/results';

/** One exported line: an athlete category entry with its result (if any). */
interface ExportRow {
  categoryName: string;
  subCategory: string;
  pool: number | null;
  playerName: string;
  teamName: string;
  score: any;
  position: string;
  isPublished: boolean | null;
}

const q = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;

const download = (fileName: string, headers: string[], rows: any[][]) => {
  // UTF-8 BOM so Excel shows Urdu names and emoji correctly.
  const csv = '\uFEFF' + [headers.map(q).join(','), ...rows.map((r) => r.map(q).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/** Collects every athlete category entry of an event (or of one category) with its saved result. */
export const collectResultRows = (
  registrations: any[],
  categories: any[],
  results: any[],
  event: any,
  onlyCategory?: any
): ExportRow[] => {
  const eventId = String(event?._id || event?.id || '');
  const cats = onlyCategory ? [onlyCategory] : categories.filter((c) => getEntityEventId(c) === eventId);
  const rows: ExportRow[] = [];
  cats.forEach((cat) => {
    buildDivisionSlotRows(registrations, categories, eventId, cat, ALL_ATHLETES).forEach((row) => {
      const result = findSlotResult(results, { eventId, ...row });
      rows.push({
        categoryName: row.categoryName,
        subCategory: row.subCategory,
        pool: result?.pool ?? row.pool,
        playerName: row.playerName,
        teamName: row.teamName,
        score: result?.score ?? '',
        position: result?.position || '',
        isPublished: result ? Boolean(result.isPublished) : null,
      });
    });
  });
  // Category -> division -> pool -> score (high to low)
  return rows.sort(
    (a, b) =>
      a.categoryName.localeCompare(b.categoryName) ||
      a.subCategory.localeCompare(b.subCategory) ||
      (a.pool || 999) - (b.pool || 999) ||
      (scoreNumber(b.score) ?? -1) - (scoreNumber(a.score) ?? -1)
  );
};

const statusOf = (r: ExportRow) => (r.isPublished === null ? 'Not scored' : r.isPublished ? 'Published' : 'Draft');

/** Category-wise or overall result sheet (one line per athlete category entry). */
export const exportResultsSheet = (event: any, rows: ExportRow[], scopeLabel: string) => {
  download(
    `${event?.title || 'Event'} - ${scopeLabel} Results.csv`,
    ['#', 'Category', 'Division / Sub-Category', 'Pool', 'Athlete', 'Team / Club', 'Score', 'Medal / Position', 'Status'],
    rows.map((r, i) => [
      i + 1,
      r.categoryName,
      r.subCategory,
      r.pool ? `Pool ${r.pool}` : '',
      r.playerName,
      r.teamName,
      formatScore(r.score),
      displayPosition(r.position),
      statusOf(r),
    ])
  );
};

/** Team-wise medal tally: how many Gold / Silver / Bronze / Participation each team won. */
export const exportTeamMedalTally = (event: any, rows: ExportRow[], publishedOnly: boolean) => {
  const teams = new Map<string, { team: string; entries: number; gold: number; silver: number; bronze1: number; bronze2: number; bronze: number; participation: number }>();
  rows.forEach((r) => {
    const key = r.teamName.trim().toLowerCase();
    if (!teams.has(key)) teams.set(key, { team: r.teamName, entries: 0, gold: 0, silver: 0, bronze1: 0, bronze2: 0, bronze: 0, participation: 0 });
    const t = teams.get(key)!;
    t.entries++;
    if (publishedOnly && !r.isPublished) return;
    const shown = displayPosition(r.position);
    const kind = medalKind(r.position);
    if (kind === 'gold') t.gold++;
    else if (kind === 'silver') t.silver++;
    else if (shown === '1st Bronze') t.bronze1++;
    else if (shown === '2nd Bronze') t.bronze2++;
    else if (kind === 'bronze') t.bronze++; // legacy single bronze
    else if (kind === 'participation') t.participation++;
  });

  const list = Array.from(teams.values()).sort(
    (a, b) =>
      b.gold - a.gold ||
      b.silver - a.silver ||
      b.bronze1 + b.bronze2 + b.bronze - (a.bronze1 + a.bronze2 + a.bronze) ||
      a.team.localeCompare(b.team)
  );
  const hasLegacyBronze = list.some((t) => t.bronze > 0);

  download(
    `${event?.title || 'Event'} - Team Medal Tally${publishedOnly ? ' (Published)' : ''}.csv`,
    [
      'Rank', 'Team / Club', 'Gold', 'Silver', '1st Bronze', '2nd Bronze',
      ...(hasLegacyBronze ? ['Bronze (old records)'] : []),
      'Total Medals', 'Participation', 'Category Entries',
    ],
    list.map((t, i) => {
      const bronzeTotal = t.bronze1 + t.bronze2 + t.bronze;
      return [
        i + 1, t.team, t.gold, t.silver, t.bronze1, t.bronze2,
        ...(hasLegacyBronze ? [t.bronze] : []),
        t.gold + t.silver + bronzeTotal, t.participation, t.entries,
      ];
    })
  );
};
