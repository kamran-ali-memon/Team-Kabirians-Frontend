import Link from 'next/link';
import Image from 'next/image';
import { Calendar, Award, ArrowLeft } from 'lucide-react';

type AuthShellProps = {
  eyebrow: string;
  headline: React.ReactNode;
  tagline: string;
  children: React.ReactNode;
};

/** Shared two-column layout for login / register / password reset pages. */
export default function AuthShell({ eyebrow, headline, tagline, children }: AuthShellProps) {
  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row antialiased bg-white">
      <div className="w-full md:w-1/2 bg-gradient-to-br from-[#060D1E] via-[#0B1536] to-[#0A1026] text-white px-6 py-8 sm:p-14 lg:p-20 flex flex-col justify-between relative overflow-hidden">
        <div aria-hidden="true" className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div aria-hidden="true" className="absolute -bottom-24 -right-24 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center rounded-2xl bg-white px-3.5 py-2.5 shadow-md" aria-label="Team Kabirians Taekwondo, back to home">
            <Image src="/assets/team-kabirians-logo.png" alt="" width={200} height={46} className="h-9 w-auto object-contain" priority />
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white">
            <ArrowLeft aria-hidden="true" className="w-4 h-4" /> Back to website
          </Link>
        </div>

        <div className="my-10 md:my-auto max-w-lg space-y-4 relative z-10">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-red-300">{eyebrow}</p>
          <p className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">{headline}</p>
          <p className="text-slate-200 text-sm sm:text-base leading-relaxed pt-1">{tagline}</p>
        </div>

        <nav aria-label="Public pages" className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-200 pt-6 border-t border-slate-800/80 relative z-10">
          <Link href="/events" className="inline-flex min-h-11 items-center gap-2 hover:text-white transition">
            <Calendar aria-hidden="true" className="w-4 h-4 text-red-400" /> Events
          </Link>
          <Link href="/results" className="inline-flex min-h-11 items-center gap-2 hover:text-white transition">
            <Award aria-hidden="true" className="w-4 h-4 text-emerald-400" /> Results
          </Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-white transition">Privacy</Link>
        </nav>
      </div>

      <main className="w-full md:w-1/2 flex items-center justify-center px-4 py-8 sm:p-14 lg:p-20 bg-slate-50">
        <div className="w-full max-w-md space-y-6 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-xs">{children}</div>
      </main>
    </div>
  );
}

/** Accessible error / success banner, announced by screen readers. */
export function FormAlert({ type, message, id }: { type: 'error' | 'success'; message: string; id?: string }) {
  if (!message) return null;
  const styles = type === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800';
  return (
    <div id={id} role={type === 'error' ? 'alert' : 'status'} className={`p-3.5 border text-sm font-semibold rounded-2xl ${styles}`}>
      {message}
    </div>
  );
}

export const inputClass =
  'w-full min-h-12 px-4 text-sm bg-slate-50 border border-slate-300 rounded-xl outline-none focus:bg-white focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/30 transition placeholder:text-slate-500';
export const labelClass = 'block text-sm font-bold text-slate-800';
export const primaryButtonClass =
  'w-full min-h-12 bg-[#C81E2C] hover:bg-red-800 active:bg-red-900 text-white font-bold rounded-xl text-sm transition shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2';
