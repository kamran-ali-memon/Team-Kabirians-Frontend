'use client';

import { useEffect, useRef } from 'react';
import { preload } from 'react-dom';
import Link from 'next/link';
import { withStage } from '@/lib/site/crew';

const CAST = [
  [39, 'Muhammad ', 'Atik Ali', 'Player and coach'],
  [37, 'Muhammad ', 'Akif Ali', 'Head coach'],
  [42, '', 'Wasif Ali', 'Coach'],
  [35, '', 'Bilawal Shehzad', 'Poomsae coach'],
  [38, 'Muhammad ', 'Asif Ali Nadir', 'Founder and master'],
] as const;

// fetched together with the page, not after its scripts have run
if (typeof window !== 'undefined') void import('@/lib/site/stage').catch(() => {});

/** Opening of the home page: four coaches line up under stadium lights and step aside for the founder. */
export default function HomeStage() {
  for (const [i] of CAST)
    for (const kind of ['p', 's']) preload(`/assets/tk/${kind}${i}.webp`, { as: 'fetch', crossOrigin: 'anonymous' });
  const stage = useRef<HTMLDivElement>(null);
  const arena = useRef<HTMLDivElement>(null);

  useEffect(() => withStage((s) => s.hero(stage.current!, arena.current!)), []);

  // the 3D scene switches the classes "pre" and "two-on" itself, so className never changes here
  return (
    <div className="stage run pre" ref={stage}>
      <div className="hero">
        <div
          id="arena"
          ref={arena}
          role="img"
          aria-label="Coaches Atik Ali, Akif Ali, Wasif Ali and Bilawal Shehzad under stadium lights, with founder Master Muhammad Asif Ali Nadir in front"
        />
        <div className="tags" aria-hidden="true">
          {CAST.map(([i, first, name, role]) => (
            <p className="tag" data-i={i} key={i}>
              {first && <span>{first}</span>}
              {name}
              <small>{role}</small>
            </p>
          ))}
        </div>
        <div className="copy">
          <h1>Team Kabirians</h1>
          <p className="lead">
            A home for Taekwondo practice, team spirit, and competition. Proudly associated with Pakistan Taekwondo
            Lovers.
          </p>
          <div className="row">
            <Link className="btn" href="/team">
              Discover the team
            </Link>
            <Link className="btn w" href="/events">
              Public events
            </Link>
          </div>
        </div>
        <div className="copy2">
          <h2>Built by Master Asif since 1995</h2>
          <p className="lead">“I aim to create champions of life, not just the mat.”</p>
          <p>Muhammad Asif Ali Nadir, 5th Dan. Founder, Kabirwala.</p>
        </div>
      </div>
    </div>
  );
}
