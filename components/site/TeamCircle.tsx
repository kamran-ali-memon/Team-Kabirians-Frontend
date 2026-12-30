'use client';

import { useEffect, useRef, useState } from 'react';
import { TEAM, type Group } from '@/lib/site/content';
import { isCalm, loadStage, withStage } from '@/lib/site/crew';
import type { Stage, TeamState } from '@/lib/site/stage';

const FILTERS = ['All', 'Leadership', 'Coaches', 'Trainers & Staff'] as const;
type Filter = 'All' | Group;

const crewOf = (filter: Filter) => TEAM.filter((p) => filter === 'All' || p.group === filter);

/** The team stands in a circle; whoever is picked turns into the light. The words are here, the figures in stage.js. */
export default function TeamCircle({ filters }: { filters?: boolean }) {
  const [filter, setFilter] = useState<Filter>('All');
  const [shown, setShown] = useState({ name: TEAM[0].name, turn: false, said: '' });
  const [flat, setFlat] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const circle = useRef<HTMLDivElement>(null);
  const engine = useRef<{ filter(f: Filter): void; choose(n: number): void } | null>(null);

  useEffect(() => {
    const ros = root.current!;
    const calm = isCalm();
    let crew = TEAM;
    let stage: Stage | null = null;
    let idle = 0;
    let inView = false;
    let touch = false;
    let pull: number | null = null;

    const go = (n: number, spoken: boolean) => {
      const turn = state.at !== n;
      state.at = (n + crew.length) % crew.length;
      const p = crew[state.at];
      setShown({ name: p.name, turn: turn && !calm, said: spoken ? `${p.name}, ${p.role}` : '' });
      stage?.redraw();
    };
    // after a visitor picks someone it leaves time to read
    const choose = (n: number) => {
      idle = -3000;
      go(n, true);
    };
    const state: TeamState = { ids: crew.map((p) => p.image), at: 0, pick: choose };
    engine.current = {
      choose: (d) => choose(state.at + d),
      filter(f) {
        crew = crewOf(f);
        state.ids = crew.map((p) => p.image);
        state.at = 0;
        idle = -3000;
        go(0, false);
      },
    };

    const off = withStage((s) => {
      stage = s;
      return s.team(circle.current!, state);
    });
    void loadStage().then((s) => setFlat(!s));

    const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting), { threshold: 0.3 });
    io.observe(ros);
    // moves on every 3 seconds
    let beat = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const d = Math.min(400, now - beat);
      beat = now;
      if (calm || !inView || touch || crew.length < 2 || document.hidden || document.querySelector('dialog[open]'))
        return;
      if ((idle += d) >= 3000) {
        idle = 0;
        go(state.at + 1, false);
      }
    }, 60);

    const listeners = new AbortController();
    const { signal } = listeners;
    ros.addEventListener(
      'pointerdown',
      (e) => {
        touch = true;
        // without 3D, a sideways swipe still turns to the next person
        pull = document.documentElement.classList.contains('nogl') && !e.button ? e.clientX : null;
      },
      { signal },
    );
    for (const type of ['pointerup', 'pointercancel'] as const)
      window.addEventListener(
        type,
        (e) => {
          if (touch) {
            touch = false;
            idle = Math.min(idle, 0);
          }
          if (pull === null) return;
          const d = e.clientX - pull;
          pull = null;
          if (type === 'pointerup' && Math.abs(d) > 40) choose(state.at - Math.sign(d));
        },
        { signal },
      );
    return () => {
      off();
      io.disconnect();
      window.clearInterval(timer);
      listeners.abort();
      engine.current = null;
    };
  }, []);

  const pick = (f: Filter) => {
    setFilter(f);
    engine.current?.filter(f);
  };

  return (
    <>
      {filters && (
        <div className="in">
          <div className="chips" role="group" aria-label="Filter the team">
            {FILTERS.map((f) => (
              <button type="button" key={f} aria-pressed={f === filter} onClick={() => pick(f)}>
                {f}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="ros" ref={root}>
        <div
          className="circle"
          ref={circle}
          tabIndex={0}
          role="group"
          aria-label="The team standing in a circle. Swipe, or use the left and right arrow keys, to change member."
          onKeyDown={(e) => {
            const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (!d) return;
            e.preventDefault();
            engine.current?.choose(d);
          }}
        />
        {/* everyone's words share one place, so the page below never jumps and search engines read them all */}
        <div className="who">
          {TEAM.map((p) => {
            const on = p.name === shown.name;
            return (
              <div key={p.name} className={`${on ? 'on' : ''}${on && shown.turn ? ' in2' : ''}`}>
                <h3 className={p.name.length > 16 ? 'long' : undefined}>{p.name}</h3>
                <p className="role">{p.role}</p>
                <p className="q">{p.title}</p>
                <p>{p.bio}</p>
                <p className="h">{p.honours}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {flat && on && <img className="solo" src={`/assets/tk/p${p.image}.webp`} alt="" />}
              </div>
            );
          })}
        </div>
        <p className="sr" aria-live="polite">
          {shown.said}
        </p>
      </div>
    </>
  );
}
