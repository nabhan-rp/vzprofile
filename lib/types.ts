export type Locale = 'id' | 'en';
export type ThemeMode = 'system' | 'light' | 'dark';

export type ProfileVisibility = 'public' | 'unlisted' | 'private';
export type BirthdayDisplayMode = 'hidden' | 'day_month' | 'full';

export type DirectoryCategory =
  | 'all'
  | 'creator'
  | 'technology'
  | 'culture'
  | 'education'
  | 'media';

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
}

export interface EcosystemPresence {
  id: string;
  serviceName: string;
  domain: string;
  url: string;
  roleLabel: string;
  summary: string;
  verified: boolean;
}

export interface ProfileCollection {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  coverImage: string | null;
  accentTone: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
  postCount: number;
  followersCount: number;
  category: Exclude<DirectoryCategory, 'all'>;
}

export interface ProfilePost {
  id: string;
  collectionId: string;
  collectionTitle: string;
  collectionTitleEn: string;
  title?: string;
  titleEn?: string;
  content: string;
  contentEn: string;
  imageUrl?: string | null;
  imageAlt?: string;
  publishedAt: string;
  relativeTimeId: string;
  relativeTimeEn: string;
  plusOnes: number;
  commentsCount: number;
  resharesCount: number;
  pinned?: boolean;
}

export interface ProfileCommunity {
  id: string;
  name: string;
  nameEn: string;
  tagline: string;
  taglineEn: string;
  category: Exclude<DirectoryCategory, 'all'>;
  roleId: string;
  roleEn: string;
  membersCount: number;
  postsThisWeek: number;
  accentTone: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
}

export interface PrivacyFlags {
  showAvatar: boolean;
  showBio: boolean;
  showPronouns?: boolean;
  showLocation: boolean;
  showWebsite: boolean;
  showSocialLinks: boolean;
  showEcosystemBadges: boolean;
  showVerifiedBadges?: boolean;
  showVzMail: boolean;
  showBirthdayMode: BirthdayDisplayMode;
}

export interface PublicProfile {
  publicSlug: string;
  username: string;
  displayName: string;
  pronouns?: string | null;
  verified: boolean;
  accountType: 'personal' | 'creator' | 'organization';
  category: Exclude<DirectoryCategory, 'all'>;
  visibility: ProfileVisibility;
  allowSearchIndexing: boolean;
  allowVerifiedPublicDirectory: boolean;
  avatarUrl: string | null;
  coverUrl: string | null;
  coverTone: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
  headline: string;
  headlineEn: string;
  bio: string;
  bioEn: string;
  story: string;
  storyEn: string;
  location: string | null;
  websiteUrl: string | null;
  vzMail: string | null;
  birthDate: string | null;
  joinedYear: number;
  followersCount: number;
  followingCount: number;
  totalViewsLabel: string;
  privacy: PrivacyFlags;
  socialLinks: SocialLink[];
  ecosystemPresence: EcosystemPresence[];
  collections: ProfileCollection[];
  posts: ProfilePost[];
  communities: ProfileCommunity[];
}

export type PublicProfileLookupResult =
  | { status: 'ok'; profile: PublicProfile }
  | { status: 'retired'; slug: string; replacedBySlug: string | null }
  | { status: 'private'; slug: string }
  | { status: 'not_found'; slug: string }
  | { status: 'invalid'; raw: string };

export interface DirectoryCommunityHighlight {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  category: Exclude<DirectoryCategory, 'all'>;
  membersCount: number;
  activeThreads: number;
  moderatorHandle: string;
  moderatorName: string;
  featuredTopic: string;
  featuredTopicEn: string;
  samplePost: string;
  samplePostEn: string;
  accentTone: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
}
