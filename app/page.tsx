import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';
import Link from 'next/link';
import PublicFrame from '@/components/PublicFrame';
import { HomeEvent, HomeResults } from '@/components/site/HomeNews';
import HomeStage from '@/components/site/HomeStage';
import Moments from '@/components/site/Moments';
import Pic from '@/components/site/Pic';
import TeamCircle from '@/components/site/TeamCircle';

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: 'Team Kabirians Taekwondo | Pakistan Taekwondo Lovers' },
  description:
    'Official portal of Team Kabirians Taekwondo, associated with Pakistan Taekwondo Lovers. Explore upcoming martial arts championships, athlete profiles, and published tournament results in Pakistan.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Team Kabirians Taekwondo | Martial Arts & Events Portal',
    description:
      'Premier Taekwondo club in Kabirwala, Pakistan. Upcoming martial arts championships, registrations, and official competition results.',
    url: 'https://www.tkdloverspak.com',
    images: [OG_IMAGE],
    type: 'website',
  },
};

const PANELS = [
  { title: 'Discipline', text: 'Build focus through consistent practice.', n: 30, alt: 'Students in splits on the mat during a belt test' },
  { title: 'Respect', text: 'Treat teammates, coaches, and opponents with care.', n: 22, alt: 'Two athletes facing each other before a bout in New Jersey' },
  { title: 'Sportsmanship', text: 'Meet every challenge with effort and integrity.', n: 23, alt: 'Two teammates smiling with their medals' },
];

export default function HomePage() {
  return (
    <PublicFrame home>
      <HomeStage />
      <section className="band white">
        <div className="in">
          <HomeEvent />
        </div>
      </section>
      <div className="panels">
        {PANELS.map((p) => (
          <article key={p.title}>
            <Pic n={p.n} alt={p.alt} />
            <div>
              <h2>{p.title}</h2>
              <p>{p.text}</p>
            </div>
          </article>
        ))}
      </div>
      <section className="band blue">
        <div className="in">
          <div className="top">
            <h2>Moments on the mat</h2>
            <div className="row">
              <Link className="btn w" href="/portfolio">
                View portfolio
              </Link>
            </div>
          </div>
          <Moments />
        </div>
      </section>
      <section className="band white">
        <div className="in two">
          <div className="slab l">
            <Pic n={31} alt="An early Team Kabirians training session" style={{ aspectRatio: 1 }} />
          </div>
          <div className="t">
            <h2>Founded in Kabirwala in 1995</h2>
            <p className="lead">
              Started by Master Muhammad Asif Ali Nadir. Dedicated to Olympic martial arts discipline, youth development, and
              championship excellence under the national guidance of Pakistan Taekwondo Lovers.
            </p>
            <ul className="ticks">
              <li>Affiliated with Pakistan Taekwondo Lovers, the national martial arts network</li>
              <li>Kukkiwon syllabus, to the Olympic standard</li>
              <li>Recognized belt certifications</li>
            </ul>
            <div className="row">
              <Link className="btn b" href="/about">
                Our history and story
              </Link>
              <Link className="btn" href="/team">
                Meet the team
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="band dark bare">
        <div className="in top">
          <h2>Meet the team</h2>
          <Link className="btn b" href="/team">
            Full team
          </Link>
        </div>
        <TeamCircle />
      </section>
      <section className="band red">
        <div className="in">
          <HomeResults />
        </div>
      </section>
    </PublicFrame>
  );
}
