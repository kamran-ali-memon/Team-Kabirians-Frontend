'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, Award } from 'lucide-react';
import ResultBadge from '@/components/ResultBadge';
import { displayPosition, formatScore, medalKind, scoreNumber } from '@/lib/results';

export interface PoolResultEntry {
  key: string;
  playerName: string;
  teamName?: string;
  score?: any;
  position?: any;
  isPublished?: boolean;
}

export interface PoolResultCardData {
  eventTitle: string;
  eventDate?: string | Date | null;
  categoryName: string;
  subCategory: string;
  poolLabel: string; // e.g. "POOL 1" or "ALL ATHLETES"
  entries: PoolResultEntry[];
  defaultShowParticipation?: boolean;
}

const PRINT_ROOT_ID = 'pool-result-card-print-root';

const PODIUM_SLOTS = ['Gold', 'Silver', '1st Bronze', '2nd Bronze'] as const;
type PodiumSlot = (typeof PODIUM_SLOTS)[number];

const ROW_ACCENT: Record<PodiumSlot, string> = {
  Gold: 'bg-amber-50/80',
  Silver: 'bg-slate-50',
  '1st Bronze': 'bg-orange-50/60',
  '2nd Bronze': 'bg-orange-50/40',
};

const sortByScore = (list: PoolResultEntry[]) =>
  [...list].sort((a, b) => {
    const sa = scoreNumber(a.score);
    const sb = scoreNumber(b.score);
    if (sa === null && sb === null) return a.playerName.localeCompare(b.playerName);
    if (sa === null) return 1;
    if (sb === null) return -1;
    return sb - sa || a.playerName.localeCompare(b.playerName);
  });

/**
 * Branded, printable pool-wise result announcement card (same letterhead, stamp, signatures
 * and print isolation as ResultCard.tsx).
 */
