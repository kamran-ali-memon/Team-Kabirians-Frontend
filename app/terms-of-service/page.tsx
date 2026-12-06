import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Download } from 'lucide-react';
import PublicFrame from '@/components/PublicFrame';
import { OG_IMAGE } from '@/lib/siteConfig';
import {
  TERMS_INTRO,
  TERMS_LAST_UPDATED,
  TERMS_PDF_PATH,
  TERMS_SECTIONS,
  type TermsBlock,
} from '@/lib/legal/termsOfService';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Terms of Service for the TKD Lovers website, Team Head portal, tournament registration, payments and online video submission, including YouTube API Services.',
  alternates: { canonical: '/terms-of-service' },
  openGraph: {
    title: 'Terms of Service | Team Kabirians Taekwondo',
    url: 'https://www.tkdloverspak.com/terms-of-service',
    images: [OG_IMAGE],
    type: 'website',
  },
};

const linkClass = 'font-semibold text-[#1E3A8A] underline underline-offset-2 break-words';

/** Renders **bold** and [text](href) markup from the terms content module. */
function renderInline(text: string, keyPrefix = ''): ReactNode[] {
  const parts = text.split(/(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return parts.map((part, i) => {
    const key = `${keyPrefix}${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key} className="font-semibold text-slate-900">{renderInline(part.slice(2, -2), `${key}-`)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (href.startsWith('/')) {
        return <Link key={key} href={href} className={linkClass}>{label}</Link>;
      }
      return (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer" className={`${linkClass} tos-external`}>
          {label}
        </a>
      );
    }
    return part;
  });
}

function Block({ block }: { block: TermsBlock }) {
  if (typeof block === 'string') return <p>{renderInline(block)}</p>;
  if ('subheading' in block) {
    return <h3 className="pt-2 text-base font-extrabold text-slate-900">{block.subheading}</h3>;
  }
  return (
    <ul>
      {block.list.map((item, i) => (
        <li key={i}>{renderInline(item)}</li>
      ))}
    </ul>
  );
}

export default function TermsOfServicePage() {
  return (
    <PublicFrame>
      <div className="tos-doc">
        {/* Screen hero — same treatment as the other legal pages */}
        <section className="tos-screen-only bg-[#111214] text-white">
          <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-red-200">Team Kabirians Taekwondo</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Terms of Service</h1>
            <p className="mt-3 text-sm text-white/75">Last updated: {TERMS_LAST_UPDATED}</p>
            <a
              href={TERMS_PDF_PATH}
              download
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#C81E2C] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF
            </a>
          </div>
        </section>

        {/* Print / PDF letterhead */}
        <header className="tos-print-only">
          <div className="tos-letterhead">
            <Image src="/assets/team-kabirians-logo.png" alt="Team Kabirians Taekwondo" width={220} height={50} loading="eager" className="h-12 w-auto" />
            <Image src="/assets/logo-tlp-cropped.png" alt="Pakistan Taekwondo Lovers" width={56} height={56} loading="eager" className="h-12 w-auto" />
          </div>
          <p className="tos-print-eyebrow">Team Kabirians Taekwondo · in association with Pakistan Taekwondo Lovers</p>
          <h1 className="tos-print-title">Terms of Service</h1>
          <p className="tos-print-meta">Last updated: {TERMS_LAST_UPDATED} · https://www.tkdloverspak.com/terms-of-service</p>
        </header>

        <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8 text-[15px] leading-7 text-slate-700">
          <p className="text-base text-slate-800">{TERMS_INTRO}</p>

          <nav aria-labelledby="tos-contents" className="tos-contents mt-8 rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
            <h2 id="tos-contents" className="text-xs font-bold uppercase tracking-[.15em] text-black/65">Contents</h2>
            <ol className="mt-3 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
              {TERMS_SECTIONS.map((s, i) => (
                <li key={s.id} className="flex gap-2">
                  <span className="w-6 shrink-0 text-right font-semibold text-slate-500">{i + 1}.</span>
                  <a href={`#${s.id}`} className="text-[#1E3A8A] hover:underline underline-offset-2">{s.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          {TERMS_SECTIONS.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="tos-section mt-9 scroll-mt-24">
              <h2 id={`${s.id}-h`} className="text-xl font-black text-slate-900">
                {i + 1}. {s.title}
              </h2>
              <div className="mt-3 space-y-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1.5">
                {s.blocks.map((b, j) => (
                  <Block key={j} block={b} />
                ))}
              </div>
            </section>
          ))}

          <p className="tos-closing mt-12 border-t border-black/10 pt-6 text-sm text-slate-500">
            © Team Kabirians Taekwondo, in association with Pakistan Taekwondo Lovers. These Terms are also available as a{' '}
            <a href={TERMS_PDF_PATH} download className={linkClass}>PDF</a> and should be read together with our{' '}
            <Link href="/privacy" className={linkClass}>Privacy Policy</Link>.
          </p>
        </article>
      </div>
    </PublicFrame>
  );
}
