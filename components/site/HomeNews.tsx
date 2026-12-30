'use client';

import Link from 'next/link';
import Cover from './Cover';
import RegisterButton from './RegisterButton';
import { categoryCount, formatDay, isOpen, sortEvents, sortResults, type PublicEvent } from '@/lib/site/events';
import { usePublicData } from '@/lib/site/store';

function summary(e: PublicEvent) {
  const type = (e.eventType || '').trim().toLowerCase();
  const count = categoryCount(e);
  const names = JSON.stringify(e.categories ?? []).toLowerCase();
  const wide = ['poomsae', 'breaking', 'sparring', 'nunchuck'].every((word) => names.includes(word));
  const what = `${/^[aeiou]/.test(type) ? 'An' : 'A'} ${type ? `${type} ` : ''}championship`;
  if (!count) return `${what}.`;
  return `${what} with ${count} categories${wide ? ', from poomsae and breaking to sparring and nunchucks' : ''}.`;
}

/** The event to look at now, on the home page. */
export function HomeEvent() {
  const { events, failed } = usePublicData();
  if (!events)
    return (
      <div role="status">
        <h2>Events and competitions</h2>
        <p className="lead">
          {failed ? 'Events are temporarily unavailable. Please try again shortly.' : 'Loading events…'}
        </p>
      </div>
    );
  const list = sortEvents(events);
  const event = list.find(isOpen) ?? list[0];
  if (!event)
    return (
      <>
        <h2>No public events yet</h2>
        <p className="lead">Published events will appear here.</p>
      </>
    );
  return (
    <div className="two">
      <div className="t">
        {isOpen(event) && <span className="live r">Registration is open</span>}
        <h2>{event.title}</h2>
        <p className="lead">{summary(event)}</p>
        <dl className="dates" style={{ marginBottom: 0 }}>
          {[
            ['Date', event.eventDate],
            ['Standard deadline', event.standardDeadline],
            ['Late fee starts', event.lateFeeStartDate],
          ].map(([label, date]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{formatDay(date)}</dd>
            </div>
          ))}
        </dl>
        <div className="row">
          <RegisterButton event={event} />
          <Link className="btn b" href="/events">
            See all details
          </Link>
        </div>
      </div>
      <div className="slab">
        <Cover event={event} />
      </div>
    </div>
  );
}

export function HomeResults() {
  const { results, failed } = usePublicData();
  const list = sortResults(results ?? []);
  const published = list.filter((r) => r.hasPublishedResults).slice(0, 3);
  const text = published.length
    ? published.map((r) => r.title).join('. ')
    : list[0]
      ? `Results for the ${list[0].title} will appear here once the judges publish them.`
      : !results && failed
        ? 'Results are temporarily unavailable. Please try again shortly.'
        : 'Completed events will appear here.';
  return (
    <div className="top" style={{ marginBottom: 0 }}>
      <div>
        <h2>{published.length ? 'Latest results' : 'Next standings are on the way'}</h2>
        <p className="lead">{text}</p>
      </div>
      <Link className="btn w" href="/results">
        All results
      </Link>
    </div>
  );
}
