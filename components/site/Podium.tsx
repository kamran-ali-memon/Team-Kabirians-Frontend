'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import Championship, { useAnnouncedStandings } from '@/components/site/Championship';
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

/** Results by event beside an empty 3D podium, shown until an overall podium is announced. */
function EmptyPodium() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => withStage((s) => s.podium(host.current!)), []);
  return (
    <div className="pod">
      <div className="lit" ref={host} role="img" aria-label="An empty medal podium under three stage lights" />
      <div className="in">
        <Latest />
      </div>
    </div>
  );
}

/** The overall podium or, before its announcement, the empty one; then the published winner cards once there are any. */
export default function Podium() {
  const announced = useAnnouncedStandings();
  const { cards, status } = usePublishedResultCards();

  return (
    <>
      {announced ? (
        <>
          <Championship data={announced} showEvent />
          <div className="band dark">
            <div className="in cp-news">
              <Latest />
            </div>
          </div>
        </>
      ) : (
        <EmptyPodium />
      )}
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
