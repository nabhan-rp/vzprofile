import type {
  DirectoryCategory,
  Locale,
  PublicProfile,
  SocialLink,
} from './types';

const HANDLE_REGEX = /^[a-z0-9](?:[a-z0-9._-]{0,30}[a-z0-9])?$/;

/**
 * Normalizes a route segment or user input into a canonical lowercase handle.
 * Accepts `@nabhan`, `nabhan`, `%40nabhan`, or trimmed whitespace.
 * Returns null if the handle is invalid or contains unsafe characters.
 */
export function normalizeHandle(raw: string | undefined | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const trimmed = decoded.trim().replace(/^@+/, '').toLowerCase();
  if (!trimmed || trimmed.length < 2 || trimmed.length > 32) return null;
  if (!HANDLE_REGEX.test(trimmed)) return null;
  if (trimmed.includes('..')) return null;
  return trimmed;
}

/**
 * Validates that an external URL uses strictly http: or https: schemes.
 * Blocks javascript:, data:, vbscript:, and malformed URLs.
 */
export function sanitizeExternalUrl(raw: string | undefined | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Formats a YYYY-MM-DD birth date string according to the user's privacy setting.
 */
export function formatBirthDateByPrivacy(
  birthDate: string | null,
  mode: PublicProfile['privacy']['showBirthdayMode'],
  locale: Locale = 'id'
): string | null {
  if (!birthDate || mode === 'hidden') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const intlLocale = locale === 'id' ? 'id-ID' : 'en-US';
  if (mode === 'day_month') {
    return new Intl.DateTimeFormat(intlLocale, {
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    }).format(dateObj);
  }
  return new Intl.DateTimeFormat(intlLocale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dateObj);
}

/**
 * Enforces every user privacy flag on a PublicProfile before rendering or API serialization.
 * Guarantees private/disabled fields are completely stripped and all URLs are safe.
 */
export function applyPrivacyFilter(profile: PublicProfile): PublicProfile {
  const safeWebsite = profile.privacy.showWebsite
    ? sanitizeExternalUrl(profile.websiteUrl)
    : null;

  const safeSocials: SocialLink[] = profile.privacy.showSocialLinks
    ? profile.socialLinks
        .map((link) => {
          const validUrl = sanitizeExternalUrl(link.url);
          if (!validUrl) return null;
          return { ...link, url: validUrl };
        })
        .filter((item): item is SocialLink => item !== null)
    : [];

  const safeEcosystem = profile.privacy.showEcosystemBadges
    ? profile.ecosystemPresence
        .map((item) => {
          const validUrl = sanitizeExternalUrl(item.url);
          if (!validUrl) return null;
          return { ...item, url: validUrl };
        })
        .filter((item): item is typeof profile.ecosystemPresence[number] => item !== null)
    : [];

  return {
    ...profile,
    pronouns: profile.privacy.showPronouns === false ? null : (profile.pronouns ?? null),
    verified: profile.privacy.showVerifiedBadges === false ? false : profile.verified,
    avatarUrl: profile.privacy.showAvatar ? profile.avatarUrl : null,
    bio: profile.privacy.showBio ? profile.bio : '',
    bioEn: profile.privacy.showBio ? profile.bioEn : '',
    story: profile.privacy.showBio ? profile.story : '',
    storyEn: profile.privacy.showBio ? profile.storyEn : '',
    location: profile.privacy.showLocation ? profile.location : null,
    websiteUrl: safeWebsite,
    vzMail: profile.privacy.showVzMail ? profile.vzMail : null,
    birthDate:
      profile.privacy.showBirthdayMode === 'hidden' ? null : profile.birthDate,
    socialLinks: safeSocials,
    ecosystemPresence: safeEcosystem,
  };
}

/**
 * Filters public directory profiles by search text and category.
 */
export function filterDirectoryProfiles(
  profiles: PublicProfile[],
  query: string,
  category: DirectoryCategory
): PublicProfile[] {
  const normalizedQuery = query.trim().toLowerCase().replace(/^@+/, '');

  return profiles.filter((p) => {
    if (p.visibility !== 'public' || !p.allowVerifiedPublicDirectory) {
      return false;
    }
    if (category !== 'all' && p.category !== category) {
      return false;
    }
    if (!normalizedQuery) return true;

    const haystack = [
      p.displayName,
      p.username,
      p.publicSlug,
      p.headline,
      p.headlineEn,
      p.bio,
      p.bioEn,
      p.location ?? '',
      ...p.ecosystemPresence.map((e) => e.serviceName),
      ...p.collections.map((c) => `${c.title} ${c.titleEn}`),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

/**
 * Formats follower / member numbers cleanly for Indonesian or English display.
 */
export function formatCompactCount(count: number, locale: Locale = 'id'): string {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount < 1000) {
    return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US').format(safeCount);
  }
  if (safeCount < 1_000_000) {
    const value = (safeCount / 1000).toFixed(safeCount >= 10_000 ? 0 : 1);
    const clean = value.replace(/\.0$/, '');
    return locale === 'id' ? `${clean.replace('.', ',')} rb` : `${clean}K`;
  }
  const value = (safeCount / 1_000_000).toFixed(1).replace(/\.0$/, '');
  return locale === 'id' ? `${value.replace('.', ',')} jt` : `${value}M`;
}

/**
 * Builds Schema.org ProfilePage + Person JSON-LD structured data.
 */
export function buildProfileJsonLd(profile: PublicProfile, baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const profileUrl = `${cleanBase}/@${profile.publicSlug}`;
  const sameAs = [
    ...(profile.websiteUrl ? [profile.websiteUrl] : []),
    ...profile.socialLinks.map((s) => s.url),
  ];

  const mainEntity: Record<string, unknown> = {
    '@type': profile.accountType === 'organization' ? 'Organization' : 'Person',
    name: profile.displayName,
    alternateName: `@${profile.publicSlug}`,
    url: profileUrl,
    description: profile.bio || profile.headline,
    interactionStatistic: [
      {
        '@type': 'InteractionCounter',
        interactionType: 'https://schema.org/FollowAction',
        userInteractionCount: profile.followersCount,
      },
    ],
  };

  if (profile.avatarUrl) {
    mainEntity.image = profile.avatarUrl.startsWith('http')
      ? profile.avatarUrl
      : `${cleanBase}${profile.avatarUrl}`;
  }
  if (profile.location) {
    mainEntity.homeLocation = {
      '@type': 'Place',
      name: profile.location,
    };
  }
  if (sameAs.length > 0) {
    mainEntity.sameAs = sameAs;
  }
  if (profile.collections.length > 0) {
    mainEntity.knowsAbout = profile.collections.map((c) => c.title);
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    name: `${profile.displayName} (@${profile.publicSlug}) · VZ Profile`,
    url: profileUrl,
    mainEntity,
  };
}

/**
 * Safely serializes JSON-LD to prevent </script> injection or HTML entity breaks.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Extracts crisp 2-letter initials for monogram avatars.
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VZ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