export default function PoolResultCard({
  data,
  onClose,
}: {
  data: PoolResultCardData;
  onClose: () => void;
}) {
  const [showParticipation, setShowParticipation] = useState(
    Boolean(data.defaultShowParticipation)
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { podiumRows, participationRows, stats } = useMemo(() => {
    const buckets: Record<PodiumSlot, PoolResultEntry[]> = {
      Gold: [],
      Silver: [],
      '1st Bronze': [],
      '2nd Bronze': [],
    };
    const legacyBronze: PoolResultEntry[] = [];
    const participation: PoolResultEntry[] = [];

    for (const entry of data.entries) {
      const pos = displayPosition(entry.position);
      if (pos === 'Gold') buckets.Gold.push(entry);
      else if (pos === 'Silver') buckets.Silver.push(entry);
      else if (pos === '1st Bronze') buckets['1st Bronze'].push(entry);
      else if (pos === '2nd Bronze') buckets['2nd Bronze'].push(entry);
      else if (pos === 'Bronze') legacyBronze.push(entry);
      else if (medalKind(entry.position) === 'participation') participation.push(entry);
    }

    // Place legacy single "Bronze" entries cleanly into open 1st / 2nd Bronze slots.
    sortByScore(legacyBronze).forEach((entry) => {
      if (buckets['1st Bronze'].length === 0) buckets['1st Bronze'].push(entry);
      else buckets['2nd Bronze'].push(entry);
    });

    const rows: Array<{ slot: PodiumSlot; entry: PoolResultEntry | null }> = [];
    for (const slot of PODIUM_SLOTS) {
      const sorted = sortByScore(buckets[slot]);
      if (sorted.length === 0) {
        rows.push({ slot, entry: null });
      } else {
        sorted.forEach((entry) => rows.push({ slot, entry }));
      }
    }

    const total = data.entries.length;
    const medalCount = PODIUM_SLOTS.reduce((acc, s) => acc + buckets[s].length, 0);
    const publishedCount = data.entries.filter((e) => e.isPublished).length;
    const scoredOrAwarded = data.entries.filter(
      (e) => Boolean(displayPosition(e.position)) || formatScore(e.score) !== ''
    ).length;

    return {
      podiumRows: rows,
      participationRows: sortByScore(participation),
      stats: { total, medalCount, publishedCount, scoredOrAwarded },
    };
  }, [data.entries]);

  if (typeof document === 'undefined') return null;

  const eventDate = data.eventDate ? new Date(data.eventDate) : null;
  const hasUnpublished =
    stats.scoredOrAwarded > 0 && stats.publishedCount < stats.scoredOrAwarded;
  const refSlug = `${data.categoryName}-${data.subCategory}-${data.poolLabel}`
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);

  const handlePrint = () => {
    document.getElementById(PRINT_ROOT_ID)?.scrollTo(0, 0);
    setTimeout(() => window.print(), 100);
  };

  return createPortal(
    <div
      id={PRINT_ROOT_ID}
      className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/80 backdrop-blur-sm p-4 sm:p-6 flex justify-center items-start"
      onClick={onClose}
    >
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          html, body { background: white !important; height: auto !important; overflow: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body > *:not(#${PRINT_ROOT_ID}) { display: none !important; }
          #${PRINT_ROOT_ID} { position: static !important; display: block !important; padding: 0 !important; background: white !important; overflow: visible !important; backdrop-filter: none !important; }
          #official-pool-result-card { max-width: 100% !important; width: 100% !important; box-shadow: none !important; margin: 0 auto !important; break-inside: avoid !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div
        id="official-pool-result-card"
        className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl relative border-2 border-slate-900 text-slate-800 space-y-4 my-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP ACTION BAR (hidden in print) */}
        <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-slate-200 no-print">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-black uppercase text-slate-500 tracking-wider">
              Pool Result Card Preview
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer select-none hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={showParticipation}
                onChange={(e) => setShowParticipation(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 cursor-pointer accent-[#1E3A8A]"
              />
              <span>
                Include Participation ({participationRows.length})
              </span>
            </label>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-[#0A1128] hover:bg-slate-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close pool result card"
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* LETTERHEAD */}
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
          <img
            src="/assets/logo tlp.png"
            alt="Taekwondo Lovers Pakistan logo"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain"
          />
          <div className="text-center space-y-0.5 flex-1 px-2">
            <div className="inline-block px-3 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-[9px] font-black uppercase tracking-widest">
              Official Pool Result Announcement
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight uppercase">
              Taekwondo Lovers Pakistan
            </h1>
            <div className="text-[10px] font-black uppercase tracking-widest text-[#E63946]">
              powered by Team Kabirians
            </div>
          </div>
          <img
            src="/assets/team kabirians.png"
            alt="Team Kabirians logo"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain"
          />
        </div>

        {hasUnpublished && (
          <div className="text-center text-[10px] font-black uppercase tracking-widest text-amber-800 bg-amber-50 border border-amber-200 rounded-xl py-1.5">
            Provisional — contains unpublished draft results
          </div>
        )}

        {/* EVENT, DIVISION & POOL HEADER */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs flex-1">
            <div className="sm:col-span-2">
              <span className="text-[9px] font-bold uppercase text-slate-400 block tracking-wider">
                Tournament / Championship
              </span>
              <span className="font-black text-slate-950 text-base break-words">
                {data.eventTitle}
              </span>
            </div>
            <div>
              <span className="text-[9px] font-bold uppercase text-slate-400 block tracking-wider">
                Category
              </span>
              <span className="font-black text-slate-900 text-sm break-words">
                {data.categoryName || '—'}
              </span>
            </div>
            <div>
              <span className="text-[9px] font-bold uppercase text-slate-400 block tracking-wider">
                Sub-Category / Division
              </span>
              <span className="font-black text-[#1E3A8A] text-sm break-words capitalize">
                {data.subCategory || '—'}
              </span>
            </div>
          </div>
          <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
            <div className="px-4 py-2 rounded-2xl bg-[#0B132B] text-white text-center shadow-sm">
              <span className="text-[8px] font-bold uppercase tracking-widest text-slate-300 block">
                Official Pool
              </span>
              <span className="text-lg font-black tracking-wider uppercase leading-tight block">
                {data.poolLabel}
              </span>
            </div>
            <span className="text-[10px] font-bold text-slate-500">
              {eventDate && !Number.isNaN(eventDate.getTime())
                ? `Event Date: ${eventDate.toLocaleDateString('en-GB')}`
                : `Issued: ${new Date().toLocaleDateString('en-GB')}`}
            </span>
          </div>
        </div>

        {/* PODIUM WINNERS TABLE */}
        <div className="rounded-2xl border-2 border-slate-900 overflow-hidden">
          <div className="bg-[#0B132B] text-white px-4 py-2 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest">
              Medal Winners &amp; Podium Standings
            </span>
            <span className="text-[10px] font-bold text-slate-300">
              {stats.total} {stats.total === 1 ? 'Athlete' : 'Athletes'}
            </span>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                <th className="py-2.5 px-4 w-[140px]">Position</th>
                <th className="py-2.5 px-4">Athlete Name</th>
                <th className="py-2.5 px-4">Club / Team</th>
                <th className="py-2.5 px-4 text-right w-[90px]">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {podiumRows.map(({ slot, entry }, idx) => (
                <tr key={entry ? `${slot}-${entry.key}` : `${slot}-empty-${idx}`} className={ROW_ACCENT[slot]}>
                  <td className="py-3 px-4 align-middle whitespace-nowrap">
                    <ResultBadge position={slot} />
                  </td>
                  <td className="py-3 px-4 align-middle">
                    {entry ? (
                      <span className="font-black text-slate-950 text-sm">{entry.playerName}</span>
                    ) : (
                      <span className="text-slate-400 italic font-semibold">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 align-middle">
                    {entry ? (
                      <span className="font-bold text-slate-700">{entry.teamName || '—'}</span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 align-middle text-right font-mono font-black text-slate-900 text-sm">
                    {entry ? formatScore(entry.score) || '—' : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* OPTIONAL PARTICIPATION SECTION */}
        {showParticipation && (
          <div className="rounded-2xl border border-slate-300 overflow-hidden">
            <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#1E3A8A]">
                Participation Athletes
              </span>
              <span className="text-[10px] font-bold text-blue-700">
                {participationRows.length}{' '}
                {participationRows.length === 1 ? 'Athlete' : 'Athletes'}
              </span>
            </div>
            {participationRows.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 font-semibold italic">
                No athletes assigned to Participation in this pool yet.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                    <th className="py-2 px-4 w-[50px]">#</th>
                    <th className="py-2 px-4">Athlete Name</th>
                    <th className="py-2 px-4">Club / Team</th>
                    <th className="py-2 px-4 text-right w-[90px]">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participationRows.map((entry, idx) => (
                    <tr key={entry.key}>
                      <td className="py-2 px-4 font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-2 px-4 font-bold text-slate-900">{entry.playerName}</td>
                      <td className="py-2 px-4 font-semibold text-slate-600">
                        {entry.teamName || '—'}
                      </td>
                      <td className="py-2 px-4 text-right font-mono font-bold text-slate-800">
                        {formatScore(entry.score) || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* SUMMARY STRIP */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-600">
          <span>
            Entries: <strong className="text-slate-900">{stats.total}</strong> · Medals Awarded:{' '}
            <strong className="text-slate-900">{stats.medalCount}</strong> · Participation:{' '}
            <strong className="text-slate-900">{participationRows.length}</strong>
          </span>
          <span>Issued: {new Date().toLocaleDateString('en-GB')}</span>
        </div>

        {/* STAMP & SIGNATURES */}
        <div className="pt-3 border-t-2 border-slate-200 grid grid-cols-3 gap-4 items-end">
          <div className="flex flex-col items-center justify-center text-center">
            <img
              src="/assets/Stamp.png"
              alt="Official stamp"
              className="w-20 h-20 object-contain -rotate-6 opacity-95 pointer-events-none"
              style={{ mixBlendMode: 'multiply' }}
            />
            <span className="text-[8px] font-mono text-slate-400 uppercase tracking-widest mt-0.5">
              Official Seal
            </span>
          </div>
          <div className="space-y-1.5 text-center">
            <div className="h-12 flex items-end justify-center">
              <img
                src="/assets/asif nadir sign.png"
                alt="M. Asif Ali Nadir signature"
                className="h-12 max-w-full object-contain pointer-events-none"
                style={{ mixBlendMode: 'multiply' }}
              />
            </div>
            <div className="border-t border-dashed border-slate-400 pt-1">
              <div className="text-[11px] font-black text-slate-900 leading-tight">
                M. Asif Ali Nadir
              </div>
              <span className="text-[9px] text-slate-500 font-bold uppercase block">
                G. Secretary
              </span>
              <span className="text-[8px] text-slate-400 font-semibold block">
                Taekwondo Lovers Pakistan
              </span>
            </div>
          </div>
          <div className="space-y-1.5 text-center">
            <div className="h-12 flex items-end justify-center">
              <img
                src="/assets/Bilawal Sign.jpeg"
                alt="Bilawal Shahzad signature"
                className="h-12 max-w-full object-contain pointer-events-none"
                style={{ mixBlendMode: 'multiply' }}
              />
            </div>
            <div className="border-t border-dashed border-slate-400 pt-1">
              <div className="text-[11px] font-black text-slate-900 leading-tight">
                Bilawal Shahzad
              </div>
              <span className="text-[9px] text-slate-500 font-bold uppercase block">
                Head of Management Committee
              </span>
              <span className="text-[8px] text-slate-400 font-semibold block">
                Team Kabirians
              </span>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[8px] font-mono text-slate-400">
          <span>REF: #POOL-{refSlug || 'RESULT'}</span>
          <span>VALID ONLY WITH OFFICIAL STAMP &amp; SIGNATURES</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
