'use client';

import { useState } from 'react';
import { Layers, Printer, Shuffle, Trophy, XCircle } from 'lucide-react';
import { POOL_COUNT_OPTIONS } from '@/lib/results';
import type { PoolFilter } from '../_utils/resultRows';

/**
 * Pool bar for one division: choose a pool count and auto-split, clear pools, filter by pool,
 * award medals inside the selected pool by score, and open the pool's official result card.
 */
export default function PoolControls({
  rows,
  poolFilter,
  setPoolFilter,
  onAutoSplit,
  onClearPools,
  onRankPool,
  onGeneratePoolCard,
  busy = false,
  disabledReason,
}: {
  rows: Array<{ pool: number | null }>;
  poolFilter: PoolFilter;
  setPoolFilter: (filter: PoolFilter) => void;
  onAutoSplit: (poolCount: number) => void;
  onClearPools: () => void;
  onRankPool?: () => void;
  onGeneratePoolCard?: (pool: PoolFilter) => void;
  busy?: boolean;
  disabledReason?: string;
}) {
  const [poolCount, setPoolCount] = useState<number>(() => {
    const suggested = Math.ceil(rows.length / 10);
    return Math.min(10, Math.max(2, suggested));
  });

  const maxPool = rows.reduce((max, r) => Math.max(max, r.pool || 0), 0);
  const unassigned = rows.filter((r) => !r.pool).length;
  const poolNumbers = Array.from({ length: maxPool }, (_, i) => i + 1);
  const countFor = (p: number) => rows.filter((r) => r.pool === p).length;

  const tab = (key: PoolFilter, label: string, count: number) => {
    const active = poolFilter === key;
    return (
      <button
        key={String(key)}
        type="button"
        onClick={() => setPoolFilter(key)}
        className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition cursor-pointer ${
          active ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]' : 'bg-white text-slate-600 border-slate-200 hover:border-[#1E3A8A]'
        }`}
      >
        {label} <span className={active ? 'text-blue-200' : 'text-slate-400'}>({count})</span>
      </button>
    );
  };

  const canRank = Boolean(onRankPool) && (typeof poolFilter === 'number' || (maxPool === 0 && poolFilter === 'all'));

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">Pools</span>
            <span className="text-xs font-bold text-slate-700">
              {maxPool > 0 ? `${maxPool} pools · ${unassigned} unassigned` : `No pools yet · ${rows.length} athletes`}
            </span>
          </div>
        </div>

        {disabledReason ? (
          <p className="text-[11px] font-semibold text-slate-500">{disabledReason}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
              <span>Pools:</span>
              <select
                value={poolCount}
                onChange={(e) => setPoolCount(Number(e.target.value))}
                className="px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white font-black text-slate-800 outline-none"
              >
                {POOL_COUNT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={busy || rows.length === 0}
              onClick={() => onAutoSplit(poolCount)}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{maxPool > 0 ? 'Re-split Pools' : 'Create / Auto-Split Pools'}</span>
            </button>
            {maxPool > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={onClearPools}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Clear Pools</span>
              </button>
            )}
            {canRank && (
              <button
                type="button"
                disabled={busy}
                onClick={onRankPool}
                title="Gold, Silver, 1st Bronze and 2nd Bronze go to the top four scores; everyone else with a score gets Participation."
                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{typeof poolFilter === 'number' ? `Award Medals in Pool ${poolFilter}` : 'Award Medals by Score'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-1.5">
          {tab('all', 'All', rows.length)}
          {poolNumbers.map((p) => tab(p, `Pool ${p}`, countFor(p)))}
          {maxPool > 0 && tab('unassigned', 'Unassigned', unassigned)}
        </div>

        {onGeneratePoolCard && rows.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {typeof poolFilter === 'number' ? (
              <button
                type="button"
                onClick={() => onGeneratePoolCard(poolFilter)}
                className="px-3.5 py-1.5 bg-[#0B132B] hover:bg-slate-800 text-white rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Generate Pool {poolFilter} Result Card</span>
              </button>
            ) : maxPool === 0 ? (
              <button
                type="button"
                onClick={() => onGeneratePoolCard('all')}
                className="px-3.5 py-1.5 bg-[#0B132B] hover:bg-slate-800 text-white rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Generate Pool Result Card</span>
              </button>
            ) : (
              <div className="inline-flex flex-wrap items-center gap-1.5">
                {poolNumbers.map((p) => (
                  <button
                    key={`card-${p}`}
                    type="button"
                    onClick={() => onGeneratePoolCard(p)}
                    className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                  >
                    <Printer className="w-3 h-3" />
                    <span>Pool {p} Card</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
