import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/siteConfig';

// Login / register / dashboard are crawlable on purpose so search engines can see
// their `X-Robots-Tag: noindex` header (set in next.config.ts) and drop them.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/portal/', '/api/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
