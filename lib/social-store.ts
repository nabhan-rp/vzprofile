import { getCloudflareEnv } from './cloudflare-env';
import { invalidateProfileCache } from './kv-rate-limit';
import { isValidMediaKey } from './media-security';
import type {
  DirectoryCategory,
  ProfileCollection,
  ProfilePost,
} from './types';

export interface StoredCoverOverride {
  publicSlug: string;
  coverUrl: string | null;
  coverR2Key: string | null;
  coverTone?: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
  updatedAt: string;
}

export interface ProfileSocialOverlay {
  cover: StoredCoverOverride | null;
  extraPosts: ProfilePost[];
  extraCollections: ProfileCollection[];
  postPlusOneDeltas: Record<string, number>;
  followerDelta: number;
  collectionFollowerDeltas: Record<string, number>;
}

interface StandaloneSocialMemory {
  covers: Map<string, StoredCoverOverride>;
  posts: Map<string, ProfilePost[]>;
  collections: Map<string, ProfileCollection[]>;
  postPlusOnes: Map<string, Set<string>>;
  profileFollows: Map<string, Set<string>>;
  collectionFollows: Map<string, Set<string>>;
  communityMembers: Map<string, Set<string>>;
  mediaObjects: Map<string, { bytes: Uint8Array; contentType: string }>;
}

const g = globalThis as typeof globalThis & {
  __vzProfileSocialMem?: StandaloneSocialMemory;
};

function getMemory(): StandaloneSocialMemory {
  if (!g.__vzProfileSocialMem) {
    g.__vzProfileSocialMem = {
      covers: new Map(),
      posts: new Map(),
      collections: new Map(),
      postPlusOnes: new Map(),
      profileFollows: new Map(),
      collectionFollows: new Map(),
      communityMembers: new Map(),
      mediaObjects: new Map(),
    };
  }
  return g.__vzProfileSocialMem;
}

export function mediaKeyToPublicPath(key: string | null | undefined): string | null {
  if (!key || !isValidMediaKey(key)) return null;
  return `/api/v1/media/${key}`;
}

/**
 * Stores a media stream directly into Cloudflare R2 (`VZPROFILE_MEDIA`) when deployed,
 * or collects bounded bytes into memory in local preview so uploads work immediately.
 */
export async function putMediaStream(
  key: string,
  stream: ReadableStream<Uint8Array>,
  contentType: string,
  sourceType: 'upload' | 'url_stream'
): Promise<{ ok: true; key: string; url: string }> {
  const env = getCloudflareEnv();
  const cacheControl = 'public, max-age=31536000, immutable';

  if (env.VZPROFILE_MEDIA) {
    await env.VZPROFILE_MEDIA.put(key, stream, {
      httpMetadata: { contentType, cacheControl },
      customMetadata: { sourceType },
    });
    return { ok: true, key, url: `/api/v1/media/${key}` };
  }

  // Standalone local preview fallback: consume bounded stream into memory store
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  getMemory().mediaObjects.set(key, { bytes: merged, contentType });
  return { ok: true, key, url: `/api/v1/media/${key}` };
}

/**
 * Retrieves a stored media object as a ReadableStream from Cloudflare R2
 * or the standalone memory fallback.
 */
export async function getMediaObject(
  key: string
): Promise<{
  body: ReadableStream<Uint8Array>;
  contentType: string;
  cacheControl: string;
} | null> {
  if (!isValidMediaKey(key)) return null;
  const env = getCloudflareEnv();

  if (env.VZPROFILE_MEDIA) {
    const obj = await env.VZPROFILE_MEDIA.get(key);
    if (!obj || !obj.body) return null;
    return {
      body: obj.body,
      contentType: obj.httpMetadata?.contentType || 'application/octet-stream',
      cacheControl:
        obj.httpMetadata?.cacheControl || 'public, max-age=31536000, immutable',
    };
  }

  const mem = getMemory().mediaObjects.get(key);
  if (!mem) return null;
  const bytes = mem.bytes;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  return {
    body,
    contentType: mem.contentType,
    cacheControl: 'public, max-age=3600',
  };
}

/**
 * Saves or updates a public profile cover banner in dedicated D1 (`vzprofile-db`)
 * without touching `vzdashboard-db`.
 */
