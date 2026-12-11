import { getCloudflareEnv } from './cloudflare-env';
import { normalizeHandle } from './profile-utils';

export interface VerifiedActor {
  actorId: string;
  username: string | null;
  verifiedByAccounts: boolean;
}

/**
 * Resolves the caller identity for write endpoints.
 * - When `VZ_ACCOUNTS_USERINFO_URL` is configured (production with accounts.vz.gay live),
 *   strictly verifies `Authorization: Bearer <token>` against the OIDC userinfo endpoint
 *   and enforces that profile mutations match the authenticated owner handle.
 * - When running standalone preview before accounts.vz.gay is deployed, accepts a clean
 *   client-scoped actor header (`X-VZ-Actor-Id`) for interactive preview testing.
 */
export async function resolveWriteActor(
  headers: Headers,
  options?: { requiredOwnerSlug?: string }
): Promise<{ ok: true; actor: VerifiedActor } | { ok: false; status: number; error: string }> {
  const cfEnv = getCloudflareEnv();
  const userinfoUrl = (
    cfEnv.VZ_ACCOUNTS_USERINFO_URL ||
    process.env.VZ_ACCOUNTS_USERINFO_URL ||
    ''
  ).trim();

  if (cfEnv.VZACCOUNTS || userinfoUrl) {
    const authHeader = headers.get('authorization') || '';
    const match = /^Bearer\s+([^\s]+)$/i.exec(authHeader.trim());
    if (!match) {
      return { ok: false, status: 401, error: 'AUTHENTICATION_REQUIRED' };
    }

    try {
      const targetUrl =
        userinfoUrl || 'https://accounts.vz.gay/api/auth/oauth2/userinfo';
      const parsed = new URL(targetUrl);
      const isOfficialHost =
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'accounts.vz.gay' ||
          parsed.hostname.endsWith('.vz.gay'));
      if (!isOfficialHost) {
        return { ok: false, status: 500, error: 'AUTH_CONFIG_INVALID' };
      }

      const res = cfEnv.VZACCOUNTS
        ? await cfEnv.VZACCOUNTS.fetch(parsed.toString(), {
            method: 'GET',
            headers: { Authorization: `Bearer ${match[1]}` },
            signal: AbortSignal.timeout(5000),
          })
        : await fetch(parsed.toString(), {
            method: 'GET',
            headers: { Authorization: `Bearer ${match[1]}` },
            signal: AbortSignal.timeout(5000),
          });

      if (!res.ok) {
        return { ok: false, status: 401, error: 'INVALID_SESSION' };
      }

      const info = (await res.json()) as {
        sub?: string;
        preferred_username?: string;
      };
      if (!info.sub) {
        return { ok: false, status: 401, error: 'INVALID_SESSION' };
      }

      const authedHandle = info.preferred_username
        ? normalizeHandle(info.preferred_username)
        : null;

      if (
        options?.requiredOwnerSlug &&
        (!authedHandle || authedHandle !== options.requiredOwnerSlug)
      ) {
        return { ok: false, status: 403, error: 'FORBIDDEN_OWNER_MISMATCH' };
      }

      return {
        ok: true,
        actor: {
          actorId: String(info.sub),
          username: authedHandle,
          verifiedByAccounts: true,
        },
      };
    } catch {
      return { ok: false, status: 502, error: 'AUTH_VERIFICATION_UNAVAILABLE' };
    }
  }

  // Preview mode (when accounts.vz.gay OIDC userinfo endpoint is not yet configured)
  const rawActor = headers.get('x-vz-actor-id')?.trim() || '';
  const safeActor =
    rawActor.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64) || 'preview-visitor';

  return {
    ok: true,
    actor: {
      actorId: safeActor,
      username: options?.requiredOwnerSlug ?? null,
      verifiedByAccounts: false,
    },
  };
}
