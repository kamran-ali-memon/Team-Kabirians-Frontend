import { SearchX } from 'lucide-react';

/** Shown in place of a list when the search box has text and nothing on this screen matches it. */
export default function SearchEmpty({
  query,
  onClear,
  onWiden,
  widenLabel = 'Look in all tournaments',
}: {
  query: string;
  onClear: () => void;
  /** Leaves the open folder so the search covers everything on the tab. */
  onWiden?: () => void;
  widenLabel?: string;
}) {
  return (
    <div role="status" className="rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-2xs">
      <SearchX className="mx-auto h-8 w-8 text-slate-300" />
      <p className="mt-3 break-words text-sm font-black text-slate-900">No matches found for &lsquo;{query}&rsquo;</p>
      <p className="mt-1 text-xs text-slate-500">Check the spelling, or try part of a team, athlete, category, phone or CNIC.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {onWiden && (
          <button
            type="button"
            onClick={onWiden}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#1E3A8A] transition hover:bg-slate-50"
          >
            {widenLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onClear}
          className="cursor-pointer rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-900"
        >
          Clear search
        </button>
      </div>
    </div>
  );
}