export async function saveProfileCover(input: {
  publicSlug: string;
  ownerSub?: string | null;
  coverR2Key: string;
  sourceType: 'upload' | 'url_stream';
  coverTone?: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
}): Promise<StoredCoverOverride> {
  const env = getCloudflareEnv();
  const now = new Date().toISOString();
  const coverUrl = `/api/v1/media/${input.coverR2Key}`;

  if (env.VZPROFILE_DB) {
    await env.VZPROFILE_DB.prepare(
      `INSERT INTO profile_covers (public_slug, owner_sub, cover_r2_key, cover_source_type, cover_tone, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(public_slug) DO UPDATE SET
         cover_r2_key = excluded.cover_r2_key,
         cover_source_type = excluded.cover_source_type,
         cover_tone = excluded.cover_tone,
         updated_at = excluded.updated_at`
    )
      .bind(
        input.publicSlug,
        input.ownerSub ?? null,
        input.coverR2Key,
        input.sourceType,
        input.coverTone ?? 'cobalt',
        now
      )
      .run();
  } else {
    getMemory().covers.set(input.publicSlug, {
      publicSlug: input.publicSlug,
      coverUrl,
      coverR2Key: input.coverR2Key,
      coverTone: input.coverTone,
      updatedAt: now,
    });
  }

  await invalidateProfileCache(input.publicSlug);
  return {
    publicSlug: input.publicSlug,
    coverUrl,
    coverR2Key: input.coverR2Key,
    coverTone: input.coverTone,
    updatedAt: now,
  };
}

/**
 * Creates a new public post inside `vzprofile-db` (D1) or standalone memory store.
 */
export async function createProfilePost(input: {
  id: string;
  ownerSlug: string;
  collectionId: string;
  collectionTitle: string;
  title: string;
  content: string;
  mediaR2Key?: string | null;
  mediaAlt?: string;
}): Promise<ProfilePost> {
  const env = getCloudflareEnv();
  const now = new Date().toISOString();
  const imageUrl = mediaKeyToPublicPath(input.mediaR2Key);

  if (env.VZPROFILE_DB) {
    await env.VZPROFILE_DB.prepare(
      `INSERT INTO profile_posts (
         id, owner_slug, collection_id, title, title_en, content, content_en,
         media_r2_key, media_alt, plus_ones_count, comments_count, reshares_count, is_pinned, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?)`
    )
      .bind(
        input.id,
        input.ownerSlug,
        input.collectionId || null,
        input.title,
        input.title,
        input.content,
        input.content,
        input.mediaR2Key ?? null,
        input.mediaAlt ?? '',
        now,
        now
      )
      .run();
  }

  const created: ProfilePost = {
    id: input.id,
    collectionId: input.collectionId,
    collectionTitle: input.collectionTitle,
    collectionTitleEn: input.collectionTitle,
    title: input.title || undefined,
    titleEn: input.title || undefined,
    content: input.content,
    contentEn: input.content,
    imageUrl,
    imageAlt: input.mediaAlt || input.title || undefined,
    publishedAt: now,
    relativeTimeId: 'Baru saja',
    relativeTimeEn: 'Just now',
    plusOnes: 0,
    commentsCount: 0,
    resharesCount: 0,
    pinned: false,
  };

  if (!env.VZPROFILE_DB) {
    const existing = getMemory().posts.get(input.ownerSlug) ?? [];
    getMemory().posts.set(input.ownerSlug, [created, ...existing]);
  }

  await invalidateProfileCache(input.ownerSlug);
  return created;
}

/**
 * Creates a new curated topic collection inside `vzprofile-db` (D1) or memory store.
 */
