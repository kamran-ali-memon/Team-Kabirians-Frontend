'use client';

import { useEffect, useState } from 'react';
import { WHATSAPP_HELP, whatsapp } from '@/lib/site/content';

let tipDone = false; // the tip is shown once per visit

export default function WhatsApp() {
  const [tip, setTip] = useState(!tipDone);

  useEffect(() => {
    const timer = window.setTimeout(() => setTip(!(tipDone = true)), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="wa">
      {tip && (
        <p>
          Need help? Chat on WhatsApp
          <button type="button" aria-label="Close tooltip" onClick={() => setTip(!(tipDone = true))}>
            ×
          </button>
        </p>
      )}
      <a href={whatsapp(WHATSAPP_HELP)} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.200-1.400A10 10 0 1 0 12 2Zm0 18.200a8.200 8.200 0 0 1-4.200-1.150l-.3-.18-3.100.82.83-3-.2-.31A8.200 8.200 0 1 1 12 20.200Zm4.600-6.100c-.25-.13-1.480-.73-1.710-.81s-.4-.13-.56.12-.64.81-.79.98-.29.19-.54.06a6.800 6.800 0 0 1-3.350-2.930c-.25-.43.25-.4.72-1.330a.45.45 0 0 0-.02-.43c-.06-.13-.56-1.350-.77-1.850s-.41-.42-.56-.42h-.48a.92.92 0 0 0-.67.31A2.800 2.800 0 0 0 7 9.700a4.900 4.900 0 0 0 1.020 2.580 11.200 11.200 0 0 0 4.280 3.780c1.590.69 2.210.75 3.010.63a2.560 2.560 0 0 0 1.690-1.190 2.100 2.100 0 0 0 .14-1.190c-.06-.11-.22-.17-.47-.29Z" />
        </svg>
      </a>
    </div>
  );
}
