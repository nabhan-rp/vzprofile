import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPrivacyFilter,
  buildProfileJsonLd,
  filterDirectoryProfiles,
  formatBirthDateByPrivacy,
  formatCompactCount,
  normalizeHandle,
  safeJsonLdStringify,
  sanitizeExternalUrl,
} from './profile-utils';
import {
  getIndexableProfiles,
  getPublicDirectoryProfiles,
  lookupPublicProfile,
  mapVzDashboardPayload,
  resolveDashboardAvatarUrl,
} from './profile-service';
import { SEED_PROFILES } from './seed-profiles';

test('normalizeHandle accepts plain, @-prefixed, and URL-encoded handles', () => {
  assert.equal(normalizeHandle('nabhan'), 'nabhan');
  assert.equal(normalizeHandle('@nabhan'), 'nabhan');
  assert.equal(normalizeHandle('%40Nabhan'), 'nabhan');
  assert.equal(normalizeHandle('  @kirana_01  '), 'kirana_01');
});

test('normalizeHandle rejects unsafe, empty, or malformed handles', () => {
  assert.equal(normalizeHandle(''), null);
  assert.equal(normalizeHandle('a'), null);
  assert.equal(normalizeHandle('../etc/passwd'), null);
  assert.equal(normalizeHandle('bad..slug'), null);
  assert.equal(normalizeHandle('<script>alert(1)</script>'), null);
  assert.equal(normalizeHandle('user name with spaces'), null);
});

test('sanitizeExternalUrl allows http/https and blocks javascript/data schemes', () => {
  assert.equal(sanitizeExternalUrl('https://www.vz.gay/path'), 'https://www.vz.gay/path');
  assert.equal(sanitizeExternalUrl('http://example.com'), 'http://example.com/');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<script>x</script>'), null);
  assert.equal(sanitizeExternalUrl('not-a-url'), null);
});

test('applyPrivacyFilter strips hidden fields and unsafe social URLs', () => {
  const base = structuredClone(SEED_PROFILES[0]);
  base.privacy = {
    showAvatar: false,
    showBio: false,
    showLocation: false,
    showWebsite: false,
    showSocialLinks: true,
    showEcosystemBadges: false,
    showVzMail: false,
    showBirthdayMode: 'hidden',
  };
  base.socialLinks = [
    { id: 'ok', platform: 'Web', label: 'Good', url: 'https://nabhanrp.me' },
    { id: 'xss', platform: 'Bad', label: 'Bad', url: 'javascript:alert(1)' },
  ];

  const filtered = applyPrivacyFilter(base);
  assert.equal(filtered.avatarUrl, null);
  assert.equal(filtered.bio, '');
  assert.equal(filtered.location, null);
  assert.equal(filtered.websiteUrl, null);
  assert.equal(filtered.vzMail, null);
  assert.equal(filtered.birthDate, null);
  assert.equal(filtered.ecosystemPresence.length, 0);
  assert.equal(filtered.socialLinks.length, 1);
  assert.equal(filtered.socialLinks[0].url, 'https://nabhanrp.me/');
});

test('formatBirthDateByPrivacy honors hidden, day_month, and full modes', () => {
  assert.equal(formatBirthDateByPrivacy('2001-08-17', 'hidden', 'id'), null);
  const dayMonth = formatBirthDateByPrivacy('2001-08-17', 'day_month', 'en');
  assert.ok(dayMonth && dayMonth.includes('August') && !dayMonth.includes('2001'));
  const full = formatBirthDateByPrivacy('2001-08-17', 'full', 'en');
  assert.ok(full && full.includes('2001'));
});

test('lookupPublicProfile handles public, retired tombstone, private, and missing profiles', async () => {
  const ok = await lookupPublicProfile('@nabhan');
  assert.equal(ok.status, 'ok');
  if (ok.status === 'ok') {
    assert.equal(ok.profile.publicSlug, 'nabhan');
  }

  const retired = await lookupPublicProfile('@nabhan-lama');
  assert.equal(retired.status, 'retired');
  if (retired.status === 'retired') {
    assert.equal(retired.replacedBySlug, 'nabhan');
  }

  const priv = await lookupPublicProfile('rahasia');
  assert.equal(priv.status, 'private');

  const missing = await lookupPublicProfile('belum-terdaftar-999');
  assert.equal(missing.status, 'not_found');
});

test('directory and sitemap exclude private and unlisted profiles', () => {
  const dir = getPublicDirectoryProfiles();
  assert.ok(dir.length >= 5);
  assert.equal(dir.some((p) => p.publicSlug === 'rahasia'), false);
  assert.equal(dir.some((p) => p.publicSlug === 'arsip-studi'), false);

  const indexable = getIndexableProfiles();
  assert.equal(indexable.some((p) => !p.allowSearchIndexing), false);
});

test('filterDirectoryProfiles filters by category and search keyword', () => {
  const dir = getPublicDirectoryProfiles();
  const tech = filterDirectoryProfiles(dir, '', 'technology');
  assert.ok(tech.length >= 1);
  assert.ok(tech.every((p) => p.category === 'technology'));

  const kirana = filterDirectoryProfiles(dir, '@kirana', 'all');
  assert.equal(kirana.length, 1);
  assert.equal(kirana[0].publicSlug, 'kirana');
});

