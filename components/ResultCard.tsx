'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import ResultBadge from '@/components/ResultBadge';
import { displayPosition, formatScore, poolNumber } from '@/lib/results';

export interface ResultCardData {
  resultId?: string;
  eventTitle: string;
  eventDate?: string | Date | null;
  athleteName: string;
  teamName?: string;
  categoryName?: string;
  subCategory?: string;
  pool?: any;
  score?: any;
  position?: any;
  isPublished?: boolean;
}

const PRINT_ROOT_ID = 'result-card-print-root';

/**
 * Branded, printable athlete result card (same letterhead, stamp and signatures as the
 * registration payment slip). "Print / Save as PDF" prints only the card.
 */
export default function ResultCard({ data, onClose }: { data: ResultCardData; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Only ever opened from a click, so the document exists; guard anyway for server rendering.
  if (typeof document === 'undefined') return null;

  const pool = poolNumber(data.pool);
  const scoreText = formatScore(data.score);
  const positionText = displayPosition(data.position);
  const eventDate = data.eventDate ? new Date(data.eventDate) : null;
  const ref = String(data.resultId || '').slice(-8).toUpperCase();

  const handlePrint = () => {
    document.getElementById(PRINT_ROOT_ID)?.scrollTo(0, 0);
    setTimeout(() => window.print(), 100);
  };

  const field = (label: string, value: React.ReactNode, wide = false) => (
    <div className={wide ? 'col-span-2' : ''}>
      <span className="text-[9px] font-bold uppercase text-slate-400 block tracking-wider">{label}</span>
      <span className="font-black text-slate-900 text-sm break-words">{value || '—'}</span>
    </div>
  );

  return createPortal(
    <div
      id={PRINT_ROOT_ID}
      className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/80 backdrop-blur-sm p-4 sm:p-6 flex justify-center items-start sm:items-center"
      onClick={onClose}
    >
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          html, body { background: white !important; height: auto !important; overflow: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body > *:not(#${PRINT_ROOT_ID}) { display: none !important; }
          #${PRINT_ROOT_ID} { position: static !important; display: block !important; padding: 0 !important; background: white !important; overflow: visible !important; backdrop-filter: none !important; }
          #official-result-card { max-width: 100% !important; width: 100% !important; box-shadow: none !important; margin: 0 auto !important; break-inside: avoid !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div
        id="official-result-card"
        className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl relative border-2 border-slate-900 text-slate-800 space-y-4 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center pb-2.5 border-b border-slate-200 no-print">
          <span className="text-xs font-black uppercase text-slate-400 tracking-wider">Athlete Result Card</span>
          <div className="flex items-center gap-2">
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
              aria-label="Close result card"
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* LETTERHEAD */}
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
          <img src="/assets/logo tlp.png" alt="Taekwondo Lovers Pakistan logo" className="w-16 h-16 sm:w-20 sm:h-20 object-contain" />
          <div className="text-center space-y-0.5 flex-1 px-2">
            <div className="inline-block px-3 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-[9px] font-black uppercase tracking-widest">
              Official Athlete Result Card
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight uppercase">Taekwondo Lovers Pakistan</h1>
            <div className="text-[10px] font-black uppercase tracking-widest text-[#E63946]">powered by Team Kabirians</div>
          </div>
          <img src="/assets/team kabirians.png" alt="Team Kabirians logo" className="w-16 h-16 sm:w-20 sm:h-20 object-contain" />
        </div>

        {!data.isPublished && (
          <div className="text-center text-[10px] font-black uppercase tracking-widest text-amber-800 bg-amber-50 border border-amber-200 rounded-xl py-1.5">
            Provisional — result not yet published
          </div>
        )}

        {/* EVENT */}
        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 grid grid-cols-2 gap-3 text-xs">
          {field('Tournament / Championship', data.eventTitle, true)}
          {field('Event Date', eventDate && !Number.isNaN(eventDate.getTime()) ? eventDate.toLocaleDateString('en-GB') : '—')}
          {field('Card Issued', new Date().toLocaleDateString('en-GB'))}
        </div>

        {/* ATHLETE */}
        <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl border border-slate-200 text-xs">
          {field('Athlete Name', <span className="text-base text-[#1E3A8A]">{data.athleteName}</span>, true)}
          {field('Club / Team', data.teamName)}
          {field('Category', data.categoryName)}
          {field('Division / Sub-Category', data.subCategory)}
          {field('Pool', pool ? `Pool ${pool}` : 'Not pooled')}
        </div>

        {/* RESULT */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border-2 border-slate-900 p-4 text-center">
            <span className="text-[9px] font-bold uppercase text-slate-400 block tracking-wider">Score</span>
            <span className="text-3xl font-black font-mono text-slate-950">{scoreText || '—'}</span>
          </div>
          <div className="rounded-2xl border-2 border-slate-900 p-4 text-center flex flex-col items-center justify-center gap-1.5">
            <span className="text-[9px] font-bold uppercase text-slate-400 block tracking-wider">Medal / Position</span>
            {positionText ? <ResultBadge position={data.position} className="scale-125" /> : <span className="text-sm font-black text-slate-400">Pending</span>}
          </div>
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
            <span className="text-[8px] font-mono text-slate-400 uppercase tracking-widest mt-0.5">Official Seal</span>
          </div>
          <div className="space-y-1.5 text-center">
            <div className="h-12 flex items-end justify-center">
              <img src="/assets/asif nadir sign.png" alt="M. Asif Ali Nadir signature" className="h-12 max-w-full object-contain pointer-events-none" style={{ mixBlendMode: 'multiply' }} />
            </div>
            <div className="border-t border-dashed border-slate-400 pt-1">
              <div className="text-[11px] font-black text-slate-900 leading-tight">M. Asif Ali Nadir</div>
              <span className="text-[9px] text-slate-500 font-bold uppercase block">G. Secretary</span>
              <span className="text-[8px] text-slate-400 font-semibold block">Taekwondo Lovers Pakistan</span>
            </div>
          </div>
          <div className="space-y-1.5 text-center">
            <div className="h-12 flex items-end justify-center">
              <img src="/assets/Bilawal Sign.jpeg" alt="Bilawal Shahzad signature" className="h-12 max-w-full object-contain pointer-events-none" style={{ mixBlendMode: 'multiply' }} />
            </div>
            <div className="border-t border-dashed border-slate-400 pt-1">
              <div className="text-[11px] font-black text-slate-900 leading-tight">Bilawal Shahzad</div>
              <span className="text-[9px] text-slate-500 font-bold uppercase block">Head of Management Committee</span>
              <span className="text-[8px] text-slate-400 font-semibold block">Team Kabirians</span>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[8px] font-mono text-slate-400">
          <span>RESULT REF: {ref ? `#RES-${ref}` : 'N/A'}</span>
          <span>VALID ONLY WITH OFFICIAL STAMP &amp; SIGNATURES</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