export async function createProfileCollection(input: {
  id: string;
  ownerSlug: string;
  title: string;
  description: string;
  category: Exclude<DirectoryCategory, 'all'>;
  accentTone: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
  coverR2Key?: string | null;
}): Promise<ProfileCollection> {
  const env = getCloudflareEnv();
  const now = new Date().toISOString();
  const coverImage = mediaKeyToPublicPath(input.coverR2Key);

  if (env.VZPROFILE_DB) {
    await env.VZPROFILE_DB.prepare(
      `INSERT INTO profile_collections (
         id, owner_slug, title, title_en, description, description_en,
         cover_r2_key, accent_tone, category, followers_count, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    )
      .bind(
        input.id,
        input.ownerSlug,
        input.title,
        input.title,
        input.description,
        input.description,
        input.coverR2Key ?? null,
        input.accentTone,
        input.category,
        now,
        now
      )
      .run();
  }

  const created: ProfileCollection = {
    id: input.id,
    title: input.title,
    titleEn: input.title,
    description: input.description,
    descriptionEn: input.description,
    coverImage,
    accentTone: input.accentTone,
    postCount: 0,
    followersCount: 0,
    category: input.category,
  };

  if (!env.VZPROFILE_DB) {
    const existing = getMemory().collections.get(input.ownerSlug) ?? [];
    getMemory().collections.set(input.ownerSlug, [created, ...existing]);
  }

  await invalidateProfileCache(input.ownerSlug);
  return created;
}

export type InteractionKind =
  | 'post_plus_one'
  | 'profile_follow'
  | 'collection_follow'
  | 'community_join';

/**
 * Toggles a deduplicated public social interaction (+1, follow profile, follow collection, join community)
 * inside `vzprofile-db` (D1) with automatic KV cache invalidation.
 */
export async function toggleSocialInteraction(input: {
  kind: InteractionKind;
  targetId: string;
  actorId: string;
  ownerSlug?: string;
}): Promise<{ active: boolean; delta: number }> {
  const env = getCloudflareEnv();
  const now = new Date().toISOString();

  if (env.VZPROFILE_DB) {
    if (input.kind === 'post_plus_one') {
      const existing = await env.VZPROFILE_DB.prepare(
        `SELECT 1 AS hit FROM profile_post_plus_ones WHERE post_id = ? AND actor_id = ? LIMIT 1`
      )
        .bind(input.targetId, input.actorId)
        .first<{ hit: number }>();

      if (existing) {
        await env.VZPROFILE_DB.prepare(
          `DELETE FROM profile_post_plus_ones WHERE post_id = ? AND actor_id = ?`
        )
          .bind(input.targetId, input.actorId)
          .run();
        await env.VZPROFILE_DB.prepare(
          `UPDATE profile_posts SET plus_ones_count = MAX(0, plus_ones_count - 1) WHERE id = ?`
        )
          .bind(input.targetId)
          .run();
        if (input.ownerSlug) await invalidateProfileCache(input.ownerSlug);
        return { active: false, delta: -1 };
      }

      await env.VZPROFILE_DB.prepare(
        `INSERT OR IGNORE INTO profile_post_plus_ones (post_id, actor_id, created_at) VALUES (?, ?, ?)`
      )
        .bind(input.targetId, input.actorId, now)
        .run();
      await env.VZPROFILE_DB.prepare(
        `UPDATE profile_posts SET plus_ones_count = plus_ones_count + 1 WHERE id = ?`
      )
        .bind(input.targetId)
        .run();
      if (input.ownerSlug) await invalidateProfileCache(input.ownerSlug);
      return { active: true, delta: 1 };
    }

    if (input.kind === 'profile_follow') {
      const existing = await env.VZPROFILE_DB.prepare(
        `SELECT 1 AS hit FROM profile_follows WHERE target_slug = ? AND follower_id = ? LIMIT 1`
      )
        .bind(input.targetId, input.actorId)
        .first<{ hit: number }>();

      if (existing) {
        await env.VZPROFILE_DB.prepare(
          `DELETE FROM profile_follows WHERE target_slug = ? AND follower_id = ?`
        )
          .bind(input.targetId, input.actorId)
          .run();
        await invalidateProfileCache(input.targetId);
        return { active: false, delta: -1 };
      }

      await env.VZPROFILE_DB.prepare(
        `INSERT OR IGNORE INTO profile_follows (target_slug, follower_id, created_at) VALUES (?, ?, ?)`
      )
        .bind(input.targetId, input.actorId, now)
        .run();
      await invalidateProfileCache(input.targetId);
      return { active: true, delta: 1 };
    }

    if (input.kind === 'collection_follow') {
      const existing = await env.VZPROFILE_DB.prepare(
        `SELECT 1 AS hit FROM profile_collection_follows WHERE collection_id = ? AND follower_id = ? LIMIT 1`
      )
        .bind(input.targetId, input.actorId)
        .first<{ hit: number }>();

      if (existing) {
        await env.VZPROFILE_DB.prepare(
          `DELETE FROM profile_collection_follows WHERE collection_id = ? AND follower_id = ?`
        )
          .bind(input.targetId, input.actorId)
          .run();
        await env.VZPROFILE_DB.prepare(
          `UPDATE profile_collections SET followers_count = MAX(0, followers_count - 1) WHERE id = ?`
        )
          .bind(input.targetId)
          .run();
        if (input.ownerSlug) await invalidateProfileCache(input.ownerSlug);
        return { active: false, delta: -1 };
      }

      await env.VZPROFILE_DB.prepare(
        `INSERT OR IGNORE INTO profile_collection_follows (collection_id, follower_id, created_at) VALUES (?, ?, ?)`
      )
        .bind(input.targetId, input.actorId, now)
        .run();
      await env.VZPROFILE_DB.prepare(
        `UPDATE profile_collections SET followers_count = followers_count + 1 WHERE id = ?`
      )
        .bind(input.targetId)
        .run();
      if (input.ownerSlug) await invalidateProfileCache(input.ownerSlug);
      return { active: true, delta: 1 };
    }

    if (input.kind === 'community_join') {
      const existing = await env.VZPROFILE_DB.prepare(
        `SELECT 1 AS hit FROM community_memberships WHERE community_id = ? AND member_id = ? LIMIT 1`
      )
        .bind(input.targetId, input.actorId)
        .first<{ hit: number }>();

      if (existing) {
        await env.VZPROFILE_DB.prepare(
          `DELETE FROM community_memberships WHERE community_id = ? AND member_id = ?`
        )
          .bind(input.targetId, input.actorId)
          .run();
        await env.VZPROFILE_DB.prepare(
          `UPDATE communities SET members_count = MAX(0, members_count - 1) WHERE id = ?`
        )
          .bind(input.targetId)
          .run();
        return { active: false, delta: -1 };
      }

      await env.VZPROFILE_DB.prepare(
        `INSERT OR IGNORE INTO community_memberships (community_id, member_id, role, joined_at) VALUES (?, ?, 'member', ?)`
      )
        .bind(input.targetId, input.actorId, now)
        .run();
      await env.VZPROFILE_DB.prepare(
        `UPDATE communities SET members_count = members_count + 1 WHERE id = ?`
      )
        .bind(input.targetId)
        .run();
      return { active: true, delta: 1 };
    }
  }

  // Standalone memory store fallback
  const mem = getMemory();
  const targetMap =
    input.kind === 'post_plus_one'
      ? mem.postPlusOnes
      : input.kind === 'profile_follow'
        ? mem.profileFollows
        : input.kind === 'collection_follow'
          ? mem.collectionFollows
          : mem.communityMembers;

  let set = targetMap.get(input.targetId);
  if (!set) {
    set = new Set<string>();
    targetMap.set(input.targetId, set);
  }

  if (set.has(input.actorId)) {
    set.delete(input.actorId);
    if (input.ownerSlug) await invalidateProfileCache(input.ownerSlug);
    if (input.kind === 'profile_follow') await invalidateProfileCache(input.targetId);
    return { active: false, delta: -1 };
  }

  set.add(input.actorId);
  if (input.ownerSlug) await invalidateProfileCache(input.ownerSlug);
  if (input.kind === 'profile_follow') await invalidateProfileCache(input.targetId);
  return { active: true, delta: 1 };
}

/**
 * Loads public social data (cover, custom collections, custom posts, live +1 and follower deltas)
 * from `vzprofile-db` (or standalone memory store) to overlay onto read-only dashboard identity.
 */
export async function getProfileSocialOverlay(
  publicSlug: string
): Promise<ProfileSocialOverlay> {
  const env = getCloudflareEnv();

  if (env.VZPROFILE_DB) {
    try {
      const [coverRow, colRes, postRes, followRow] = await Promise.all([
        env.VZPROFILE_DB.prepare(
          `SELECT public_slug, cover_r2_key, cover_tone, updated_at
           FROM profile_covers WHERE public_slug = ? LIMIT 1`
        )
          .bind(publicSlug)
          .first<{
            public_slug: string;
            cover_r2_key: string | null;
            cover_tone: string | null;
            updated_at: string;
          }>(),
        env.VZPROFILE_DB.prepare(
          `SELECT id, title, title_en, description, description_en, cover_r2_key, accent_tone, category, followers_count
           FROM profile_collections WHERE owner_slug = ? ORDER BY created_at DESC LIMIT 30`
        )
          .bind(publicSlug)
          .all<Record<string, string | number | null>>(),
        env.VZPROFILE_DB.prepare(
          `SELECT p.id, p.collection_id, p.title, p.title_en, p.content, p.content_en,
                  p.media_r2_key, p.media_alt, p.plus_ones_count, p.comments_count,
                  p.reshares_count, p.is_pinned, p.created_at,
                  c.title AS col_title, c.title_en AS col_title_en
           FROM profile_posts p
           LEFT JOIN profile_collections c ON c.id = p.collection_id
           WHERE p.owner_slug = ?
           ORDER BY p.is_pinned DESC, p.created_at DESC
           LIMIT 50`
        )
          .bind(publicSlug)
          .all<Record<string, string | number | null>>(),
        env.VZPROFILE_DB.prepare(
          `SELECT COUNT(*) AS cnt FROM profile_follows WHERE target_slug = ?`
        )
          .bind(publicSlug)
          .first<{ cnt: number }>(),
      ]);

      const cover: StoredCoverOverride | null = coverRow
        ? {
            publicSlug: coverRow.public_slug,
            coverR2Key: coverRow.cover_r2_key,
            coverUrl: mediaKeyToPublicPath(coverRow.cover_r2_key),
            coverTone:
              (coverRow.cover_tone as StoredCoverOverride['coverTone']) || 'cobalt',
            updatedAt: coverRow.updated_at,
          }
        : null;

      const extraCollections: ProfileCollection[] = (colRes.results ?? []).map(
        (r) => ({
          id: String(r.id),
          title: String(r.title || ''),
          titleEn: String(r.title_en || r.title || ''),
          description: String(r.description || ''),
          descriptionEn: String(r.description_en || r.description || ''),
          coverImage: mediaKeyToPublicPath(r.cover_r2_key ? String(r.cover_r2_key) : null),
          accentTone:
            (String(r.accent_tone || 'cobalt') as ProfileCollection['accentTone']),
          postCount: 0,
          followersCount: Number(r.followers_count || 0),
          category:
            (String(r.category || 'creator') as Exclude<DirectoryCategory, 'all'>),
        })
      );

      const extraPosts: ProfilePost[] = (postRes.results ?? []).map((r) => ({
        id: String(r.id),
        collectionId: String(r.collection_id || ''),
        collectionTitle: String(r.col_title || 'Umum'),
        collectionTitleEn: String(r.col_title_en || r.col_title || 'General'),
        title: r.title ? String(r.title) : undefined,
        titleEn: r.title_en ? String(r.title_en) : r.title ? String(r.title) : undefined,
        content: String(r.content || ''),
        contentEn: String(r.content_en || r.content || ''),
        imageUrl: mediaKeyToPublicPath(r.media_r2_key ? String(r.media_r2_key) : null),
        imageAlt: r.media_alt ? String(r.media_alt) : undefined,
        publishedAt: String(r.created_at || new Date().toISOString()),
        relativeTimeId: 'Baru saja',
        relativeTimeEn: 'Recently',
        plusOnes: Number(r.plus_ones_count || 0),
        commentsCount: Number(r.comments_count || 0),
        resharesCount: Number(r.reshares_count || 0),
        pinned: Number(r.is_pinned || 0) === 1,
      }));

      return {
        cover,
        extraPosts,
        extraCollections,
        postPlusOneDeltas: {},
        followerDelta: Number(followRow?.cnt || 0),
        collectionFollowerDeltas: {},
      };
    } catch {
      // Fall back safely if D1 tables haven't been migrated yet
    }
  }

  const mem = getMemory();
  const postPlusOneDeltas: Record<string, number> = {};
  for (const [postId, set] of mem.postPlusOnes.entries()) {
    postPlusOneDeltas[postId] = set.size;
  }

  const collectionFollowerDeltas: Record<string, number> = {};
  for (const [colId, set] of mem.collectionFollows.entries()) {
    collectionFollowerDeltas[colId] = set.size;
  }

  return {
    cover: mem.covers.get(publicSlug) ?? null,
    extraPosts: mem.posts.get(publicSlug) ?? [],
    extraCollections: mem.collections.get(publicSlug) ?? [],
    postPlusOneDeltas,
    followerDelta: mem.profileFollows.get(publicSlug)?.size ?? 0,
    collectionFollowerDeltas,
  };
}
