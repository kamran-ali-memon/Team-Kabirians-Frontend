import type { MetadataRoute } from 'next';

const BASE_URL = 'https://www.tkdloverspak.com';

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 
  'https://team-kabirians-backend-1.onrender.com/api/v1'
).replace(/\/$/, '');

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
      url: `${BASE_URL}/gallery`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.7,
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
  ];

  // Dynamic public routes (Events & Results)
  const dynamicRoutes: MetadataRoute.Sitemap = [];

  // 1. Fetch public events
  try {
    const resEvents = await fetch(`${API_URL}/events/public`, { 
      next: { revalidate: 3600 },
      headers: { 'Accept': 'application/json' },
    });
    if (resEvents.ok) {
      const json = await resEvents.json();
      const events = Array.isArray(json.data) ? json.data : [];
      events.forEach((ev: { _id: string; updatedAt?: string; eventDate?: string; status?: string }) => {
        if (ev._id) {
          dynamicRoutes.push({
            url: `${BASE_URL}/events/${ev._id}/register`,
            lastModified: ev.updatedAt || ev.eventDate || currentDate,
            changeFrequency: 'weekly',
            priority: ev.status === 'live' ? 0.8 : 0.6,
          });
        }
      });
    }
  } catch {
    // Graceful fallback during build
  }

  // 2. Fetch public published results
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
