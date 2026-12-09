'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderKanban,
  FolderPlus,
  Globe,
  Link2,
  Mail,
  MapPin,
  MessageSquare,
  PenSquare,
  Repeat2,
  Share2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { usePreferences } from './PreferencesContext';
import { CoverArtwork, ProfileAvatar } from './VzLogo';
import {
  buildClientHeaders,
  CoverPhotoModal,
  NewCollectionModal,
  NewPostModal,
} from './ProfileCreatorModals';
import { CATEGORY_LABELS, UI_COPY, VZ_LINKS } from '@/lib/i18n';
import { useStoredStringList } from '@/lib/use-client-storage';
import {
  formatBirthDateByPrivacy,
  formatCompactCount,
} from '@/lib/profile-utils';
import type { PublicProfile } from '@/lib/types';

type ProfileTab = 'posts' | 'collections' | 'communities' | 'about';

const FOLLOWED_PROFILES_KEY = 'vz_profile_followed_users';
const PLUS_ONE_POSTS_KEY = 'vz_profile_plus_ones';
const FOLLOWED_COLLECTIONS_KEY = 'vz_profile_followed_collections';

export function ProfileView({
  profile,
  canonicalUrl,
  initialTab = 'posts',
  initialCollectionId = null,
}: {
  profile: PublicProfile;
  canonicalUrl: string;
  initialTab?: ProfileTab;
  initialCollectionId?: string | null;
}) {
  const { locale } = usePreferences();
  const t = UI_COPY[locale];

  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(
    initialCollectionId
  );

  const [coverUrl, setCoverUrl] = useState<string | null>(profile.coverUrl);
  const [posts, setPosts] = useState(profile.posts);
  const [collections, setCollections] = useState(profile.collections);

  const [followedUsers, updateFollowedUsers] = useStoredStringList(
    FOLLOWED_PROFILES_KEY
  );
  const [plusOnedPosts, updatePlusOnedPosts] =
    useStoredStringList(PLUS_ONE_POSTS_KEY);
  const [followedCollections, updateFollowedCollections] = useStoredStringList(
    FOLLOWED_COLLECTIONS_KEY
  );

  const isFollowing = followedUsers.includes(profile.publicSlug);

  const [shareOpen, setShareOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [newPostModalOpen, setNewPostModalOpen] = useState(false);
  const [newCollectionModalOpen, setNewCollectionModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    alt: string;
    caption?: string;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShareOpen(false);
        setCoverModalOpen(false);
        setNewPostModalOpen(false);
        setNewCollectionModalOpen(false);
        setLightboxImage(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const syncInteraction = (
    kind: 'post_plus_one' | 'profile_follow' | 'collection_follow',
    targetId: string
  ) => {
    void fetch('/api/v1/social/interact', {
      method: 'POST',
      headers: buildClientHeaders(true),
      keepalive: true,
      body: JSON.stringify({
        kind,
        targetId,
        ownerSlug: profile.publicSlug,
      }),
    }).catch(() => {
      // Keep optimistic state if offline
    });
  };

  const toggleFollow = () => {
    updateFollowedUsers((prev) =>
      prev.includes(profile.publicSlug)
        ? prev.filter((slug) => slug !== profile.publicSlug)
        : Array.from(new Set([...prev, profile.publicSlug]))
    );
    syncInteraction('profile_follow', profile.publicSlug);
  };

  const togglePlusOne = (postId: string) => {
    updatePlusOnedPosts((prev) =>
      prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId]
    );
    syncInteraction('post_plus_one', postId);
  };

  const toggleCollectionFollow = (collectionId: string) => {
    updateFollowedCollections((prev) =>
      prev.includes(collectionId)
        ? prev.filter((id) => id !== collectionId)
        : [...prev, collectionId]
    );
    syncInteraction('collection_follow', collectionId);
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      // Fallback copy unavailable
    }
  };

  const visiblePosts = useMemo(() => {
    if (!selectedCollectionId) return posts;
    return posts.filter((post) => post.collectionId === selectedCollectionId);
  }, [posts, selectedCollectionId]);

  const activeCollection = useMemo(() => {
    if (!selectedCollectionId) return null;
    return collections.find((c) => c.id === selectedCollectionId) ?? null;
  }, [collections, selectedCollectionId]);

  const displayFollowers = profile.followersCount + (isFollowing ? 1 : 0);
  const headline = locale === 'id' ? profile.headline : profile.headlineEn;
  const bio = locale === 'id' ? profile.bio : profile.bioEn;
  const story = locale === 'id' ? profile.story : profile.storyEn;
  const formattedBirthday = formatBirthDateByPrivacy(
    profile.birthDate,
    profile.privacy.showBirthdayMode,
    locale
  );

  const tabs: Array<{ id: ProfileTab; label: string; count?: number }> = [
    { id: 'posts', label: t.tabPosts, count: posts.length },
    { id: 'collections', label: t.tabCollections, count: collections.length },
    { id: 'communities', label: t.tabCommunities, count: profile.communities.length },
    { id: 'about', label: t.tabAbout },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {/* Subtle Breadcrumb Back */}
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#444746] transition-colors hover:text-[#0B57D0] dark:text-[#A8B0BC] dark:hover:text-[#8AB4F8]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.backToDirectory}</span>
        </Link>
      </div>

      {/* Unlisted privacy notice (only when unlisted) */}
      {profile.visibility === 'unlisted' && (
        <div className="mb-4 rounded-xl border border-[#E0E2E0] bg-[#F0F4F9] px-4 py-3 text-xs text-[#444746] dark:border-[#2E3440] dark:bg-[#252A34] dark:text-[#A8B0BC]">
          {t.unlistedNotice}
        </div>
      )}

      {/* Classic Google+ Reimagined Profile Card Header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="overflow-hidden rounded-2xl border border-[#E0E2E0] bg-white dark:border-[#2E3440] dark:bg-[#1B1F27]"
      >
        <div className="relative">
          <CoverArtwork
            coverUrl={coverUrl}
            alt={`${profile.displayName} cover`}
            tone={profile.coverTone}
            priority
            className="h-48 w-full sm:h-64 lg:h-72"
          />
          <button
            type="button"
            onClick={() => setCoverModalOpen(true)}
            className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-black/60 px-3 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:bottom-4 sm:right-4"
          >
            <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{locale === 'id' ? 'Ubah Sampul' : 'Change Cover'}</span>
          </button>
        </div>

        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
            <ProfileAvatar
              name={profile.displayName}
              avatarUrl={profile.avatarUrl}
              size="xl"
              tone={profile.coverTone}
              className="ring-4 ring-white dark:ring-[#1B1F27]"
            />

            {/* Primary Profile Action Row */}
            <div className="flex flex-wrap items-center gap-2.5 sm:pb-1">
              <button
                type="button"
                onClick={toggleFollow}
                aria-pressed={isFollowing}
                className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                  isFollowing
                    ? 'bg-[#D3E3FD] text-[#0842A0] hover:bg-[#C2D8FB] dark:bg-[#004A77] dark:text-[#D3E3FD] dark:hover:bg-[#005B94]'
                    : 'bg-[#0B57D0] text-white hover:bg-[#0842A0] dark:bg-[#8AB4F8] dark:text-[#0B1320] dark:hover:bg-[#AECBFA]'
                }`}
              >
                {isFollowing ? (
                  <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{isFollowing ? t.followingBtn : t.followBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#747775] px-4 text-sm font-medium text-[#1F1F1F] transition-colors hover:bg-[#F0F4F9] whitespace-nowrap dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
              >
                <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.shareBtn}</span>
              </button>

              <a
                href={VZ_LINKS.editProfile}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E0E2E0] px-3.5 text-sm font-medium text-[#444746] transition-colors hover:bg-[#F0F4F9] hover:text-[#1F1F1F] whitespace-nowrap dark:border-[#2E3440] dark:text-[#A8B0BC] dark:hover:bg-[#252A34] dark:hover:text-[#E8EAED]"
              >
                <span>{t.editProfileBtn}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Identity Block */}
          <div className="mt-5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#1F1F1F] sm:text-3xl dark:text-[#E8EAED]">
                {profile.displayName}
              </h1>
              {profile.verified && (
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-[#0B57D0] dark:text-[#8AB4F8]"
                  aria-label={t.verifiedCreator}
                />
              )}
            </div>

            {/* Clean Unboxed Metadata Line (Zero Pills) */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#444746] dark:text-[#A8B0BC]">
              <span className="font-mono text-[13px] text-[#1F1F1F] dark:text-[#E8EAED]">
                @{profile.publicSlug}
              </span>
              {profile.pronouns && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.pronouns}</span>
                </>
              )}
              {profile.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.location}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {t.joinedLabel} {profile.joinedYear}
              </span>
            </div>

            {headline && (
              <p className="mt-3 text-base font-medium text-[#1F1F1F] dark:text-[#E8EAED]">
                {headline}
              </p>
            )}

            {bio && (
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                {bio}
              </p>
            )}

            {/* Quantitative Stats Row (Tabular Figures, Unboxed) */}
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#E0E2E0] pt-4 text-sm text-[#444746] tabular-nums dark:border-[#2E3440] dark:text-[#A8B0BC]">
              <span>
                <strong
                  data-testid="profile-follower-count"
                  className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]"
                >
                  {formatCompactCount(displayFollowers, locale)}
                </strong>{' '}
                {t.followersLabel}
              </span>
              <span>
                <strong className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                  {formatCompactCount(profile.followingCount, locale)}
                </strong>{' '}
                {t.followingLabel}
              </span>
              {profile.websiteUrl && (
                <a
                  href={profile.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#0B57D0] hover:underline dark:text-[#8AB4F8]"
                >
                  <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{profile.websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Classic Google+ Profile Tabs */}
        <div
          role="tablist"
          aria-label="Bagian profil"
          className="flex overflow-x-auto border-t border-[#E0E2E0] px-4 sm:px-8 dark:border-[#2E3440]"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex h-12 items-center gap-1.5 px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selected
                    ? 'text-[#0B57D0] dark:text-[#8AB4F8]'
                    : 'text-[#444746] hover:text-[#1F1F1F] dark:text-[#A8B0BC] dark:hover:text-[#E8EAED]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="text-xs opacity-75 tabular-nums">{tab.count}</span>
                )}
                {selected && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#0B57D0] dark:bg-[#8AB4F8]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Active Tab Panels */}
      <div className="mt-6">
        {/* TAB 1: POSTS (Google+ Stream Cards with +1 Mechanic) */}
        {activeTab === 'posts' && (
          <section
            id="panel-posts"
            role="tabpanel"
            aria-labelledby="tab-posts"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              {activeCollection ? (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E0E2E0] bg-white px-4 py-2 text-sm dark:border-[#2E3440] dark:bg-[#1B1F27]">
                  <span className="text-[#444746] dark:text-[#A8B0BC]">
                    {t.showingCollectionFilter}{' '}
                    <strong className="font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                      {locale === 'id'
                        ? activeCollection.title
                        : activeCollection.titleEn}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCollectionId(null)}
                    className="text-xs font-medium text-[#0B57D0] hover:underline dark:text-[#8AB4F8]"
                  >
                    {t.clearFilter}
                  </button>
                </div>
              ) : (
                <p className="text-xs font-medium text-[#444746] tabular-nums dark:text-[#A8B0BC]">
                  {visiblePosts.length} {t.postsLabel}
                </p>
              )}

              <button
                type="button"
                onClick={() => setNewPostModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#747775] bg-white px-3.5 text-xs font-medium text-[#1F1F1F] transition-colors hover:bg-[#F0F4F9] whitespace-nowrap dark:border-[#5E6470] dark:bg-[#1B1F27] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
              >
                <PenSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{locale === 'id' ? 'Tulis Postingan' : 'New Post'}</span>
              </button>
            </div>

            {visiblePosts.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {visiblePosts.map((post) => {
                  const isPlusOned = plusOnedPosts.includes(post.id);
                  const plusCount = post.plusOnes + (isPlusOned ? 1 : 0);
                  const titleText = locale === 'id' ? post.title : post.titleEn;
                  const bodyText = locale === 'id' ? post.content : post.contentEn;
                  const collectionLabel =
                    locale === 'id' ? post.collectionTitle : post.collectionTitleEn;

                  return (
                    <article
                      key={post.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#E0E2E0] bg-white dark:border-[#2E3440] dark:bg-[#1B1F27]"
                    >
                      <div className="p-5 sm:p-6">
                        {/* Author & Collection Attribution (Unboxed) */}
                        <div className="flex items-center gap-3">
                          <ProfileAvatar
                            name={profile.displayName}
                            avatarUrl={profile.avatarUrl}
                            size="sm"
                            tone={profile.coverTone}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                              {profile.displayName}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#444746] dark:text-[#A8B0BC]">
                              <button
                                type="button"
                                onClick={() => setSelectedCollectionId(post.collectionId)}
                                className="hover:text-[#0B57D0] hover:underline dark:hover:text-[#8AB4F8]"
                              >
                                {t.inCollection} {collectionLabel}
                              </button>
                              <span aria-hidden="true">·</span>
                              <time dateTime={post.publishedAt}>
                                {locale === 'id'
                                  ? post.relativeTimeId
                                  : post.relativeTimeEn}
                              </time>
                              {post.pinned && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-[#0B57D0] dark:text-[#8AB4F8]">
                                    {t.pinnedPost}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {titleText && (
                          <h2 className="mt-4 font-display text-lg font-semibold leading-snug text-[#1F1F1F] dark:text-[#E8EAED]">
                            {titleText}
                          </h2>
                        )}

                        <p className="mt-2.5 text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                          {bodyText}
                        </p>
                      </div>

                      {post.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: post.imageUrl!,
                              alt: post.imageAlt || titleText || profile.displayName,
                              caption: titleText,
                            })
                          }
                          aria-label={`Perbesar gambar: ${post.imageAlt || titleText || profile.displayName}`}
                          className="relative aspect-[16/9] w-full overflow-hidden bg-[#F0F4F9] text-left focus-visible:outline-2 focus-visible:outline-[#0B57D0] dark:bg-[#252A34]"
                        >
                          {post.imageUrl.startsWith('/api/') ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={post.imageUrl}
                              alt={post.imageAlt || titleText || profile.displayName}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                            />
                          ) : (
                            <Image
                              src={post.imageUrl}
                              alt={post.imageAlt || titleText || profile.displayName}
                              fill
                              priority={Boolean(post.pinned)}
                              sizes="(max-width: 768px) 100vw, 50vw"
                              referrerPolicy="no-referrer"
                              className="object-cover transition-transform duration-300 hover:scale-[1.02]"
                            />
                          )}
                        </button>
                      )}

                      {/* Google+ Classic +1 Action Bar */}
                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#E0E2E0] px-5 py-3.5 text-xs text-[#444746] dark:border-[#2E3440] dark:text-[#A8B0BC]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => togglePlusOne(post.id)}
                            aria-pressed={isPlusOned}
                            aria-label={`Beri +1 untuk kiriman ${titleText || post.id}`}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 font-semibold transition-colors tabular-nums ${
                              isPlusOned
                                ? 'bg-[#FCE8E6] text-[#C5221F] dark:bg-[#3C1E1E] dark:text-[#F28B82]'
                                : 'bg-[#F0F4F9] text-[#1F1F1F] hover:bg-[#E0E2E0] dark:bg-[#252A34] dark:text-[#E8EAED] dark:hover:bg-[#2E3440]'
                            }`}
                          >
                            <span>+1</span>
                            <span>{plusCount}</span>
                          </button>

                          <span className="inline-flex items-center gap-1 px-2 tabular-nums">
                            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{post.commentsCount}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 tabular-nums">
                            <Repeat2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{post.resharesCount}</span>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy(`${canonicalUrl}#${post.id}`, post.id)}
                          aria-label={`Salin tautan kiriman ${titleText || post.id}`}
                          className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 font-medium transition-colors hover:bg-[#F0F4F9] hover:text-[#1F1F1F] dark:hover:bg-[#252A34] dark:hover:text-[#E8EAED]"
                        >
                          {copiedKey === post.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#146C2E] dark:text-[#81C995]" aria-hidden="true" />
                              <span>{t.copied}</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.shareBtn}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E0E2E0] bg-white p-10 text-center text-sm text-[#444746] dark:border-[#2E3440] dark:bg-[#1B1F27] dark:text-[#A8B0BC]">
                {t.noPostsYet}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: COLLECTIONS */}
        {activeTab === 'collections' && (
          <section
            id="panel-collections"
            role="tabpanel"
            aria-labelledby="tab-collections"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-[#444746] tabular-nums dark:text-[#A8B0BC]">
                {collections.length} {t.tabCollections}
              </p>
              <button
                type="button"
                onClick={() => setNewCollectionModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#747775] bg-white px-3.5 text-xs font-medium text-[#1F1F1F] transition-colors hover:bg-[#F0F4F9] whitespace-nowrap dark:border-[#5E6470] dark:bg-[#1B1F27] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
              >
                <FolderPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{locale === 'id' ? 'Buat Koleksi' : 'New Collection'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {collections.length > 0 ? (
                collections.map((col) => {
                  const colFollowed = followedCollections.includes(col.id);
                  const colFollowers = col.followersCount + (colFollowed ? 1 : 0);
                  return (
                    <article
                      key={col.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#E0E2E0] bg-white dark:border-[#2E3440] dark:bg-[#1B1F27]"
                    >
                      <CoverArtwork
                        coverUrl={col.coverImage}
                        alt={locale === 'id' ? col.title : col.titleEn}
                        tone={col.accentTone}
                        className="h-36 w-full"
                      />
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center gap-1.5 text-xs text-[#444746] dark:text-[#A8B0BC]">
                          <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{CATEGORY_LABELS[col.category][locale]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {col.postCount} {t.postsLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatCompactCount(colFollowers, locale)} {t.followersLabel}
                          </span>
                        </div>

                        <h2 className="mt-2 font-display text-lg font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                          {locale === 'id' ? col.title : col.titleEn}
                        </h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                          {locale === 'id' ? col.description : col.descriptionEn}
                        </p>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E0E2E0] pt-4 dark:border-[#2E3440]">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCollectionId(col.id);
                              setActiveTab('posts');
                            }}
                            className="inline-flex h-9 items-center text-xs font-medium text-[#0B57D0] hover:underline dark:text-[#8AB4F8]"
                          >
                            {t.viewCollectionPosts} →
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCollectionFollow(col.id)}
                            aria-pressed={colFollowed}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              colFollowed
                                ? 'bg-[#D3E3FD] text-[#0842A0] dark:bg-[#004A77] dark:text-[#D3E3FD]'
                                : 'border border-[#747775] text-[#1F1F1F] hover:bg-[#F0F4F9] dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]'
                            }`}
                          >
                            {colFollowed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                            <span>
                              {colFollowed ? t.followingCollection : t.followCollection}
                            </span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="col-span-full rounded-2xl border border-[#E0E2E0] bg-white p-10 text-center text-sm text-[#444746] dark:border-[#2E3440] dark:bg-[#1B1F27] dark:text-[#A8B0BC]">
                  {t.noPostsYet}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: COMMUNITIES */}
        {activeTab === 'communities' && (
          <section
            id="panel-communities"
            role="tabpanel"
            aria-labelledby="tab-communities"
            className="grid grid-cols-1 gap-5 md:grid-cols-2"
          >
            {profile.communities.length > 0 ? (
              profile.communities.map((comm) => (
                <article
                  key={comm.id}
                  className="flex flex-col rounded-2xl border border-[#E0E2E0] bg-white p-6 dark:border-[#2E3440] dark:bg-[#1B1F27]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#444746] dark:text-[#A8B0BC]">
                        {locale === 'id' ? comm.roleId : comm.roleEn} ·{' '}
                        <span className="tabular-nums">
                          {formatCompactCount(comm.membersCount, locale)} {t.membersLabel}
                        </span>
                      </p>
                      <h2 className="mt-1.5 font-display text-lg font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                        {locale === 'id' ? comm.name : comm.nameEn}
                      </h2>
                    </div>
                    <Users
                      className="h-5 w-5 shrink-0 text-[#444746] dark:text-[#A8B0BC]"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                    {locale === 'id' ? comm.tagline : comm.taglineEn}
                  </p>
                  <p className="mt-4 border-t border-[#E0E2E0] pt-3.5 text-xs text-[#444746] tabular-nums dark:border-[#2E3440] dark:text-[#A8B0BC]">
                    {comm.postsThisWeek} {t.threadsWeek}
                  </p>
                </article>
              ))
            ) : (
              <div className="col-span-full rounded-2xl border border-[#E0E2E0] bg-white p-10 text-center text-sm text-[#444746] dark:border-[#2E3440] dark:bg-[#1B1F27] dark:text-[#A8B0BC]">
                {t.noPostsYet}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: ABOUT (Google+ Structured Cards respecting Privacy Flags) */}
        {activeTab === 'about' && (
          <section
            id="panel-about"
            role="tabpanel"
            aria-labelledby="tab-about"
            className="grid grid-cols-1 gap-5 md:grid-cols-12"
          >
            {/* Left Column: Story & VZ Ecosystem Presence */}
            <div className="space-y-5 md:col-span-7">
              <div className="rounded-2xl border border-[#E0E2E0] bg-white p-6 dark:border-[#2E3440] dark:bg-[#1B1F27]">
                <h2 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                  {t.aboutStoryTitle}
                </h2>
                {story || bio ? (
                  <p className="mt-3 text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                    {story || bio}
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-[#444746] dark:text-[#A8B0BC]">
                    {t.aboutNoBio}
                  </p>
                )}
              </div>

              {profile.ecosystemPresence.length > 0 && (
                <div className="rounded-2xl border border-[#E0E2E0] bg-white p-6 dark:border-[#2E3440] dark:bg-[#1B1F27]">
                  <h2 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                    {t.aboutEcosystemTitle}
                  </h2>
                  <ul className="mt-4 divide-y divide-[#E0E2E0] dark:divide-[#2E3440]">
                    {profile.ecosystemPresence.map((svc) => (
                      <li
                        key={svc.id}
                        className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <a
                              href={svc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-display text-sm font-semibold text-[#1F1F1F] hover:text-[#0B57D0] hover:underline dark:text-[#E8EAED] dark:hover:text-[#8AB4F8]"
                            >
                              {svc.serviceName}
                            </a>
                            {svc.verified && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0 text-[#0B57D0] dark:text-[#8AB4F8]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#444746] dark:text-[#A8B0BC]">
                            {svc.roleLabel} · {svc.domain}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                            {svc.summary}
                          </p>
                        </div>
                        <a
                          href={svc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Buka ${svc.serviceName}`}
                          className="mt-0.5 shrink-0 text-[#444746] transition-colors hover:text-[#0B57D0] dark:text-[#A8B0BC] dark:hover:text-[#8AB4F8]"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right Column: Basic Info & Public Links */}
            <div className="space-y-5 md:col-span-5">
              <div className="rounded-2xl border border-[#E0E2E0] bg-white p-6 dark:border-[#2E3440] dark:bg-[#1B1F27]">
                <h2 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                  {t.aboutBasicTitle}
                </h2>
                <dl className="mt-4 space-y-3.5 text-sm">
                  {profile.location && (
                    <div className="flex items-start gap-3">
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#444746] dark:text-[#A8B0BC]"
                        aria-hidden="true"
                      />
                      <div>
                        <dt className="text-xs text-[#444746] dark:text-[#A8B0BC]">
                          {t.aboutLocation}
                        </dt>
                        <dd className="font-medium text-[#1F1F1F] dark:text-[#E8EAED]">
                          {profile.location}
                        </dd>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <Calendar
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#444746] dark:text-[#A8B0BC]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs text-[#444746] dark:text-[#A8B0BC]">
                        {t.aboutJoined}
                      </dt>
                      <dd className="font-medium text-[#1F1F1F] tabular-nums dark:text-[#E8EAED]">
                        {profile.joinedYear}
                      </dd>
                    </div>
                  </div>

                  {formattedBirthday && (
                    <div className="flex items-start gap-3">
                      <Calendar
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#444746] dark:text-[#A8B0BC]"
                        aria-hidden="true"
                      />
                      <div>
                        <dt className="text-xs text-[#444746] dark:text-[#A8B0BC]">
                          {t.aboutBirthday}
                        </dt>
                        <dd className="font-medium text-[#1F1F1F] dark:text-[#E8EAED]">
                          {formattedBirthday}
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>
              </div>

              <div className="rounded-2xl border border-[#E0E2E0] bg-white p-6 dark:border-[#2E3440] dark:bg-[#1B1F27]">
                <h2 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                  {t.aboutLinksTitle}
                </h2>

                {profile.websiteUrl || profile.vzMail || profile.socialLinks.length > 0 ? (
                  <ul className="mt-4 space-y-3 text-sm">
                    {profile.websiteUrl && (
                      <li className="flex items-center gap-3">
                        <Globe
                          className="h-4 w-4 shrink-0 text-[#444746] dark:text-[#A8B0BC]"
                          aria-hidden="true"
                        />
                        <a
                          href={profile.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate font-medium text-[#0B57D0] hover:underline dark:text-[#8AB4F8]"
                        >
                          {profile.websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                        </a>
                      </li>
                    )}

                    {profile.vzMail && (
                      <li className="flex items-center gap-3">
                        <Mail
                          className="h-4 w-4 shrink-0 text-[#444746] dark:text-[#A8B0BC]"
                          aria-hidden="true"
                        />
                        <a
                          href={`mailto:${profile.vzMail}`}
                          className="truncate font-medium text-[#1F1F1F] hover:text-[#0B57D0] hover:underline dark:text-[#E8EAED] dark:hover:text-[#8AB4F8]"
                        >
                          {profile.vzMail}
                        </a>
                      </li>
                    )}

                    {profile.socialLinks.map((link) => (
                      <li key={link.id} className="flex items-center gap-3">
                        <Link2
                          className="h-4 w-4 shrink-0 text-[#444746] dark:text-[#A8B0BC]"
                          aria-hidden="true"
                        />
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate font-medium text-[#0B57D0] hover:underline dark:text-[#8AB4F8]"
                        >
                          {link.platform}: {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-[#444746] dark:text-[#A8B0BC]">
                    {t.aboutNoLinks}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Share Profile Modal */}
      {shareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E0E2E0] bg-white p-6 shadow-xl dark:border-[#2E3440] dark:bg-[#1B1F27]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="share-modal-title"
                  className="font-display text-lg font-bold text-[#1F1F1F] dark:text-[#E8EAED]"
                >
                  {t.shareModalTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
                  {t.shareModalDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label={t.close}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#444746] hover:bg-[#F0F4F9] dark:text-[#A8B0BC] dark:hover:bg-[#252A34]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-[#F0F4F9] p-4 dark:bg-[#252A34]">
              <p className="font-display text-sm font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
                {profile.displayName}
              </p>
              <p className="mt-1 break-all font-mono text-xs text-[#444746] dark:text-[#A8B0BC]">
                {canonicalUrl}
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => handleCopy(canonicalUrl, 'profile-url')}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0B57D0] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] dark:bg-[#8AB4F8] dark:text-[#0B1320]"
              >
                {copiedKey === 'profile-url' ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{copiedKey === 'profile-url' ? t.copied : t.copyLink}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy(`@${profile.publicSlug}`, 'profile-handle')}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#747775] px-4 text-sm font-medium text-[#1F1F1F] transition-colors hover:bg-[#F0F4F9] dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
              >
                <span>
                  {copiedKey === 'profile-handle' ? t.copied : t.copyHandle}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Photo Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.alt}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 sm:p-8"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label={t.close}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div
            className="relative flex h-[70vh] w-full max-w-5xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxImage.src.startsWith('/api/') ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <Image
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                fill
                sizes="100vw"
                referrerPolicy="no-referrer"
                className="object-contain"
              />
            )}
          </div>
          {lightboxImage.caption && (
            <p className="mt-4 max-w-2xl text-center text-sm text-white/90">
              {lightboxImage.caption}
            </p>
          )}
        </div>
      )}

      {/* Cover Photo Modal (Direct Upload or Direct Image Link) */}
      {coverModalOpen && (
        <CoverPhotoModal
          slug={profile.publicSlug}
          onClose={() => setCoverModalOpen(false)}
          onCoverUpdated={(newUrl) => setCoverUrl(newUrl)}
        />
      )}

      {/* New Public Post Modal */}
      {newPostModalOpen && (
        <NewPostModal
          slug={profile.publicSlug}
          collections={collections}
          onClose={() => setNewPostModalOpen(false)}
          onPostCreated={(newPost) => {
            setPosts((prev) => [newPost, ...prev]);
            setCollections((prev) =>
              prev.map((c) =>
                c.id === newPost.collectionId
                  ? { ...c, postCount: c.postCount + 1 }
                  : c
              )
            );
          }}
        />
      )}

      {/* New Collection Modal */}
      {newCollectionModalOpen && (
        <NewCollectionModal
          slug={profile.publicSlug}
          onClose={() => setNewCollectionModalOpen(false)}
          onCollectionCreated={(newCol) => {
            setCollections((prev) => [newCol, ...prev]);
          }}
        />
      )}
    </div>
  );
}