test('buildProfileJsonLd and safeJsonLdStringify escape script breakout sequences', () => {
  const sample = structuredClone(SEED_PROFILES[0]);
  sample.bio = 'Hello </script><script>alert(1)</script>';
  const ld = buildProfileJsonLd(sample, 'https://profile.vz.gay');
  const serialized = safeJsonLdStringify(ld);
  assert.equal(serialized.includes('</script>'), false);
  assert.ok(serialized.includes('\\u003c/script\\u003e'));
});

test('formatCompactCount formats counts cleanly in ID and EN', () => {
  assert.equal(formatCompactCount(840, 'id'), '840');
  assert.equal(formatCompactCount(1842, 'id'), '1,8 rb');
  assert.equal(formatCompactCount(1842, 'en'), '1.8K');
});

test('resolveDashboardAvatarUrl rewrites vzdashboard.internal origin to public myaccount.vz.gay or local /api/avatar when AVATARS_R2 is bound', () => {
  assert.equal(
    resolveDashboardAvatarUrl(
      'https://vzdashboard.internal/api/avatar/sub-1/avatar.webp',
      'https://myaccount.vz.gay',
      false
    ),
    'https://myaccount.vz.gay/api/avatar/sub-1/avatar.webp'
  );
  assert.equal(
    resolveDashboardAvatarUrl('/api/avatar/sub-2/pic.png', 'https://myaccount.vz.gay', false),
    'https://myaccount.vz.gay/api/avatar/sub-2/pic.png'
  );
  assert.equal(
    resolveDashboardAvatarUrl(
      'https://vzdashboard.internal/api/avatar/sub-1/avatar.webp',
      'https://myaccount.vz.gay',
      true
    ),
    '/api/avatar/sub-1/avatar.webp'
  );
  assert.equal(
    resolveDashboardAvatarUrl(
      'https://myaccount.vz.gay/api/avatar/sub-3/photo.jpg',
      'https://myaccount.vz.gay',
      true
    ),
    '/api/avatar/sub-3/photo.jpg'
  );
  assert.equal(
    resolveDashboardAvatarUrl('/api/avatar/sub-2/pic.png', 'https://myaccount.vz.gay', true),
    '/api/avatar/sub-2/pic.png'
  );
  assert.equal(resolveDashboardAvatarUrl('javascript:alert(1)'), null);
});

test('mapVzDashboardPayload honors all privacy flags, searchEngineIndexed, 410 tombstone, and 404 private', () => {
  const retired = mapVzDashboardPayload(
    410,
    { ok: false, error: 'SLUG_RETIRED', replacedBySlug: 'nabhan-baru' },
    'nabhan-lama'
  );
  assert.equal(retired.status, 'retired');
  if (retired.status === 'retired') {
    assert.equal(retired.replacedBySlug, 'nabhan-baru');
  }

  const priv = mapVzDashboardPayload(
    200,
    {
      ok: true,
      profile: {
        publicSlug: 'secret',
        username: 'secret',
        displayName: 'Hidden Person',
        isPublic: false,
      },
    },
    'secret'
  );
  assert.equal(priv.status, 'private');

  const ok = mapVzDashboardPayload(
    200,
    {
      ok: true,
      profile: {
        publicSlug: 'rina',
        username: 'rina',
        displayName: 'Rina Kusuma',
        pronouns: 'she/her',
        bio: 'Hidden bio',
        location: 'Bandung',
        websiteUrl: 'https://rina.example.com',
        email: 'rina@imy.li',
        avatarUrl: 'https://vzdashboard.internal/api/avatar/u1/av.jpg',
        isPublic: true,
        searchEngineIndexed: false,
        showBio: false,
        showPronouns: false,
        showLocation: true,
        showWebsite: false,
        showEmail: false,
        showSocials: false,
        showVerifiedBadges: false,
        socials: [{ platform: 'Web', url: 'https://rina.example.com' }],
      },
    },
    'rina'
  );
  assert.equal(ok.status, 'ok');
  if (ok.status === 'ok') {
    assert.equal(ok.profile.allowSearchIndexing, false);
    assert.equal(ok.profile.bio, '');
    assert.equal(ok.profile.pronouns, null);
    assert.equal(ok.profile.location, 'Bandung');
    assert.equal(ok.profile.websiteUrl, null);
    assert.equal(ok.profile.vzMail, null);
    assert.equal(ok.profile.socialLinks.length, 0);
    assert.equal(ok.profile.verified, false);
    assert.equal(
      ok.profile.avatarUrl,
      'https://myaccount.vz.gay/api/avatar/u1/av.jpg'
    );
  }

  const localEdge = mapVzDashboardPayload(
    200,
    {
      ok: true,
      profile: {
        publicSlug: 'rina',
        username: 'rina',
        displayName: 'Rina Kusuma',
        avatarUrl: 'https://vzdashboard.internal/api/avatar/u1/av.webp',
        isPublic: true,
      },
    },
    'rina',
    'https://myaccount.vz.gay',
    true
  );
  assert.equal(localEdge.status, 'ok');
  if (localEdge.status === 'ok') {
    assert.equal(localEdge.profile.avatarUrl, '/api/avatar/u1/av.webp');
  }
});
