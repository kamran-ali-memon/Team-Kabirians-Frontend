import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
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

export const revalidate = 60;

/** Renders **bold** and [text](href) markup from the terms content module. */
function renderInline(text: string, keyPrefix = ''): ReactNode[] {
  const parts = text.split(/(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return parts.map((part, i) => {
    const key = `${keyPrefix}${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{renderInline(part.slice(2, -2), `${key}-`)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (href.startsWith('/')) {
        return <Link key={key} href={href}>{label}</Link>;
      }
      return (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="tos-external">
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
    return <h3>{block.subheading}</h3>;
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
        <div className="band blue tos-screen-only">
          <div className="in">
            <h1>Terms of Service</h1>
            <p className="lead" style={{ margin: '18px 0 26px' }}>
              Last updated: {TERMS_LAST_UPDATED}
            </p>
            <a className="btn w" href={TERMS_PDF_PATH} download>
              Download PDF
            </a>
          </div>
        </div>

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

        <div className="band white">
          <div className="in">
            <article className="legal">
              <p className="lead">{TERMS_INTRO}</p>
              <nav aria-labelledby="tos-contents" className="toc tos-contents">
                <h2 id="tos-contents">Contents</h2>
                <ol>
                  {TERMS_SECTIONS.map((s, i) => (
                    <li key={s.id}>
                      {i + 1}. <a href={`#${s.id}`}>{s.title}</a>
                    </li>
                  ))}
                </ol>
              </nav>
              {TERMS_SECTIONS.map((s, i) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="tos-section">
                  <h2 id={`${s.id}-h`}>
                    {i + 1}. {s.title}
                  </h2>
                  {s.blocks.map((b, j) => (
                    <Block key={j} block={b} />
                  ))}
                </section>
              ))}
              <p className="tos-closing" style={{ marginTop: 44, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
                © Team Kabirians Taekwondo, in association with Pakistan Taekwondo Lovers. These Terms are also available as a{' '}
                <a href={TERMS_PDF_PATH} download>
                  PDF
                </a>{' '}
                and should be read together with our <Link href="/privacy">Privacy Policy</Link>.
              </p>
            </article>
          </div>
        </div>
      </div>
    </PublicFrame>
  );
}
