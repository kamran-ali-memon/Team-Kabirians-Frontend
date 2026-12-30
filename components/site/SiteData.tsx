'use client';

import { InitialData } from '@/lib/site/store';
import type { PublicData } from '@/lib/site/events';

/** Hands the server's copy of the events and results to the browser components below it. */
export default function SiteData({ initial, children }: { initial: PublicData; children: React.ReactNode }) {
  return <InitialData.Provider value={initial}>{children}</InitialData.Provider>;
}
