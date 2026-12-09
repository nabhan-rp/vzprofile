import type { VzProfileCfEnv } from '@/cloudflare/cf-types';

const CLOUDFLARE_CONTEXT_SYMBOL = Symbol.for('__cloudflare-context__');

/**
 * Safely extracts Cloudflare Workers bindings (VZPROFILE_DB, VZPROFILE_CACHE,
 * VZPROFILE_MEDIA, VZDASHBOARD) when running on @opennextjs/cloudflare.
 * Returns an empty object in standard Node.js / preview runtimes.
 */
export function getCloudflareEnv(): VzProfileCfEnv {
  const g = globalThis as Record<string | symbol, unknown>;
  const ctx = g[CLOUDFLARE_CONTEXT_SYMBOL] as
    | { env?: VzProfileCfEnv }
    | undefined;
  if (ctx && ctx.env) {
    return ctx.env;
  }
  return {};
}
