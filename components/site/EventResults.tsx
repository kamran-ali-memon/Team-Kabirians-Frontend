'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import publicApi from '@/lib/publicApi';
import Championship, { useAnnouncedStandings } from '@/components/site/Championship';
import PublishedResultCards, { usePublishedResultCards } from '@/components/PublishedResultCards';
import { displayPosition, formatScore, poolNumber } from '@/lib/results';

type ResultRow = {
  _id: string;
  playerName: string;
  teamName?: string;
  position?: string;
  score?: string | number | null;
  subCategory?: string;
  pool?: number | null;
};
type ResultCategory = { id: string; name: string; results: ResultRow[] };
type EventResults = {
  event: { _id: string; title: string; coverImageUrl?: string; eventDate?: string; eventType?: string };
  categories: ResultCategory[];
};

function formatDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-PK', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export default function EventResults({ eventId }: { eventId: string }) {
  const [data, setData] = useState<EventResults | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const announced = useAnnouncedStandings(eventId);
  const { cards, status: cardsStatus } = usePublishedResultCards(eventId);
  const load = useCallback(async () => {
    try {
      const response = await publicApi.get(`/public/results/${encodeURIComponent(eventId)}`);
      const resultData = response.data?.data as EventResults;
      setData(resultData);
      setSelectedCategory((current) =>
        current && resultData.categories.some((category) => category.id === current)
          ? current
          : resultData.categories[0]?.id || '',
      );
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [eventId]);
  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 60_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  const category = data?.categories.find((item) => item.id === selectedCategory);

  return (
    <>
      <div className="band blue">
        <div className="in">
          <Link className="aside" href="/results">
            ← All results
          </Link>
          <h1 style={{ fontSize: 'clamp(2.7rem, 6.3vw, 5.4rem)' }}>
            {data?.event.title || (loading ? 'Loading…' : 'Event results')}
          </h1>
          {formatDate(data?.event.eventDate) && (
            <p className="lead" style={{ marginTop: 18 }}>
              Published competition results, {formatDate(data?.event.eventDate)}
            </p>
          )}
        </div>
      </div>
      {announced && <Championship data={announced} />}
      {cards.length > 0 && (
        <section className="band floor">
          <div className="in">
            <div className="top">
              <h2>Medal winners</h2>
            </div>
            <PublishedResultCards cards={cards} status={cardsStatus} />
          </div>
        </section>
      )}
      <section className="band dark">
        <div className="in">
          {loading ? (
            <p role="status">Loading published results…</p>
          ) : error && !data ? (
            <p role="alert" className="msg bad">
              This event’s published results couldn’t be loaded. Please refresh to try again.
            </p>
          ) : !data?.categories.length ? (
            cards.length > 0 ? null : (
              <>
                <h2>No published results available</h2>
                <p className="lead" style={{ marginTop: 14 }}>
                  Results may have been unpublished or removed.
                </p>
              </>
            )
          ) : (
            <div className="standings">
              <div>
                <h2>Published categories</h2>
                <div className="cats">
                  {data.categories.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setSelectedCategory(item.id)}
                      aria-pressed={selectedCategory === item.id}
                    >
                      <span>{item.name}</span>
                      <small>
                        {item.results.length} {item.results.length === 1 ? 'result' : 'results'}
                      </small>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h2>{category?.name || 'Results'}</h2>
                {category?.results.length ? (
                  <ul className="rows">
                    {category.results.map((result) => {
                      const pool = poolNumber(result.pool);
                      const detail = [result.subCategory, pool ? `Pool ${pool}` : ''].filter(Boolean).join(', ');
                      return (
                        <li key={result._id}>
                          <div>
                            <strong>{result.playerName}</strong>
                            {result.teamName && <small>{result.teamName}</small>}
                            {detail && <small>{detail}</small>}
                          </div>
                          <div>
                            {displayPosition(result.position) && (
                              <span className="place">{displayPosition(result.position)}</span>
                            )}
                            {formatScore(result.score) && <small>Score: {formatScore(result.score)}</small>}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p>No results are published in this category.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
