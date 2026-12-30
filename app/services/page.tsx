import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';
import Link from 'next/link';
import PublicFrame from '@/components/PublicFrame';
import Head from '@/components/site/Head';
import Pic from '@/components/site/Pic';
import { SERVICES } from '@/lib/site/content';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Services & Training Programs',
  description:
    'Professional Taekwondo training programs, tournament management, national belt grading certification, and self-defense courses by Team Kabirians in Pakistan.',
  alternates: {
    canonical: '/services',
  },
  openGraph: {
    title: 'Services & Training Programs | Team Kabirians Taekwondo',
    description:
      'Explore elite martial arts coaching, competition management, belt tests, and certification services in Pakistan.',
    url: 'https://www.tkdloverspak.com/services',
    images: [OG_IMAGE],
    type: 'website',
  },
};

export default function ServicesPage() {
  return (
    <PublicFrame>
      <Head
        n={30}
        title="Our martial arts and event services"
        lead="Taekwondo training, tournament organization, certification, and athlete empowerment across Pakistan."
      />
      <div className="band white">
        <ul className="in svc">
          {SERVICES.map((s, i) => (
            <li className="two x" key={s.title}>
              <div className={i % 2 ? 'slab' : 'slab l'}>
                <Pic n={s.image} alt={s.alt} />
              </div>
              <div className="t">
                <h2>{s.title}</h2>
                <p>{s.text}</p>
                <ul className="ticks">
                  {s.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <section className="band red">
        <div className="in top" style={{ marginBottom: 0 }}>
          <div>
            <h2>Ready to start training with Team Kabirians?</h2>
            <p className="lead">
              Enroll in daily academy training or register your team for a tournament. Our coaches will help you start.
            </p>
          </div>
          <div className="row">
            <Link className="btn b" href="/contact">
              Contact academy
            </Link>
            <Link className="btn w" href="/events">
              View open tournaments
            </Link>
          </div>
        </div>
      </section>
    </PublicFrame>
  );
}
