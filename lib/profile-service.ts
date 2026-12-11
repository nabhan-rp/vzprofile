import { getCloudflareEnv } from './cloudflare-env';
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
import { getProfileSocialOverlay } from './social-store';
import type {
  DirectoryCommunityHighlight,
  PublicProfile,
  PublicProfileLookupResult,
  SocialLink,
} from './types';

export interface VzDashboardPublicPayload {
  ok: boolean;
  error?: string;
  replacedBySlug?: string | null;
  profile?: {
    ownerSub?: string;
    publicSlug: string;
    visibility?: 'public' | 'unlisted' | 'private';
    isPublic?: boolean;
    allowSearchIndexing?: boolean;
    searchEngineIndexed?: boolean;
    displayName: string;
    username: string;
    pronouns?: string | null;
    verified?: boolean;
    vzMail?: string | null;
    email?: string | null;
    avatarUrl?: string | null;
    headline?: string;
    bio?: string;
    location?: string | null;
    websiteUrl?: string | null;
    showAvatar?: boolean;
    showBio?: boolean;
    showPronouns?: boolean;
    showLocation?: boolean;
    showWebsite?: boolean;
    showEmail?: boolean;
    showVzMail?: boolean;
    showSocials?: boolean;
    showSocialLinks?: boolean;
    showVerifiedBadges?: boolean;
    showEcosystemBadges?: boolean;
    socialLinks?: Array<{
      id?: string;
      platform?: string;
      label?: string;
      url?: string;
    }>;
    socials?: Array<{
      id?: string;
      platform?: string;
      label?: string;
      url?: string;
    }>;
  };
}

function getPublicMyAccountOrigin(): string {
  const cfEnv = getCloudflareEnv();
  const raw = (
    cfEnv.NEXT_PUBLIC_VZ_MYACCOUNT_URL ||
    process.env.NEXT_PUBLIC_VZ_MYACCOUNT_URL ||
    'https://myaccount.vz.gay'
  ).trim();
  const safe = sanitizeExternalUrl(raw);
  return (safe || 'https://myaccount.vz.gay').replace(/\/+$/, '');
}

/**
 * Rewrites internal Service Binding avatar origins (https://vzdashboard.internal/api/avatar/...)
 * into either the local edge route (`/api/avatar/...`) when `AVATARS_R2` is bound on `vzprofile`,
 * or the browser-reachable public `myaccount.vz.gay` origin otherwise.
 */
