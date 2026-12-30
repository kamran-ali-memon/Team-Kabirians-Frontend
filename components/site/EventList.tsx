'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cover from './Cover';
import RegisterButton from './RegisterButton';
import { isCalm } from '@/lib/site/crew';
import {
  categoryCount,
  dayParts,
  fightCard,
  rulesOf,
  sentenceCase,
  sortEvents,
  stateLabel,
  storyOf,
  type PublicEvent,
} from '@/lib/site/events';
import { usePublicData } from '@/lib/site/store';

/** The event as a ticket; registering tears the stub off. */
function Ticket({ event }: { event: PublicEvent }) {
  const router = useRouter();
  const ticket = useRef<HTMLDivElement>(null);
  const [torn, setTorn] = useState(false);
  const count = categoryCount(event);

  const tear = (e: React.MouseEvent) => {
    if (isCalm() || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (torn) return;
    setTorn(true);
    window.setTimeout(() => router.push('/login'), 620);
  };
  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || isCalm()) return;
    const el = ticket.current!;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--x', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty('--y', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const level = () => {
    ticket.current!.style.setProperty('--x', '0');
    ticket.current!.style.setProperty('--y', '0');
  };

  return (
    <div className={torn ? 'tix torn' : 'tix'} ref={ticket} onPointerMove={tilt} onPointerLeave={level}>
      <div className="tm">
        <Cover event={event} eager />
        <div className="tt">
          <p className="bits">
            <span className="r">{stateLabel(event)}</span>
            <span>{sentenceCase(event.eventType || 'Event')}</span>
            {count > 0 && <span>{count} categories</span>}
          </p>
          <h2>{event.title}</h2>
        </div>
      </div>
      <div className="stub">
        <dl>
          {[
            ['Event date', event.eventDate],
            ['Standard deadline', event.standardDeadline],
            ['Late fee starts', event.lateFeeStartDate],
          ].map(([label, date]) => {
            const parts = dayParts(date);
            return (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {parts ? (
                    <>
                      <b>{parts[0]}</b>
                      <span>
                        {parts[1]}
                        <br />
                        {parts[2]}
                      </span>
                    </>
                  ) : (
                    'Not listed'
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        <RegisterButton event={event} onClick={tear} />
      </div>
    </div>
  );
}

const LIGHTS = ['All', 'Male', 'Female', 'Open'] as const;

function FightCard({ event }: { event: PublicEvent }) {
  const [light, setLight] = useState<(typeof LIGHTS)[number]>('All');
  const bouts = fightCard(event);
  const count = categoryCount(event);
  return (
    <div className="band dark">
      <div className="in">
        <div className="top">
          <h2>{count ? <>{count} categories. Find&nbsp;yours.</> : 'Categories'}</h2>
          {bouts.length > 0 && (
            <div className="chips" role="group" aria-label="Light up categories">
              {LIGHTS.map((l) => (
                <button type="button" key={l} aria-pressed={l === light} onClick={() => setLight(l)}>
                  {l === 'Open' ? 'Open to all' : l}
                </button>
              ))}
            </div>
          )}
        </div>
        {bouts.length ? (
          <ul className="fight" data-f={light}>
            {bouts.map((b) => (
              <li
                key={b.name}
                data-g={[b.male && 'Male', b.female && 'Female', b.open && 'Open'].filter(Boolean).join(' ')}
              >
                <span className={b.open ? 'o' : b.male ? 'm' : 'm no'}>{b.open ? 'Open' : 'Male'}</span>
                <b>{b.name}</b>
                <span className={b.open ? 'o' : b.female ? 'f' : 'f no'} aria-hidden={b.open || undefined}>
                  {b.open ? 'Open' : 'Female'}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lead">The list of categories will appear here.</p>
        )}
      </div>
    </div>
  );
}

function EventBlock({ event }: { event: PublicEvent }) {
  const story = storyOf(event);
  const rules = rulesOf(event);
  return (
    <>
      <div className="band floor">
        <article className="in">
          <Ticket event={event} />
          {(story.length > 0 || event.ruleBookPdfUrl) && (
            <div className="story">
              {story.map((p, i) => (
                <p key={i} className={i ? undefined : 'lead'}>
                  {p}
                </p>
              ))}
              {event.ruleBookPdfUrl && (
                <div className="row">
                  <a className="btn b" href={event.ruleBookPdfUrl} target="_blank" rel="noopener noreferrer">
                    View event rules (PDF)
                  </a>
                </div>
              )}
            </div>
          )}
        </article>
      </div>
      <FightCard event={event} />
      {rules.length > 0 && (
        <div className="band red">
          <div className="in rules">
            <h2>Participation guidelines</h2>
            {rules.map((r, i) =>
              r.label ? (
                <div key={i}>
                  <h3>{r.label}</h3>
                  <p>{r.text}</p>
                </div>
              ) : (
                <p key={i}>
                  <strong>{r.text}</strong>
                </p>
              ),
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function EventList() {
  const { events, failed } = usePublicData();
  if (!events?.length)
    return (
      <div className="band floor">
        <div className="in" role="status">
          <h2>{events ? 'No public events yet' : failed ? 'Events couldn’t be loaded' : 'Loading events…'}</h2>
          <p className="lead" style={{ marginTop: 16 }}>
            {events
              ? 'Published events will appear here.'
              : failed
                ? 'We’ll keep trying. You can also refresh the page.'
                : ''}
          </p>
        </div>
      </div>
    );
  return (
    <div id="evList">
      {sortEvents(events).map((e) => (
        <EventBlock key={e._id} event={e} />
      ))}
    </div>
  );
}
