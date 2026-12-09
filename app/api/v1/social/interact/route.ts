import { NextRequest, NextResponse } from 'next/server';
import { resolveWriteActor } from '@/lib/auth-guard';
import { checkRateLimit, extractClientIp } from '@/lib/kv-rate-limit';
import { normalizeHandle } from '@/lib/profile-utils';
import {
  toggleSocialInteraction,
  type InteractionKind,
} from '@/lib/social-store';

const VALID_KINDS = new Set<InteractionKind>([
  'post_plus_one',
  'profile_follow',
  'collection_follow',
  'community_join',
]);

export async function POST(req: NextRequest) {
  const ip = extractClientIp(req.headers);
  const rl = await checkRateLimit('social-interact', ip, 40, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const auth = await resolveWriteActor(req.headers);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  let body: {
    kind?: string;
    targetId?: string;
    ownerSlug?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 });
  }

  const kind = body.kind as InteractionKind;
  if (!VALID_KINDS.has(kind)) {
    return NextResponse.json({ ok: false, error: 'INVALID_KIND' }, { status: 400 });
  }

  const targetId = (body.targetId || '').trim();
  if (!targetId || targetId.length > 80 || !/^[a-zA-Z0-9._-]+$/.test(targetId)) {
    return NextResponse.json({ ok: false, error: 'INVALID_TARGET' }, { status: 400 });
  }

  const ownerSlug = body.ownerSlug
    ? normalizeHandle(body.ownerSlug) ?? undefined
    : undefined;

  const result = await toggleSocialInteraction({
    kind,
    targetId: kind === 'profile_follow' ? normalizeHandle(targetId) || targetId : targetId,
    actorId: auth.actor.actorId,
    ownerSlug,
  });

  return NextResponse.json(
    { ok: true, active: result.active, delta: result.delta },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