export function resolveDashboardAvatarUrl(
  rawUrl: string | null | undefined,
  publicOrigin = 'https://myaccount.vz.gay',
  preferLocalRoute = false
): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/api/avatar/')) {
    return preferLocalRoute
      ? trimmed
      : `${publicOrigin.replace(/\/+$/, '')}${trimmed}`;
  }
  const safe = sanitizeExternalUrl(trimmed);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    if (
      preferLocalRoute &&
      parsed.pathname.startsWith('/api/avatar/') &&
      (host === 'vzdashboard.internal' || host === 'myaccount.vz.gay')
    ) {
      return `${parsed.pathname}${parsed.search}`;
    }
    if (host === 'vzdashboard.internal') {
      return `${publicOrigin.replace(/\/+$/, '')}${parsed.pathname}${parsed.search}`;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Maps a raw `/internal/v1/profile/public` response from `vzdashboard` into a strictly
 * privacy-filtered `PublicProfileLookupResult`. Supports both `vzdashboard` canonical field
 * names (`visibility`, `allowSearchIndexing`, `vzMail`, `socialLinks`, `showEcosystemBadges`)
 * and alias flags (`isPublic`, `searchEngineIndexed`, `showPronouns`, `showEmail`, `showSocials`, `showVerifiedBadges`).
 */
export function mapVzDashboardPayload(
  status: number,
  data: VzDashboardPublicPayload,
  cleanSlug: string,
  myAccountOrigin = 'https://myaccount.vz.gay',
  preferLocalAvatarRoute = false
): PublicProfileLookupResult {
  if (status === 410 || data.error === 'SLUG_RETIRED') {
    return {
      status: 'retired',
      slug: cleanSlug,
      replacedBySlug: data.replacedBySlug
        ? normalizeHandle(data.replacedBySlug)
        : null,
    };
  }

  if (status === 404 || !data.ok || !data.profile) {
    if (data.error === 'PROFILE_PRIVATE') {
      return { status: 'private', slug: cleanSlug };
    }
    return { status: 'not_found', slug: cleanSlug };
  }

  const remote = data.profile;
  if (remote.visibility === 'private' || remote.isPublic === false) {
    return { status: 'private', slug: cleanSlug };
  }

  const resolvedVisibility: 'public' | 'unlisted' =
    remote.visibility === 'unlisted' ? 'unlisted' : 'public';

  const resolvedIndexing =
    typeof remote.searchEngineIndexed === 'boolean'
      ? remote.searchEngineIndexed
      : Boolean(remote.allowSearchIndexing ?? true);

  const rawSocials = remote.socialLinks ?? remote.socials ?? [];
  const safeSocials: SocialLink[] = rawSocials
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

  const resolvedAvatar = resolveDashboardAvatarUrl(
    remote.avatarUrl,
    myAccountOrigin,
    preferLocalAvatarRoute
  );
  const resolvedEmail = remote.vzMail ?? remote.email ?? null;

  const showAvatar =
    typeof remote.showAvatar === 'boolean'
      ? remote.showAvatar
      : Boolean(resolvedAvatar);
  const showBio =
    typeof remote.showBio === 'boolean' ? remote.showBio : Boolean(remote.bio);
  const showPronouns =
    typeof remote.showPronouns === 'boolean'
      ? remote.showPronouns
      : Boolean(remote.pronouns);
  const showLocation =
    typeof remote.showLocation === 'boolean'
      ? remote.showLocation
      : Boolean(remote.location);
  const showWebsite =
    typeof remote.showWebsite === 'boolean'
      ? remote.showWebsite
      : Boolean(remote.websiteUrl);
  const showEmail =
    typeof remote.showEmail === 'boolean'
      ? remote.showEmail
      : typeof remote.showVzMail === 'boolean'
        ? remote.showVzMail
        : Boolean(resolvedEmail);
  const showSocialLinks =
    typeof remote.showSocials === 'boolean'
      ? remote.showSocials
      : typeof remote.showSocialLinks === 'boolean'
        ? remote.showSocialLinks
        : safeSocials.length > 0;
  const showVerifiedBadges =
    typeof remote.showVerifiedBadges === 'boolean'
      ? remote.showVerifiedBadges
      : typeof remote.showEcosystemBadges === 'boolean'
        ? remote.showEcosystemBadges
        : true;
  const showEcosystemBadges =
    typeof remote.showEcosystemBadges === 'boolean'
      ? remote.showEcosystemBadges
      : showVerifiedBadges;

  const mapped: PublicProfile = {
    publicSlug: remote.publicSlug,
    username: remote.username,
    displayName: remote.displayName || remote.username,
    pronouns: remote.pronouns || null,
    verified:
      typeof remote.verified === 'boolean'
        ? remote.verified
        : showVerifiedBadges,
    accountType: 'personal',
    category: 'creator',
    visibility: resolvedVisibility,
    allowSearchIndexing: resolvedIndexing,
    allowVerifiedPublicDirectory: resolvedVisibility === 'public',
    avatarUrl: resolvedAvatar,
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
    vzMail: resolvedEmail,
    birthDate: null,
    joinedYear: new Date().getFullYear(),
    followersCount: 0,
    followingCount: 0,
    totalViewsLabel: '0',
    privacy: {
      showAvatar,
      showBio,
      showPronouns,
      showLocation,
      showWebsite,
      showSocialLinks,
      showEcosystemBadges,
      showVerifiedBadges,
      showVzMail: showEmail,
      showBirthdayMode: 'hidden',
    },
    socialLinks: safeSocials,
    ecosystemPresence: [],
    collections: [],
    posts: [],
    communities: [],
  };

  return { status: 'ok', profile: applyPrivacyFilter(mapped) };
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
  const cfEnv = getCloudflareEnv();
  const secret = (
    cfEnv.INTERNAL_RPC_SECRET ||
    process.env.INTERNAL_RPC_SECRET ||
    ''
  ).trim();
  if (!secret) return null;

  try {
    let response: Response;
    if (cfEnv.VZDASHBOARD) {
      // Preferred Cloudflare Workers path: zero-latency internal Service Binding
      // Matches nabhan-rp/vzdashboard POST contract, with automatic GET ?slug= fallback if 405
      response = await cfEnv.VZDASHBOARD.fetch(
        'https://vzdashboard.internal/internal/v1/profile/public',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-VZ-Internal-Secret': secret,
          },
          body: JSON.stringify({ slug: cleanSlug }),
        }
      );
      if (response.status === 405) {
        response = await cfEnv.VZDASHBOARD.fetch(
          `https://vzdashboard.internal/internal/v1/profile/public?slug=${encodeURIComponent(cleanSlug)}`,
          {
            method: 'GET',
            headers: {
              'X-VZ-Internal-Secret': secret,
            },
          }
        );
      }
    } else {
      const endpoint = getAllowedUpstreamEndpoint();
      if (!endpoint) return null;
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-VZ-Internal-Secret': secret,
        },
        body: JSON.stringify({ slug: cleanSlug }),
        next: { revalidate: 60 },
      });
      if (response.status === 405) {
        response = await fetch(
          `${endpoint}?slug=${encodeURIComponent(cleanSlug)}`,
          {
            method: 'GET',
            headers: {
              'X-VZ-Internal-Secret': secret,
            },
            next: { revalidate: 60 },
          }
        );
      }
    }

    const data = (await response.json()) as VzDashboardPublicPayload;
    return mapVzDashboardPayload(
      response.status,
      data,
      cleanSlug,
      getPublicMyAccountOrigin(),
      Boolean(cfEnv.AVATARS_R2)
    );
  } catch {
    return null;
  }
}

