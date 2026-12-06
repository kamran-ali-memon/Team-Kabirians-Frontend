import { API_URL, SITE_URL } from '@/lib/siteConfig';
import type { MetadataRoute } from 'next';

const BASE_URL = SITE_URL;



export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const currentDate = new Date().toISOString();

  // Core public static pages of Team Kabirians
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/events`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/results`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/team`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/portfolio`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/services`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    { url: `${BASE_URL}/privacy`, lastModified: currentDate, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE_URL}/terms-of-service`, lastModified: currentDate, changeFrequency: 'yearly', priority: 0.3 },
  ];

  // Dynamic public routes (Events & Results)
  const dynamicRoutes: MetadataRoute.Sitemap = [];

  // Event registration pages are behind a login wall, so they are not listed.

  // Fetch public published results
  try {
    const resResults = await fetch(`${API_URL}/public/results/events`, { 
      next: { revalidate: 3600 },
      headers: { 'Accept': 'application/json' },
    });
    if (resResults.ok) {
      const json = await resResults.json();
      const results = Array.isArray(json.data) ? json.data : [];
      results.forEach((ev: { _id: string; updatedAt?: string; hasPublishedResults?: boolean }) => {
        if (ev._id && ev.hasPublishedResults) {
          dynamicRoutes.push({
            url: `${BASE_URL}/results/${ev._id}`,
            lastModified: ev.updatedAt || currentDate,
            changeFrequency: 'weekly',
            priority: 0.8,
          });
        }
      });
    }
  } catch {
    // Graceful fallback during build
  }

  return [...staticRoutes, ...dynamicRoutes];
}
