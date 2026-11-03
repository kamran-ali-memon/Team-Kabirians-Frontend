import type { MetadataRoute } from 'next';

const BASE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 
  process.env.SITE_URL || 
  'https://teamkabirians.com'
).replace(/\/$/, '');

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 
  'https://team-kabirians-backend-1.onrender.com/api/v1'
).trim();

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const currentDate = new Date().toISOString();

  // Core public pages of Team Kabirians
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1.0,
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
      url: `${BASE_URL}/events`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/results`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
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

  // Try fetching dynamic public events and results
  let dynamicRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/events/public`, { 
      next: { revalidate: 3600 },
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      const events = Array.isArray(json.data) ? json.data : [];
      dynamicRoutes = events.map((ev: { _id: string; updatedAt?: string; eventDate?: string }) => ({
        url: `${BASE_URL}/events/${ev._id}/register`,
        lastModified: ev.updatedAt || ev.eventDate || currentDate,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      }));
    }
  } catch {
    // API unavailable during static export or build; static routes remain intact
  }

  return [...staticRoutes, ...dynamicRoutes];
}

