'use client';

import { useState } from 'react';
import Pic from './Pic';
import { coverOf, spareCover, type PublicEvent } from '@/lib/site/events';

/** Event poster; an archive photo takes its place when the upload cannot be loaded. */
export default function Cover({ event, eager }: { event: PublicEvent; eager?: boolean }) {
  const src = coverOf(event);
  const [broken, setBroken] = useState('');
  const poster = (
    <Pic
      src={broken === src ? spareCover(event) : src}
      alt={`Poster for the ${event.title}`}
      eager={eager}
      onError={() => setBroken(src)}
      ref={(img) => {
        // the picture may have failed before the page became interactive
        if (img?.complete && !img.naturalWidth && img.currentSrc) setBroken(src);
      }}
    />
  );
  // inside <picture>, React does not preload an eager picture for every page that is linked here
  return eager ? <picture>{poster}</picture> : poster;
}
