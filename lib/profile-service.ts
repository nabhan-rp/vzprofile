import {
  applyPrivacyFilter,
  normalizeHandle,
  sanitizeExternalUrl,
} from './profile-utils';
import {
  DIRECTORY_COMMUNITIES,
  RETIRED_SLUGS,
  SEED_PROFILES,
} from './seed-profiles';
import type {
  DirectoryCommunityHighlight,
  PublicProfile,
  PublicProfileLookupResult,
  SocialLink,
} from './types';

interface VzDashboardPublicPayload {
  ok: boolean;
  error?: string;
  replacedBySlug?: string | null;
  profile?: {
    ownerSub?: string;
    publicSlug: string;
    visibility: 'public' | 'unlisted' | 'private';
    allowSearchIndexing: boolean;
    displayName: string;
    username: string;
    vzMail?: string | null;
    avatarUrl?: string | null;
    headline?: string;
    bio?: string;
    location?: string;
    websiteUrl?: string;
    showEcosystemBadges?: boolean;
    socialLinks?: Array<{ id?: string; platform?: string; label?: string; url?: string }>;
  };
}

function getAllowedUpstreamEndpoint(): string | null {
  const raw = process.env.VZDASHBOARD_INTERNAL_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    // Allow official vz.gay internal/production hosts only (prevents SSRF)
    const isAllowedHost =
      host === 'vzdashboard.internal' ||
      host === 'myaccount.vz.gay' ||
      host.endsWith('.vz.gay');
    if (!isAllowedHost) return null;
    return `${parsed.origin}/internal/v1/profile/public`;
  } catch {
    return null;
  }
}

async function fetchFromVzDashboard(
  cleanSlug: string
): Promise<PublicProfileLookupResult | null> {
  const secret = process.env.INTERNAL_RPC_SECRET?.trim();
  const endpoint = getAllowedUpstreamEndpoint();
  if (!endpoint || !secret) return null;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-VZ-Internal-Secret': secret,
      },
      body: JSON.stringify({ slug: cleanSlug }),
      next: { revalidate: 60 },
    });

    const data = (await response.json()) as VzDashboardPublicPayload;

    if (response.status === 410 || data.error === 'SLUG_RETIRED') {
      return {
        status: 'retired',
        slug: cleanSlug,
        replacedBySlug: data.replacedBySlug ? normalizeHandle(data.replacedBySlug) : null,
      };
    }

    if (response.status === 404 || !data.ok || !data.profile) {
      if (data.error === 'PROFILE_PRIVATE') {
        return { status: 'private', slug: cleanSlug };
      }
      return { status: 'not_found', slug: cleanSlug };
    }

    const remote = data.profile;
    if (remote.visibility === 'private') {
      return { status: 'private', slug: cleanSlug };
    }

    const safeSocials: SocialLink[] = (remote.socialLinks ?? [])
      .map((item, idx) => {
        const validUrl = sanitizeExternalUrl(item.url);
        if (!validUrl) return null;
        return {
          id: item.id || `remote-social-${idx}`,
          platform: item.platform || 'Link',
          label: item.label || validUrl.replace(/^https?:\/\//, ''),
          url: validUrl,
        };
      })
      .filter((s): s is SocialLink => s !== null);

    const mapped: PublicProfile = {
      publicSlug: remote.publicSlug,
      username: remote.username,
      displayName: remote.displayName || remote.username,
      pronouns: null,
      verified: true,
      accountType: 'personal',
      category: 'creator',
      visibility: remote.visibility,
      allowSearchIndexing: Boolean(remote.allowSearchIndexing),
      allowVerifiedPublicDirectory: remote.visibility === 'public',
      avatarUrl: sanitizeExternalUrl(remote.avatarUrl),
      coverUrl: null,
      coverTone: 'cobalt',
      headline: remote.headline || '',
      headlineEn: remote.headline || '',
      bio: remote.bio || '',
      bioEn: remote.bio || '',
      story: remote.bio || '',
      storyEn: remote.bio || '',
      location: remote.location || null,
      websiteUrl: sanitizeExternalUrl(remote.websiteUrl),
      vzMail: remote.vzMail || null,
      birthDate: null,
      joinedYear: new Date().getFullYear(),
      followersCount: 0,
      followingCount: 0,
      totalViewsLabel: '0',
      privacy: {
        showAvatar: Boolean(remote.avatarUrl),
        showBio: Boolean(remote.bio),
        showLocation: Boolean(remote.location),
        showWebsite: Boolean(remote.websiteUrl),
        showSocialLinks: safeSocials.length > 0,
        showEcosystemBadges: Boolean(remote.showEcosystemBadges),
        showVzMail: Boolean(remote.vzMail),
        showBirthdayMode: 'hidden',
      },
      socialLinks: safeSocials,
      ecosystemPresence: [],
      collections: [],
      posts: [],
      communities: [],
    };

    return { status: 'ok', profile: applyPrivacyFilter(mapped) };
  } catch {
    return null;
  }
}

/**
 * Resolves a public profile by handle (`nabhan`, `@nabhan`, etc.).
 * Queries vzdashboard internal read-only endpoint when configured,
 * and seamlessly resolves curated profiles locally when running standalone.
 */
export async function lookupPublicProfile(
  rawHandle: string
): Promise<PublicProfileLookupResult> {
  const cleanSlug = normalizeHandle(rawHandle);
  if (!cleanSlug) {
    return { status: 'invalid', raw: rawHandle };
  }

  // 1. Try live vzdashboard internal endpoint when configured in Cloudflare/production
  const upstream = await fetchFromVzDashboard(cleanSlug);
  if (upstream) {
    return upstream;
  }

  // 2. Check retired handle tombstones
  const retired = RETIRED_SLUGS[cleanSlug];
  if (retired) {
    return {
      status: 'retired',
      slug: cleanSlug,
      replacedBySlug: retired.replacedBySlug,
    };
  }

  // 3. Look up in curated profiles
  const found = SEED_PROFILES.find(
    (p) => p.publicSlug.toLowerCase() === cleanSlug || p.username.toLowerCase() === cleanSlug
  );

  if (!found) {
    return { status: 'not_found', slug: cleanSlug };
  }

  if (found.visibility === 'private') {
    return { status: 'private', slug: cleanSlug };
  }

  return {
    status: 'ok',
    profile: applyPrivacyFilter(found),
  };
}

/**
 * Returns all public profiles opted into the public directory,
 * strictly filtered through each owner's privacy settings.
 */
export function getPublicDirectoryProfiles(): PublicProfile[] {
  return SEED_PROFILES.filter(
    (p) => p.visibility === 'public' && p.allowVerifiedPublicDirectory
  ).map(applyPrivacyFilter);
}

/**
 * Returns profiles eligible for sitemap.xml indexing.
 */
export function getIndexableProfiles(): PublicProfile[] {
  return SEED_PROFILES.filter(
    (p) =>
      p.visibility === 'public' &&
      p.allowSearchIndexing &&
      p.allowVerifiedPublicDirectory
  ).map(applyPrivacyFilter);
}

/**
 * Returns public communities highlighted in the directory.
 */
export function getDirectoryCommunities(): DirectoryCommunityHighlight[] {
  return DIRECTORY_COMMUNITIES;
}

/**
 * Resolves canonical base URL for SEO tags, OpenGraph, and sitemap.
 */
export function getCanonicalBaseUrl(): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl) {
    const safe = sanitizeExternalUrl(envUrl);
    if (safe) return safe.replace(/\/+$/, '');
  }
  return 'https://profile.vz.gay';
}
