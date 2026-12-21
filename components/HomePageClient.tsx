'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, CalendarDays, Medal, Shield, Heart, Target } from 'lucide-react';
import PublicFrame from '@/components/PublicFrame';
import publicApi from '@/lib/publicApi';
import { displayPosition } from '@/lib/results';

type EventItem = { _id?: string; title: string; description?: string; eventDate?: string; status?: string; coverImageUrl?: string };
type ResultItem = { _id?: string; playerName?: string; position?: string; score?: string | number | null; categoryName?: string; teamName?: string; eventId?: { title?: string; eventDate?: string } };

export default function HomePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const [eventResponse, resultResponse] = await Promise.all([publicApi.get('/events/public'), publicApi.get('/public/results')]);
      setEvents(eventResponse.data?.data || []);
      setResults(resultResponse.data?.data || []);
      setCurrentTime(Date.now());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 60_000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [load]);

  const now = currentTime;
  const eventPreview = [...events].sort((a, b) => {
    if (a.status === 'live' && b.status !== 'live') return -1;
    if (b.status === 'live' && a.status !== 'live') return 1;
    const aDate = new Date(a.eventDate || 0).getTime();
    const bDate = new Date(b.eventDate || 0).getTime();
    const aPast = a.status === 'ended' || aDate < now;
    const bPast = b.status === 'ended' || bDate < now;
    if (aPast !== bPast) return aPast ? 1 : -1;
    return aPast ? bDate - aDate : aDate - bDate;
  }).slice(0, 3);
  const resultPreview = results.slice(0, 3);

  return (
    <PublicFrame>
      <section className="relative isolate min-h-[610px] overflow-hidden bg-[#101113] text-white sm:min-h-[680px]">
        <Image src="/assets/New Jersey Taekwondo Cup 2025/WhatsApp Image 2026-10-25 at 2.22.50 PM.jpeg" alt="Taekwondo athletes competing at the New Jersey Taekwondo Cup" fill priority sizes="100vw" className="-z-20 object-cover object-[center_20%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/55 to-black/25" />
        <div className="mx-auto flex min-h-[610px] max-w-7xl items-center px-5 py-20 sm:min-h-[680px] sm:px-8">
          <div className="max-w-3xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[11px] font-bold uppercase tracking-[.2em] text-white/85">Proudly associated with Pakistan Taekwondo Lovers</p>
            <h1 className="text-5xl font-black uppercase leading-[.98] tracking-tight sm:text-7xl lg:text-8xl">Team{' '}<br /><span className="text-[#e52b35]">Kabirians</span>{' '}<br />Taekwondo</h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/75 sm:text-lg">A home for Taekwondo practice, team spirit, and competition. Explore the archive, meet the people featured in it, and follow public events and results.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/about" className="inline-flex items-center gap-2 rounded-full bg-[#C81E2C] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-red-700">Discover the team <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/events" className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">Public events</Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-3.5 rounded-2xl border border-white/25 bg-white/10 p-2.5 sm:p-3 backdrop-blur-md shadow-lg">
                <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-md shrink-0">
                  <Image src="/assets/team kabirians.png" alt="Team Kabirians logo" width={80} height={80} className="w-full h-full object-contain p-0.5" />
                </div>
                <div className="pr-2">
                  <p className="text-xs font-black uppercase tracking-wider text-red-400 leading-none">Club</p>
                  <p className="text-sm font-black text-white mt-1 leading-tight">Team Kabirians</p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 rounded-2xl border border-white/25 bg-white/10 p-2.5 sm:p-3 backdrop-blur-md shadow-lg">
                <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-md shrink-0">
                  <Image src="/assets/logo tlp.png" alt="Pakistan Taekwondo Lovers logo" width={80} height={80} className="w-full h-full object-contain p-0.5" />
                </div>
                <div className="pr-2">
                  <p className="text-xs font-black uppercase tracking-wider text-red-400 leading-none">Affiliation</p>
                  <p className="text-sm font-black text-white mt-1 leading-tight">Taekwondo Lovers</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-5 py-16 sm:px-8 md:grid-cols-3 lg:py-20">
        {[
          { icon: Shield, title: 'Discipline', text: 'Build focus through consistent practice.' },
          { icon: Heart, title: 'Respect', text: 'Treat teammates, coaches, and opponents with care.' },
          { icon: Target, title: 'Sportsmanship', text: 'Meet every challenge with effort and integrity.' },
        ].map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-black/10 bg-white p-7"><Icon className="h-6 w-6 text-[#d51e2b]" /><h2 className="mt-5 text-xl font-extrabold">{title}</h2><p className="mt-2 text-sm leading-6 text-black/60">{text}</p></article>)}
      </section>

      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#d51e2b]">From the archive</p><h2 className="mt-2 text-3xl font-black sm:text-4xl">Moments on the mat</h2></div><Link href="/portfolio" className="inline-flex items-center gap-2 text-sm font-bold hover:text-[#d51e2b]">View portfolio <ArrowRight className="h-4 w-4" /></Link></div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Online International Championship', '/assets/3rd Online International Taekwondo Lovers Championship Medal ceremony/WhatsApp Image 2026-10-25 at 2.19.06 PM.jpeg'],
              ['Unity Cup Taekwondo Lovers 2026', '/assets/Unity Cup Taekwondo Lovers 2026/a.jpeg'],
              ['8th Heroes Cup Thailand', '/assets/8th Heroes Cup Thailand/a.jpeg'],
            ].map(([title, src]) => <Link href="/portfolio" key={title} className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-200"><Image src={src} alt={title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" /><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-16 text-sm font-bold text-white">{title}</span></Link>)}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-20">
        <div><div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#d51e2b]">What’s next</p><h2 className="mt-2 text-3xl font-black">Events</h2></div><Link href="/events" className="text-sm font-bold">All events →</Link></div>
          {loading ? <div role="status" className="mt-5 h-56 animate-pulse rounded-2xl border border-black/10 bg-white"><span className="sr-only">Loading events…</span></div> : failed ? <p className="mt-6 rounded-xl bg-white p-5 text-sm text-black/60">Events are temporarily unavailable. Please try again shortly.</p> : eventPreview.length ? <ul className="mt-5 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white px-5">{eventPreview.map((item, i) => <li key={item._id || `${item.title}-${i}`} className="flex gap-4 py-4"><CalendarDays className="mt-1 h-5 w-5 shrink-0 text-[#d51e2b]" /><div><h3 className="font-bold">{item.title}</h3><p className="mt-1 text-xs text-black/65">{item.eventDate ? new Date(item.eventDate).toLocaleDateString() : 'Date to be announced'} · {item.status || 'Event'}</p></div></li>)}</ul> : <p className="mt-6 rounded-xl bg-white p-5 text-sm text-black/60">No public events are listed yet.</p>}
        </div>
        <div><div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#d51e2b]">Published standings</p><h2 className="mt-2 text-3xl font-black">Latest results</h2></div><Link href="/results" className="text-sm font-bold">All results →</Link></div>
          {loading ? <div role="status" className="mt-5 h-56 animate-pulse rounded-2xl border border-black/10 bg-white"><span className="sr-only">Loading results…</span></div> : failed ? <p className="mt-6 rounded-xl bg-white p-5 text-sm text-black/60">Results are temporarily unavailable. Please try again shortly.</p> : resultPreview.length ? <ul className="mt-5 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white px-5">{resultPreview.map((item, i) => <li key={item._id || `${item.playerName}-${i}`} className="flex gap-4 py-4"><Medal className="mt-1 h-5 w-5 shrink-0 text-[#d51e2b]" /><div><h3 className="font-bold">{item.playerName || 'Published result'}</h3><p className="mt-1 text-xs text-black/65">{[displayPosition(item.position), item.categoryName, item.eventId?.title].filter(Boolean).join(' · ')}</p></div></li>)}</ul> : <p className="mt-6 rounded-xl bg-white p-5 text-sm text-black/60">No published results are available yet.</p>}
        </div>
      </section>

      {/* Official Academy & Identity Section at the bottom of the home page */}
      <section className="border-t border-black/10 bg-white py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-black/10 bg-gradient-to-br from-neutral-50 via-white to-red-50/40 p-8 sm:p-12 lg:p-14 shadow-xs">
            <div className="pointer-events-none absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-red-500/5 blur-3xl" />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-10">
              <div className="space-y-5 max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#d51e2b]">
                  Official Academy Identity
                </span>
                <div className="pt-1">
                  <Image
                    src="/assets/team-kabirians-logo.png"
                    alt="Team Kabirians Taekwondo"
                    width={380}
                    height={88}
                    className="h-14 sm:h-20 w-auto object-contain"
                  />
                </div>
                <p className="text-sm sm:text-base leading-7 text-slate-600 font-medium">
                  Founded in Kabirwala in 1995 by Master Muhammad Asif Ali Nadir. Dedicated to Olympic martial arts discipline, youth development, and championship excellence under the national guidance of Pakistan Taekwondo Lovers.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-2 rounded-full bg-[#C81E2C] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-red-700 shadow-sm"
                  >
                    Our History & Story <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/team"
                    className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 transition hover:border-black/40"
                  >
                    Meet the Team
                  </Link>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-4 shrink-0">
                <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <div className="h-16 w-16 rounded-xl bg-slate-50 p-1 flex items-center justify-center shrink-0 border border-slate-100">
                    <Image
                      src="/assets/logo tlp.png"
                      alt="Pakistan Taekwondo Lovers logo"
                      width={64}
                      height={64}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider text-[#d51e2b]">Affiliated Body</p>
                    <p className="text-base font-black text-slate-900 leading-tight">Pakistan Taekwondo Lovers</p>
                    <p className="text-xs text-slate-500 mt-0.5">National Martial Arts Network</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <div className="h-16 w-16 rounded-xl bg-red-50/50 p-2 flex items-center justify-center shrink-0 border border-red-100/50">
                    <Shield className="h-8 w-8 text-[#d51e2b]" />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider text-[#d51e2b]">Olympic Standard</p>
                    <p className="text-base font-black text-slate-900 leading-tight">Kukkiwon Syllabus</p>
                    <p className="text-xs text-slate-500 mt-0.5">Recognized Belt Certifications</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicFrame>
  );
}
