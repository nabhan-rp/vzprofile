import { NextRequest, NextResponse } from 'next/server';
import {
  getCanonicalBaseUrl,
  lookupPublicProfile,
} from '@/lib/profile-service';
import { formatBirthDateByPrivacy } from '@/lib/profile-utils';

const PUBLIC_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=600',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: PUBLIC_CACHE_HEADERS,
  });
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const result = await lookupPublicProfile(username);
  const baseUrl = getCanonicalBaseUrl();

  if (result.status === 'invalid') {
    return NextResponse.json(
      { ok: false, error: 'INVALID_HANDLE' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (result.status === 'retired') {
    return NextResponse.json(
      {
        ok: false,
        error: 'HANDLE_RETIRED',
        replacedBy: result.replacedBySlug,
        redirectUrl: result.replacedBySlug
          ? `${baseUrl}/@${result.replacedBySlug}`
          : null,
      },
      { status: 410, headers: PUBLIC_CACHE_HEADERS }
    );
  }

  // Uniform 404 response for private & missing profiles to prevent account enumeration
  if (result.status !== 'ok') {
    return NextResponse.json(
      { ok: false, error: 'PROFILE_UNAVAILABLE' },
      { status: 404, headers: { 'Cache-Control': 'public, s-maxage=30' } }
    );
  }

  const { profile } = result;
  const headers: Record<string, string> = {
    ...PUBLIC_CACHE_HEADERS,
  };
  if (!profile.allowSearchIndexing || profile.visibility !== 'public') {
    headers['X-Robots-Tag'] = 'noindex, nofollow';
  }

  return NextResponse.json(
    {
      ok: true,
      profile: {
        handle: profile.publicSlug,
        url: `${baseUrl}/@${profile.publicSlug}`,
        displayName: profile.displayName,
        pronouns: profile.pronouns ?? null,
        verified: profile.verified,
        visibility: profile.visibility,
        allowSearchIndexing: profile.allowSearchIndexing,
        avatarUrl: profile.avatarUrl
          ? profile.avatarUrl.startsWith('http')
            ? profile.avatarUrl
            : `${baseUrl}${profile.avatarUrl}`
          : null,
        headline: profile.headline,
        bio: profile.bio || null,
        location: profile.location,
        websiteUrl: profile.websiteUrl,
        vzMail: profile.vzMail,
        birthday: formatBirthDateByPrivacy(
          profile.birthDate,
          profile.privacy.showBirthdayMode,
          'en'
        ),
        joinedYear: profile.joinedYear,
        stats: {
          followers: profile.followersCount,
          following: profile.followingCount,
          collections: profile.collections.length,
          posts: profile.posts.length,
          communities: profile.communities.length,
        },
        socialLinks: profile.socialLinks.map((l) => ({
          platform: l.platform,
          label: l.label,
          url: l.url,
        })),
        ecosystemServices: profile.ecosystemPresence.map((s) => ({
          name: s.serviceName,
          domain: s.domain,
          url: s.url,
          role: s.roleLabel,
          verified: s.verified,
        })),
      },
    },
    { status: 200, headers }
  );
}
