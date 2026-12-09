import type { MetadataRoute } from 'next';
import { getCanonicalBaseUrl } from '@/lib/profile-service';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getCanonicalBaseUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/internal/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
