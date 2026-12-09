import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  extractClientIp,
  getCachedProfileJson,
  setCachedProfileJson,
} from '@/lib/kv-rate-limit';
import {
  getCanonicalBaseUrl,
  lookupPublicProfile,
} from '@/lib/profile-service';
import {
  formatBirthDateByPrivacy,
  normalizeHandle,
} from '@/lib/profile-utils';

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
  req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const ip = extractClientIp(req.headers);
  const rl = await checkRateLimit('public-profile', ip, 60, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rl.retryAfterSeconds),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const { username } = await context.params;
  const cleanSlug = normalizeHandle(username);
  if (!cleanSlug) {
    return NextResponse.json(
      { ok: false, error: 'INVALID_HANDLE' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // 1. Check KV edge cache first to shield D1 from crawler/bot spikes
  const cachedJson = await getCachedProfileJson(cleanSlug);
  if (cachedJson) {
    return new NextResponse(cachedJson, {
      status: 200,
      headers: {
        ...PUBLIC_CACHE_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'X-RateLimit-Remaining': String(rl.remaining),
      },
    });
  }

  const result = await lookupPublicProfile(cleanSlug);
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

  if (result.status !== 'ok') {
    return NextResponse.json(
      { ok: false, error: 'PROFILE_UNAVAILABLE' },
      { status: 404, headers: { 'Cache-Control': 'public, s-maxage=30' } }
    );
  }

  const { profile } = result;
  const headers: Record<string, string> = {
    ...PUBLIC_CACHE_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'X-RateLimit-Remaining': String(rl.remaining),
  };
  if (!profile.allowSearchIndexing || profile.visibility !== 'public') {
    headers['X-Robots-Tag'] = 'noindex, nofollow';
  }

  const payload = {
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
      coverUrl: profile.coverUrl
        ? profile.coverUrl.startsWith('http')
          ? profile.coverUrl
          : `${baseUrl}${profile.coverUrl}`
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
  };

  const serialized = JSON.stringify(payload);
  // Store public profiles in KV edge cache (60s TTL)
  if (profile.visibility === 'public') {
    await setCachedProfileJson(cleanSlug, serialized, 60);
  }

  return new NextResponse(serialized, { status: 200, headers });
}
