'use client';

import { useEffect, useRef, useState } from 'react';
import Pic from './Pic';
import { MEDALS } from '@/lib/site/content';

function Medal({ mark, title, name, image }: (typeof MEDALS)[number]) {
  const ref = useRef<HTMLButtonElement>(null);
  const [seen, setSeen] = useState(false);
  const [turned, setTurned] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setSeen(true);
        io.disconnect();
      },
      { threshold: 0.35 },
    );
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  return (
    <li>
      <button
        type="button"
        ref={ref}
        className={`md${mark === 'Silver' ? ' s' : ''}${seen ? ' go' : ''}${turned ? ' turn' : ''}`}
        aria-label={`${mark}, ${title}: turn the medal over`}
        aria-pressed={turned}
        onClick={() => setTurned((t) => !t)}
      >
        <i />
        <i />
        <span className="coin">
          <b>{mark}</b>
          <span>
            <Pic src={image ? `/assets/tk/f${image}.webp` : undefined} n={59} />
          </span>
        </span>
      </button>
      <h3>{title}</h3>
      <p>{name}</p>
    </li>
  );
}

export default function Medals() {
  return (
    <ul className="medals">
      {MEDALS.map((m) => (
        <Medal key={m.title + m.name} {...m} />
      ))}
    </ul>
  );
}
