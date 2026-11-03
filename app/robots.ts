import type { MetadataRoute } from 'next';

const BASE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 
  process.env.SITE_URL || 
  'https://teamkabirians.com'
).replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/portal/',
          '/login',
          '/register',
          '/dashboard',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}

