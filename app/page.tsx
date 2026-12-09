import React from 'react';
import { DirectoryView } from '@/components/DirectoryView';
import {
  getCanonicalBaseUrl,
  getDirectoryCommunities,
  getPublicDirectoryProfiles,
} from '@/lib/profile-service';
import { safeJsonLdStringify } from '@/lib/profile-utils';

export default function HomePage() {
  const profiles = getPublicDirectoryProfiles();
  const communities = getDirectoryCommunities();
  const baseUrl = getCanonicalBaseUrl();

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'VZ Profile',
    url: baseUrl,
    description:
      'Profil publik terpusat ekosistem VZ (profile.vz.gay) — ruang identitas digital, koleksi kurasi, dan komunitas publik.',
    publisher: {
      '@type': 'Organization',
      name: 'PT Galeri Langkah Bahagia Yuwana (galbay)',
      url: 'https://www.vz.gay',
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/@{search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(websiteJsonLd) }}
      />
      <DirectoryView profiles={profiles} communities={communities} />
    </>
  );
}