/**
 * Merges read-only identity data from vzdashboard (or curated profiles) with live public
 * social data stored in dedicated D1 (`vzprofile-db`) & R2 (`vzprofile-media`).
 */
async function mergePublicSocialData(
  base: PublicProfile
): Promise<PublicProfile> {
  const overlay = await getProfileSocialOverlay(base.publicSlug);

  const existingCollectionIds = new Set(base.collections.map((c) => c.id));
  const mergedCollections = [
    ...overlay.extraCollections.filter((c) => !existingCollectionIds.has(c.id)),
    ...base.collections,
  ].map((col) => ({
    ...col,
    followersCount:
      col.followersCount + (overlay.collectionFollowerDeltas[col.id] ?? 0),
  }));

  const existingPostIds = new Set(base.posts.map((p) => p.id));
  const mergedPosts = [
    ...overlay.extraPosts.filter((p) => !existingPostIds.has(p.id)),
    ...base.posts,
  ].map((post) => ({
    ...post,
    plusOnes: post.plusOnes + (overlay.postPlusOneDeltas[post.id] ?? 0),
  }));

  // Update collection post counts accurately
  const postCountByCol = new Map<string, number>();
  for (const post of mergedPosts) {
    if (post.collectionId) {
      postCountByCol.set(
        post.collectionId,
        (postCountByCol.get(post.collectionId) ?? 0) + 1
      );
    }
  }
  const finalCollections = mergedCollections.map((col) => ({
    ...col,
    postCount: Math.max(col.postCount, postCountByCol.get(col.id) ?? 0),
  }));

  return {
    ...base,
    coverUrl: overlay.cover?.coverUrl ?? base.coverUrl,
    coverTone: overlay.cover?.coverTone ?? base.coverTone,
    followersCount: base.followersCount + overlay.followerDelta,
    collections: finalCollections,
    posts: mergedPosts,
  };
}

/**
 * Resolves a public profile by handle (`nabhan`, `@nabhan`, etc.).
 * Combines read-only core identity (from VZDASHBOARD Service Binding or seed)
 * with dedicated public social records (from VZPROFILE_DB D1 + VZPROFILE_MEDIA R2).
 */
export async function lookupPublicProfile(
  rawHandle: string
): Promise<PublicProfileLookupResult> {
  const cleanSlug = normalizeHandle(rawHandle);
  if (!cleanSlug) {
    return { status: 'invalid', raw: rawHandle };
  }

  // 1. Read-only core identity & privacy flags from myaccount.vz.gay (vzdashboard)
  const upstream = await fetchFromVzDashboard(cleanSlug);
  if (upstream) {
    if (upstream.status === 'ok') {
      const merged = await mergePublicSocialData(upstream.profile);
      return { status: 'ok', profile: applyPrivacyFilter(merged) };
    }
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

  // 3. Curated showcase profiles + dedicated social overlay
  const found = SEED_PROFILES.find(
    (p) =>
      p.publicSlug.toLowerCase() === cleanSlug ||
      p.username.toLowerCase() === cleanSlug
  );

  if (!found) {
    return { status: 'not_found', slug: cleanSlug };
  }

  if (found.visibility === 'private') {
    return { status: 'private', slug: cleanSlug };
  }

  const merged = await mergePublicSocialData(found);
  return {
    status: 'ok',
    profile: applyPrivacyFilter(merged),
  };
}

export function getPublicDirectoryProfiles(): PublicProfile[] {
  return SEED_PROFILES.filter(
    (p) => p.visibility === 'public' && p.allowVerifiedPublicDirectory
  ).map(applyPrivacyFilter);
}

export function getIndexableProfiles(): PublicProfile[] {
  return SEED_PROFILES.filter(
    (p) =>
      p.visibility === 'public' &&
      p.allowSearchIndexing &&
      p.allowVerifiedPublicDirectory
  ).map(applyPrivacyFilter);
}

export function getDirectoryCommunities(): DirectoryCommunityHighlight[] {
  return DIRECTORY_COMMUNITIES;
}

export function getCanonicalBaseUrl(): string {
  const cfEnv = getCloudflareEnv();
  const envUrl = (cfEnv.APP_URL || process.env.APP_URL || '').trim();
  if (envUrl) {
    const safe = sanitizeExternalUrl(envUrl);
    if (safe) return safe.replace(/\/+$/, '');
  }
  return 'https://profile.vz.gay';
}
