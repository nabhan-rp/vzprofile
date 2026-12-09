import type { MetadataRoute } from 'next';
import {
  getCanonicalBaseUrl,
  getIndexableProfiles,
} from '@/lib/profile-service';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getCanonicalBaseUrl();
  const profiles = getIndexableProfiles();

  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...profiles.map((p) => ({
      url: `${baseUrl}/@${p.publicSlug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];

  return entries;
}
