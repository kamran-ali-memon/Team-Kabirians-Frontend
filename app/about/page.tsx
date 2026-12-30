import Link from 'next/link';
import PublicFrame from '@/components/PublicFrame';
import FounderFilm from '@/components/site/FounderFilm';
import Head from '@/components/site/Head';
import Pic from '@/components/site/Pic';
import { VALUES } from '@/lib/site/content';

export const revalidate = 60;

const MILESTONES = [
  ['1995', 'Team Kabirians was founded in Kabirwala by Master Muhammad Asif Ali Nadir.'],
  ['2022', 'Talent Hunt Inter-District Taekwondo Lovers Championship.'],
  ['2024', 'National Taekwondo Lovers Championship and the first Online International Championship.'],
  ['2025–2026', 'Unity Cup championships and the second and third Online International Championships.'],
];

export default function AboutPage() {
  return (
    <PublicFrame>
      <Head
        n={28}
        title="Champions on and off the mat"
        lead="Team Kabirians Taekwondo is a Kabirwala-based martial arts community founded by Master Muhammad Asif Ali Nadir. It focuses on Taekwondo, character-building, and creating opportunities for young athletes."
      >
        <Link className="btn" href="/team">
          Meet the team
        </Link>
      </Head>
      <section className="band white">
        <div className="in two">
          <div className="slab l">
            <Pic n={31} alt="An early Team Kabirians training session" style={{ aspectRatio: 1 }} />
          </div>
          <div className="t">
            <h2>A Taekwondo community from Kabirwala</h2>
            <p className="lead">
              A grassroots effort to make training and competition more accessible to local youth, including students from rural
              and under-served backgrounds.
            </p>
            <blockquote>
              “To promote Taekwondo in underdeveloped areas, discover hidden talent, and empower the youth of Kabirwala with
              strength, discipline, and vision.”
            </blockquote>
            <cite>Our mission</cite>
          </div>
        </div>
      </section>
      <FounderFilm />
      <section className="band white">
        <div className="in">
          <div className="top">
            <h2>Values on and off the mat</h2>
          </div>
          <div className="vals">
            {VALUES.map(([title, text]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="band dark">
        <div className="in">
          <div className="top">
            <div>
              <h2>Growing through every competition</h2>
              <p className="lead">From local talent development to international online events.</p>
            </div>
          </div>
          <ol className="years">
            {MILESTONES.map(([year, text]) => (
              <li key={year}>
                <b>{year}</b>
                {text}
              </li>
            ))}
          </ol>
          <div className="row" style={{ marginTop: 44 }}>
            <Link className="btn" href="/portfolio">
              View portfolio
            </Link>
          </div>
        </div>
      </section>
    </PublicFrame>
  );
}
