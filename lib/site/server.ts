import 'server-only';
import { API_URL } from '@/lib/siteConfig';
import type { PublicData } from './events';

async function list<T>(path: string): Promise<T[] | null> {
  try {
    const res = await fetch(API_URL + path, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const body = await res.json();
    return Array.isArray(body?.data) ? body.data : null;
  } catch {
    return null; // the browser asks again by itself
  }
}

/** Events and results as of the last minute, so that pages arrive complete. */
export async function getPublicData(): Promise<PublicData> {
  const [events, results] = await Promise.all([
    list<NonNullable<PublicData['events']>[number]>('/events/public'),
    list<NonNullable<PublicData['results']>[number]>('/public/results/events'),
  ]);
  return { events, results };
}
