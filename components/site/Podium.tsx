'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import Championship from '@/components/site/Championship';
import PublishedResultCards, { usePublishedResultCards } from '@/components/PublishedResultCards';
import { withStage } from '@/lib/site/crew';
import { formatDay, sentenceCase, sortResults, type ResultEvent } from '@/lib/site/events';
import { usePublicData } from '@/lib/site/store';

const linkTo = (r: ResultEvent) => `/results/${encodeURIComponent(r._id)}`;

function Latest() {
  const { results, failed } = usePublicData();
  const [top, ...rest] = sortResults(results ?? []);
  if (!results)
    return (
      <div role="status">
        <h2>{failed ? 'Results couldn’t be loaded' : 'Loading results…'}</h2>
        {failed && <p style={{ marginTop: 14 }}>We’ll keep trying. You can also refresh the page.</p>}
      </div>
    );
  if (!top)
    return (
      <>
        <h2>No results to display yet</h2>
        <p>Completed events will appear here when the results list is available.</p>
      </>
    );
  return (
    <>
      <h2>{top.title}</h2>
      <p className="lead">
        {[formatDay(top.eventDate), top.eventType && sentenceCase(top.eventType)].filter(Boolean).join(', ')}.
      </p>
      {top.hasPublishedResults ? (
        <>
          <p>
            The judges have published the standings{top.categoriesCount ? ` for ${top.categoriesCount} categories` : ''}
            .
          </p>
          <Link className="btn" href={linkTo(top)}>
            View results
          </Link>
        </>
      ) : (
        <>
          <p>The podium is ready and waiting. Standings appear here as soon as the judges publish them.</p>
          <button className="btn" type="button" disabled>
            Results not published yet
          </button>
        </>
      )}
      {rest.length > 0 && (
        <ul className="past">
          {rest.map((r) => (
            <li key={r._id}>
              <strong>{r.title}</strong> <span>{formatDay(r.eventDate)}</span>{' '}
              {r.hasPublishedResults ? <Link href={linkTo(r)}>View results</Link> : <span>Not published yet</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Results by event beside an empty 3D podium, then the published winner cards once there are any. */
export default function Podium() {
  const host = useRef<HTMLDivElement>(null);
  const { cards, status } = usePublishedResultCards();

  useEffect(() => withStage((s) => s.podium(host.current!)), []);

  return (
    <>
      <Championship />
      <div className="pod">
        <div className="lit" ref={host} role="img" aria-label="An empty medal podium under three stage lights" />
        <div className="in">
          <Latest />
        </div>
      </div>
      {(cards.length > 0 || status === 'error') && (
        <div className="band floor">
          <div className="in">
            <div className="top">
              <h2>Medal winners</h2>
            </div>
            <PublishedResultCards cards={cards} status={status} />
          </div>
        </div>
      )}
    </>
  );
}
