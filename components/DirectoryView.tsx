'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  FolderKanban,
  Search,
  Users,
  X,
} from 'lucide-react';
import { usePreferences } from './PreferencesContext';
import { CoverArtwork, ProfileAvatar } from './VzLogo';
import { buildClientHeaders } from './ProfileCreatorModals';
import { CATEGORY_LABELS, UI_COPY } from '@/lib/i18n';
import { useStoredStringList } from '@/lib/use-client-storage';
import {
  filterDirectoryProfiles,
  formatCompactCount,
  normalizeHandle,
} from '@/lib/profile-utils';
import type {
  DirectoryCategory,
  DirectoryCommunityHighlight,
  PublicProfile,
} from '@/lib/types';

const CATEGORIES: DirectoryCategory[] = [
  'all',
  'creator',
  'technology',
  'culture',
  'education',
  'media',
];

const COMMUNITIES_STORAGE_KEY = 'vz_profile_joined_communities';

export function DirectoryView({
  profiles,
  communities,
}: {
  profiles: PublicProfile[];
  communities: DirectoryCommunityHighlight[];
}) {
  const router = useRouter();
  const { locale } = usePreferences();
  const t = UI_COPY[locale];

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<DirectoryCategory>('all');
  const [joinedCommunities, updateJoinedCommunities] = useStoredStringList(
    COMMUNITIES_STORAGE_KEY
  );
  const [activeCommunity, setActiveCommunity] =
    useState<DirectoryCommunityHighlight | null>(null);

  useEffect(() => {
    if (!activeCommunity) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCommunity(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCommunity]);

  const toggleCommunity = (id: string) => {
    updateJoinedCommunities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    void fetch('/api/v1/social/interact', {
      method: 'POST',
      headers: buildClientHeaders(true),
      keepalive: true,
      body: JSON.stringify({
        kind: 'community_join',
        targetId: id,
      }),
    }).catch(() => {
      // Keep optimistic state if offline
    });
  };

  const spotlight = profiles[0] ?? null;

  const filteredProfiles = useMemo(
    () => filterDirectoryProfiles(profiles, query, category),
    [profiles, query, category]
  );

  const featuredCollections = useMemo(() => {
    const items: Array<{
      collection: PublicProfile['collections'][number];
      author: PublicProfile;
    }> = [];
    for (const p of profiles) {
      if (p.collections[0]) {
        items.push({ collection: p.collections[0], author: p });
      }
      if (items.length >= 3) break;
    }
    return items;
  }, [profiles]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = query.trim();
    if (!raw) return;

    // If user typed an explicit @handle or an exact known handle, open profile directly
    const clean = normalizeHandle(raw);
    if (raw.startsWith('@') && clean) {
      router.push(`/@${clean}`);
      return;
    }
    if (clean) {
      const exactMatch = profiles.find(
        (p) => p.publicSlug.toLowerCase() === clean || p.username.toLowerCase() === clean
      );
      if (exactMatch) {
        router.push(`/@${exactMatch.publicSlug}`);
      }
    }
  };

  const directHandleCandidate = query.trim().startsWith('@')
    ? normalizeHandle(query.trim())
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* Split-Balance Editorial Hero */}
      <section className="py-10 sm:py-14">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-center lg:col-span-7"
          >
            <p className="text-sm font-medium text-[#0B57D0] dark:text-[#8AB4F8]">
              {t.heroKicker}
            </p>
            <h1 className="mt-3 max-w-2xl text-balance font-display text-[clamp(2rem,3.6vw,3.15rem)] font-bold leading-[1.12] tracking-tight text-[#1F1F1F] dark:text-[#E8EAED]">
              {t.heroTitle}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
              {t.heroSubtitle}
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center"
              role="search"
              aria-label="Cari profil publik VZ"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#444746] dark:text-[#A8B0BC]"
                  aria-hidden="true"
                />
                <label htmlFor="vz-directory-search" className="sr-only">
                  {t.searchPlaceholder}
                </label>
                <input
                  id="vz-directory-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="h-12 w-full rounded-xl border border-[#747775] bg-white pl-10 pr-4 text-sm text-[#1F1F1F] placeholder:text-[#444746]/80 transition-colors focus:border-[#0B57D0] focus:outline-none focus:ring-2 focus:ring-[#0B57D0]/20 dark:border-[#5E6470] dark:bg-[#1B1F27] dark:text-[#E8EAED] dark:placeholder:text-[#A8B0BC]/80 dark:focus:border-[#8AB4F8] dark:focus:ring-[#8AB4F8]/20"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0B57D0] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B57D0] whitespace-nowrap shrink-0 dark:bg-[#8AB4F8] dark:text-[#0B1320] dark:hover:bg-[#AECBFA]"
              >
                <span>{t.searchButton}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#444746] dark:text-[#A8B0BC]">
              <span>{t.openHandleHint}</span>
              {directHandleCandidate && (
                <Link
                  href={`/@${directHandleCandidate}`}
                  className="font-medium text-[#0B57D0] hover:underline dark:text-[#8AB4F8]"
                >
                  profile.vz.gay/@{directHandleCandidate} →
                </Link>
              )}
            </div>
          </motion.div>

          {/* Right Spotlight Profile Card */}
          {spotlight && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E0E2E0] bg-white dark:border-[#2E3440] dark:bg-[#1B1F27]">
                <CoverArtwork
                  coverUrl={spotlight.coverUrl}
                  alt={spotlight.displayName}
                  tone={spotlight.coverTone}
                  priority
                  className="h-40 w-full"
                />
                <div className="flex flex-1 flex-col px-6 pb-6">
                  <div className="-mt-10 flex items-end justify-between gap-3">
                    <ProfileAvatar
                      name={spotlight.displayName}
                      avatarUrl={spotlight.avatarUrl}
                      size="lg"
                      tone={spotlight.coverTone}
                    />
                    <span className="text-xs font-medium text-[#444746] dark:text-[#A8B0BC]">
                      {t.featuredLabel}
                    </span>
                  </div>

                  <div className="mt-3.5">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-lg font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        {spotlight.displayName}
                      </h2>
                      {spotlight.verified && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#0B57D0] dark:text-[#8AB4F8]"
                          aria-label={t.verifiedCreator}
                        />
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-[#444746] dark:text-[#A8B0BC]">
                      profile.vz.gay/@{spotlight.publicSlug}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#444746] line-clamp-2 dark:text-[#A8B0BC]">
                      {locale === 'id' ? spotlight.headline : spotlight.headlineEn}
                    </p>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-4 border-t border-[#E0E2E0] pt-4 text-xs text-[#444746] dark:border-[#2E3440] dark:text-[#A8B0BC]">
                    <div className="flex items-center gap-2 tabular-nums">
                      <span>
                        <strong className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          {formatCompactCount(spotlight.followersCount, locale)}
                        </strong>{' '}
                        {t.followersLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <strong className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          {spotlight.collections.length}
                        </strong>{' '}
                        {t.tabCollections}
                      </span>
                    </div>

                    <Link
                      href={`/@${spotlight.publicSlug}`}
                      className="inline-flex items-center gap-1 font-medium text-[#0B57D0] hover:underline whitespace-nowrap dark:text-[#8AB4F8]"
                    >
                      <span>{t.viewProfile}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            </motion.div>
          )}
        </div>
      </section>

      {/* Public Profile Directory */}
      <section aria-labelledby="directory-heading" className="border-t border-[#E0E2E0] py-10 dark:border-[#2E3440]">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2
              id="directory-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E8EAED]"
            >
              {t.directoryHeading}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
              {t.directorySub}
            </p>
          </div>
          <p className="text-xs font-medium text-[#444746] tabular-nums dark:text-[#A8B0BC]">
            {t.showingProfiles(filteredProfiles.length)}
          </p>
        </div>

        {/* Category Filter Segmented Bar */}
        <div
          role="tablist"
          aria-label="Filter kategori profil"
          className="mt-6 flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F0F4F9] p-1.5 dark:bg-[#252A34]"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`h-9 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#1B1F27] dark:text-[#E8EAED]'
                    : 'text-[#444746] hover:text-[#1F1F1F] dark:text-[#A8B0BC] dark:hover:text-[#E8EAED]'
                }`}
              >
                {CATEGORY_LABELS[cat][locale]}
              </button>
            );
          })}
        </div>

        {/* 3-Column Directory Grid */}
        {filteredProfiles.length > 0 ? (
          <div
            data-testid="directory-profile-grid"
            className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredProfiles.map((profile, idx) => {
              const bioText = locale === 'id' ? profile.bio : profile.bioEn;
              const headlineText =
                locale === 'id' ? profile.headline : profile.headlineEn;
              return (
                <article
                  key={profile.publicSlug}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E0E2E0] bg-white transition-colors hover:border-[#0B57D0]/50 dark:border-[#2E3440] dark:bg-[#1B1F27] dark:hover:border-[#8AB4F8]/50"
                >
                  <CoverArtwork
                    coverUrl={profile.coverUrl}
                    alt={profile.displayName}
                    tone={profile.coverTone}
                    priority={idx === 0}
                    className="h-24 w-full"
                  />

                  <div className="flex flex-1 flex-col px-5 pb-5">
                    <div className="-mt-7 flex items-end justify-between gap-2">
                      <ProfileAvatar
                        name={profile.displayName}
                        avatarUrl={profile.avatarUrl}
                        size="md"
                        tone={profile.coverTone}
                      />
                      <span className="text-xs text-[#444746] dark:text-[#A8B0BC]">
                        {CATEGORY_LABELS[profile.category][locale]}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/@${profile.publicSlug}`}
                          className="font-display text-base font-semibold text-[#1F1F1F] transition-colors group-hover:text-[#0B57D0] dark:text-[#E8EAED] dark:group-hover:text-[#8AB4F8]"
                        >
                          {profile.displayName}
                        </Link>
                        {profile.verified && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#0B57D0] dark:text-[#8AB4F8]"
                            aria-label={t.verifiedCreator}
                          />
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#444746] dark:text-[#A8B0BC]">
                        <span className="font-mono">@{profile.publicSlug}</span>
                        {profile.location && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{profile.location}</span>
                          </>
                        )}
                      </div>

                      <p className="mt-2.5 text-sm leading-relaxed text-[#444746] line-clamp-2 dark:text-[#A8B0BC]">
                        {bioText || headlineText}
                      </p>
                    </div>

                    {/* Ecosystem services as quiet unboxed text (no pills) */}
                    {profile.ecosystemPresence.length > 0 && (
                      <p className="mt-3 text-xs text-[#444746] truncate dark:text-[#A8B0BC]">
                        {profile.ecosystemPresence.map((e) => e.serviceName).join(' · ')}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#E0E2E0] pt-3.5 text-xs text-[#444746] dark:border-[#2E3440] dark:text-[#A8B0BC]">
                      <div className="flex items-center gap-2 tabular-nums">
                        <span>
                          <strong className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                            {formatCompactCount(profile.followersCount, locale)}
                          </strong>{' '}
                          {t.followersLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {profile.posts.length} {t.postsLabel}
                        </span>
                      </div>
                      <Link
                        href={`/@${profile.publicSlug}`}
                        className="inline-flex items-center gap-1 font-medium text-[#0B57D0] hover:underline whitespace-nowrap dark:text-[#8AB4F8]"
                      >
                        <span>{t.viewProfile}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-[#E0E2E0] bg-white p-10 text-center dark:border-[#2E3440] dark:bg-[#1B1F27]">
            <Compass
              className="mx-auto h-8 w-8 text-[#444746] dark:text-[#A8B0BC]"
              aria-hidden="true"
            />
            <h3 className="mt-3 font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
              {t.noResultsTitle}
            </h3>
            <p className="mt-1 text-sm text-[#444746] dark:text-[#A8B0BC]">
              {t.noResultsSub}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
                className="h-10 rounded-lg border border-[#747775] px-4 text-sm font-medium text-[#1F1F1F] transition-colors hover:bg-[#F0F4F9] dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
              >
                {t.resetSearch}
              </button>
              {directHandleCandidate && (
                <Link
                  href={`/@${directHandleCandidate}`}
                  className="inline-flex h-10 items-center rounded-lg bg-[#0B57D0] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] dark:bg-[#8AB4F8] dark:text-[#0B1320]"
                >
                  Buka @{directHandleCandidate}
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Featured Collections (Classic Google+ Signature Section) */}
      <section
        id="koleksi"
        aria-labelledby="collections-heading"
        className="border-t border-[#E0E2E0] py-10 dark:border-[#2E3440]"
      >
        <div className="flex flex-col gap-1.5">
          <h2
            id="collections-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E8EAED]"
          >
            {t.collectionsHeading}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
            {t.collectionsSub}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {featuredCollections.map(({ collection, author }) => (
            <Link
              key={collection.id}
              href={`/@${author.publicSlug}?tab=posts&collection=${encodeURIComponent(collection.id)}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E0E2E0] bg-white transition-colors hover:border-[#0B57D0]/50 dark:border-[#2E3440] dark:bg-[#1B1F27] dark:hover:border-[#8AB4F8]/50"
            >
              <CoverArtwork
                coverUrl={collection.coverImage}
                alt={locale === 'id' ? collection.title : collection.titleEn}
                tone={collection.accentTone}
                className="h-36 w-full"
              />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-1.5 text-xs text-[#444746] dark:text-[#A8B0BC]">
                  <FolderKanban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{CATEGORY_LABELS[collection.category][locale]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {collection.postCount} {t.postsLabel}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-[#1F1F1F] transition-colors group-hover:text-[#0B57D0] dark:text-[#E8EAED] dark:group-hover:text-[#8AB4F8]">
                  {locale === 'id' ? collection.title : collection.titleEn}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#444746] line-clamp-2 dark:text-[#A8B0BC]">
                  {locale === 'id' ? collection.description : collection.descriptionEn}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#E0E2E0] pt-4 text-xs text-[#444746] dark:border-[#2E3440] dark:text-[#A8B0BC]">
                  <span className="truncate font-medium text-[#1F1F1F] dark:text-[#E8EAED]">
                    {author.displayName}
                  </span>
                  <span className="tabular-nums shrink-0">
                    {formatCompactCount(collection.followersCount, locale)} {t.followersLabel}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Public Communities (Classic Google+ Communities) */}
      <section
        id="komunitas"
        aria-labelledby="communities-heading"
        className="border-t border-[#E0E2E0] py-10 dark:border-[#2E3440]"
      >
        <div className="flex flex-col gap-1.5">
          <h2
            id="communities-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E8EAED]"
          >
            {t.communitiesHeading}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
            {t.communitiesSub}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {communities.map((comm) => {
            const isJoined = joinedCommunities.includes(comm.id);
            const displayMembers = comm.membersCount + (isJoined ? 1 : 0);
            return (
              <article
                key={comm.id}
                className="flex flex-col rounded-2xl border border-[#E0E2E0] bg-white p-6 dark:border-[#2E3440] dark:bg-[#1B1F27]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#444746] dark:text-[#A8B0BC]">
                      {CATEGORY_LABELS[comm.category][locale]} ·{' '}
                      <span className="tabular-nums">
                        {formatCompactCount(displayMembers, locale)} {t.membersLabel}
                      </span>{' '}
                      ·{' '}
                      <span className="tabular-nums">
                        {comm.activeThreads} {t.threadsWeek}
                      </span>
                    </p>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                      {locale === 'id' ? comm.name : comm.nameEn}
                    </h3>
                  </div>
                  <Users
                    className="h-5 w-5 shrink-0 text-[#444746] dark:text-[#A8B0BC]"
                    aria-hidden="true"
                  />
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                  {locale === 'id' ? comm.description : comm.descriptionEn}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E0E2E0] pt-4 dark:border-[#2E3440]">
                  <button
                    type="button"
                    onClick={() => setActiveCommunity(comm)}
                    className="inline-flex h-9 items-center gap-1.5 text-xs font-medium text-[#0B57D0] hover:underline whitespace-nowrap dark:text-[#8AB4F8]"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.previewDiscussion}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleCommunity(comm.id)}
                    aria-pressed={isJoined}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                      isJoined
                        ? 'bg-[#D3E3FD] text-[#0842A0] dark:bg-[#004A77] dark:text-[#D3E3FD]'
                        : 'border border-[#747775] text-[#1F1F1F] hover:bg-[#F0F4F9] dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]'
                    }`}
                  >
                    {isJoined && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{isJoined ? t.joinedCommunity : t.joinCommunity}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Community Highlight Modal */}
      {activeCommunity && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="community-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setActiveCommunity(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#E0E2E0] bg-white p-6 shadow-xl dark:border-[#2E3440] dark:bg-[#1B1F27]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#444746] dark:text-[#A8B0BC]">
                  {CATEGORY_LABELS[activeCommunity.category][locale]} ·{' '}
                  {formatCompactCount(activeCommunity.membersCount, locale)} {t.membersLabel}
                </p>
                <h3
                  id="community-modal-title"
                  className="mt-1 font-display text-xl font-bold text-[#1F1F1F] dark:text-[#E8EAED]"
                >
                  {locale === 'id' ? activeCommunity.name : activeCommunity.nameEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCommunity(null)}
                aria-label={t.close}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#444746] transition-colors hover:bg-[#F0F4F9] dark:text-[#A8B0BC] dark:hover:bg-[#252A34]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-[#F0F4F9] p-4 dark:bg-[#252A34]">
              <p className="text-xs font-medium text-[#0B57D0] dark:text-[#8AB4F8]">
                {t.communityModalFeatured}
              </p>
              <p className="mt-1.5 font-display text-sm font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                {locale === 'id'
                  ? activeCommunity.featuredTopic
                  : activeCommunity.featuredTopicEn}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                {locale === 'id'
                  ? activeCommunity.samplePost
                  : activeCommunity.samplePostEn}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#444746] dark:text-[#A8B0BC]">
                <span>{t.communityModalModerator}: </span>
                <Link
                  href={`/@${activeCommunity.moderatorHandle}`}
                  className="font-medium text-[#0B57D0] hover:underline dark:text-[#8AB4F8]"
                >
                  {activeCommunity.moderatorName}
                </Link>
              </div>
              <button
                type="button"
                onClick={() => toggleCommunity(activeCommunity.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0B57D0] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] dark:bg-[#8AB4F8] dark:text-[#0B1320]"
              >
                {joinedCommunities.includes(activeCommunity.id)
                  ? t.joinedCommunity
                  : t.joinCommunity}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
