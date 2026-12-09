-- VZ Profile (profile.vz.gay) — Dedicated Public Social D1 Schema (`vzprofile-db`)
-- Strictly separated from `vzdashboard-db` (private identity, privacy flags, tombstones)
-- and `vzaccounts-db` (OIDC authentication & credentials).
--
-- `myaccount.vz.gay` remains the Single Writer for core identity & privacy settings.
-- `profile.vz.gay` owns ONLY public social content: cover banners, posts, collections,
-- communities, +1 endorsements, and public follow relationships.

PRAGMA foreign_keys = ON;

-- 1. Public Profile Cover & Visual Theme Preferences (stored in R2 `VZPROFILE_MEDIA`)
CREATE TABLE IF NOT EXISTS profile_covers (
  public_slug TEXT PRIMARY KEY,
  owner_sub TEXT DEFAULT NULL,
  cover_r2_key TEXT DEFAULT NULL,
  cover_source_type TEXT NOT NULL DEFAULT 'upload', -- 'upload' | 'url_stream' | 'preset'
  cover_tone TEXT NOT NULL DEFAULT 'cobalt',        -- 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate'
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Google+-style Curated Topic Collections
CREATE TABLE IF NOT EXISTS profile_collections (
  id TEXT PRIMARY KEY,
  owner_slug TEXT NOT NULL,
  title TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  cover_r2_key TEXT DEFAULT NULL,
  accent_tone TEXT NOT NULL DEFAULT 'cobalt',
  category TEXT NOT NULL DEFAULT 'creator', -- 'creator' | 'technology' | 'culture' | 'education' | 'media'
  followers_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_profile_collections_owner
  ON profile_collections (owner_slug, created_at DESC);

-- 3. Public Stream Posts
CREATE TABLE IF NOT EXISTS profile_posts (
  id TEXT PRIMARY KEY,
  owner_slug TEXT NOT NULL,
  collection_id TEXT DEFAULT NULL,
  title TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  content_en TEXT NOT NULL DEFAULT '',
  media_r2_key TEXT DEFAULT NULL,
  media_alt TEXT NOT NULL DEFAULT '',
  plus_ones_count INTEGER NOT NULL DEFAULT 0,
  comments_count INTEGER NOT NULL DEFAULT 0,
  reshares_count INTEGER NOT NULL DEFAULT 0,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (collection_id) REFERENCES profile_collections(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_profile_posts_owner
  ON profile_posts (owner_slug, is_pinned DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_profile_posts_collection
  ON profile_posts (collection_id, created_at DESC);

-- 4. Deduplicated +1 Endorsements per Post
CREATE TABLE IF NOT EXISTS profile_post_plus_ones (
  post_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (post_id, actor_id),
  FOREIGN KEY (post_id) REFERENCES profile_posts(id) ON DELETE CASCADE
);

-- 5. Public Profile Follow Graph
CREATE TABLE IF NOT EXISTS profile_follows (
  target_slug TEXT NOT NULL,
  follower_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (target_slug, follower_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_follows_target
  ON profile_follows (target_slug);

-- 6. Collection Follow Graph
CREATE TABLE IF NOT EXISTS profile_collection_follows (
  collection_id TEXT NOT NULL,
  follower_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (collection_id, follower_id),
  FOREIGN KEY (collection_id) REFERENCES profile_collections(id) ON DELETE CASCADE
);

-- 7. Public Communities & Memberships
CREATE TABLE IF NOT EXISTS communities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'creator',
  moderator_slug TEXT NOT NULL,
  members_count INTEGER NOT NULL DEFAULT 0,
  active_threads INTEGER NOT NULL DEFAULT 0,
  accent_tone TEXT NOT NULL DEFAULT 'cobalt',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS community_memberships (
  community_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member', -- 'owner' | 'moderator' | 'member'
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (community_id, member_id),
  FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE
);
