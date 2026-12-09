import React from 'react';
import type { Metadata } from 'next';
import { ProfileView } from '@/components/ProfileView';
import { ProfileStatusView } from '@/components/ProfileStatusView';
import {
  getCanonicalBaseUrl,
  lookupPublicProfile,
} from '@/lib/profile-service';
import {
  buildProfileJsonLd,
  safeJsonLdStringify,
} from '@/lib/profile-utils';

export const dynamic = 'force-dynamic';

type TabParam = 'posts' | 'collections' | 'communities' | 'about';

function parseTabParam(raw: string | string[] | undefined): TabParam {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === 'collections' || val === 'communities' || val === 'about') {
    return val;
  }
  return 'posts';
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const result = await lookupPublicProfile(handle);
  const baseUrl = getCanonicalBaseUrl();

  if (result.status !== 'ok') {
    return {
      title:
        result.status === 'retired'
          ? 'Alamat Profil Diperbarui'
          : 'Profil Tidak Tersedia',
      description:
        'Halaman profil publik yang Anda cari tidak tersedia atau bersifat pribadi di VZ Profile.',
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const { profile } = result;
  const canonicalUrl = `${baseUrl}/@${profile.publicSlug}`;
  const title = `${profile.displayName} (@${profile.publicSlug})`;
  const description =
    profile.bio ||
    profile.headline ||
    `Lihat profil publik, koleksi, dan komunitas ${profile.displayName} di VZ Profile.`;

  const allowIndex =
    profile.visibility === 'public' && profile.allowSearchIndexing;

  return {
    title,
    description: description.slice(0, 160),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: allowIndex
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      type: 'profile',
      title: `${title} · VZ Profile`,
      description: description.slice(0, 160),
      url: canonicalUrl,
      siteName: 'VZ Profile',
      username: profile.publicSlug,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · VZ Profile`,
      description: description.slice(0, 160),
    },
  };
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { handle } = await params;
  const sp = await searchParams;
  const result = await lookupPublicProfile(handle);
  const baseUrl = getCanonicalBaseUrl();

  if (result.status === 'retired') {
    return (
      <ProfileStatusView
        mode="retired"
        slug={result.slug}
        replacedBySlug={result.replacedBySlug}
      />
    );
  }

  if (result.status !== 'ok') {
    return <ProfileStatusView mode="unavailable" />;
  }

  const { profile } = result;
  const canonicalUrl = `${baseUrl}/@${profile.publicSlug}`;
  const initialTab = parseTabParam(sp.tab);
  const initialCollectionId =
    typeof sp.collection === 'string' ? sp.collection : null;

  const shouldEmbedJsonLd =
    profile.visibility === 'public' && profile.allowSearchIndexing;

  const jsonLd = shouldEmbedJsonLd
    ? buildProfileJsonLd(profile, baseUrl)
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
        />
      )}
      <ProfileView
        profile={profile}
        canonicalUrl={canonicalUrl}
        initialTab={initialTab}
        initialCollectionId={initialCollectionId}
      />
    </>
  );
}
