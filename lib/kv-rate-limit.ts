import { getCloudflareEnv } from './cloudflare-env';

interface MemoryCacheEntry {
  value: string;
  expiresAt: number;
}

const g = globalThis as typeof globalThis & {
  __vzProfileKvCache?: Map<string, MemoryCacheEntry>;
  __vzProfileRateMap?: Map<string, { count: number; resetAt: number }>;
};

function getMemCache() {
  if (!g.__vzProfileKvCache) g.__vzProfileKvCache = new Map();
  return g.__vzProfileKvCache;
}

function getMemRateMap() {
  if (!g.__vzProfileRateMap) g.__vzProfileRateMap = new Map();
  return g.__vzProfileRateMap;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
}

/**
 * Fixed-window IP rate limiter backed by Cloudflare KV (`VZPROFILE_CACHE`)
 * with an automatic in-memory fallback when running outside Workers.
 */
export async function checkRateLimit(
  bucket: string,
  clientIp: string,
  limit: number,
  windowSeconds: number = 60
): Promise<RateLimitResult> {
  const safeIp = clientIp.replace(/[^a-zA-Z0-9:._-]/g, '').slice(0, 64) || 'unknown';
  const nowSec = Math.floor(Date.now() / 1000);
  const windowId = Math.floor(nowSec / windowSeconds);
  const retryAfterSeconds = Math.max(1, (windowId + 1) * windowSeconds - nowSec);
  const key = `rl:${bucket}:${safeIp}:${windowId}`;

  const env = getCloudflareEnv();

  if (env.VZPROFILE_CACHE) {
    try {
      const currentRaw = await env.VZPROFILE_CACHE.get(key);
      const current = currentRaw ? Number.parseInt(currentRaw, 10) || 0 : 0;
      if (current >= limit) {
        return { allowed: false, remaining: 0, limit, retryAfterSeconds };
      }
      const next = current + 1;
      await env.VZPROFILE_CACHE.put(key, String(next), {
        expirationTtl: windowSeconds + 5,
      });
      return {
        allowed: true,
        remaining: Math.max(0, limit - next),
        limit,
        retryAfterSeconds,
      };
    } catch {
      // Fail open to memory fallback if KV temporarily errors
    }
  }

  const map = getMemRateMap();
  const nowMs = Date.now();
  const entry = map.get(key);
  if (!entry || entry.resetAt <= nowMs) {
    map.set(key, { count: 1, resetAt: nowMs + windowSeconds * 1000 });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      limit,
      retryAfterSeconds,
    };
  }
  if (entry.count >= limit) {
    return { allowed: false, remaining: 0, limit, retryAfterSeconds };
  }
  entry.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.count),
    limit,
    retryAfterSeconds,
  };
}

export async function getCachedProfileJson(slug: string): Promise<string | null> {
  const key = `profile:v1:${slug}`;
  const env = getCloudflareEnv();

  if (env.VZPROFILE_CACHE) {
    try {
      return await env.VZPROFILE_CACHE.get(key);
    } catch {
      return null;
    }
  }

  const mem = getMemCache().get(key);
  if (!mem || mem.expiresAt <= Date.now()) {
    getMemCache().delete(key);
    return null;
  }
  return mem.value;
}

export async function setCachedProfileJson(
  slug: string,
  payloadJson: string,
  ttlSeconds: number = 60
): Promise<void> {
  const key = `profile:v1:${slug}`;
  const env = getCloudflareEnv();

  if (env.VZPROFILE_CACHE) {
    try {
      await env.VZPROFILE_CACHE.put(key, payloadJson, {
        expirationTtl: ttlSeconds,
      });
      return;
    } catch {
      // Ignore cache write errors
    }
  }

  getMemCache().set(key, {
    value: payloadJson,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function invalidateProfileCache(slug: string): Promise<void> {
  const key = `profile:v1:${slug}`;
  const env = getCloudflareEnv();

  if (env.VZPROFILE_CACHE) {
    try {
      await env.VZPROFILE_CACHE.delete(key);
    } catch {
      // Ignore deletion errors
    }
  }
  getMemCache().delete(key);
}

export function extractClientIp(headers: Headers): string {
  const cfIp = headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const xff = headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return 'local-preview';
}
