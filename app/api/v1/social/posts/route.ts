import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { resolveWriteActor } from '@/lib/auth-guard';
import { checkRateLimit, extractClientIp } from '@/lib/kv-rate-limit';
import { isValidMediaKey } from '@/lib/media-security';
import { normalizeHandle } from '@/lib/profile-utils';
import { createProfilePost } from '@/lib/social-store';

export async function POST(req: NextRequest) {
  const ip = extractClientIp(req.headers);
  const rl = await checkRateLimit('social-post', ip, 15, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  let body: {
    ownerSlug?: string;
    collectionId?: string;
    collectionTitle?: string;
    title?: string;
    content?: string;
    mediaKey?: string | null;
    mediaAlt?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 });
  }

  const ownerSlug = normalizeHandle(body.ownerSlug);
  if (!ownerSlug) {
    return NextResponse.json({ ok: false, error: 'INVALID_HANDLE' }, { status: 400 });
  }

  const auth = await resolveWriteActor(req.headers, { requiredOwnerSlug: ownerSlug });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const content = (body.content || '').trim();
  const title = (body.title || '').trim().slice(0, 140);
  if (content.length < 3 || content.length > 2000) {
    return NextResponse.json(
      { ok: false, error: 'INVALID_CONTENT_LENGTH' },
      { status: 400 }
    );
  }

  const mediaKey = body.mediaKey ? body.mediaKey.trim() : null;
  if (mediaKey && !isValidMediaKey(mediaKey)) {
    return NextResponse.json({ ok: false, error: 'INVALID_MEDIA_KEY' }, { status: 400 });
  }

  const collectionId = (body.collectionId || 'col-general')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .slice(0, 64);
  const collectionTitle = (body.collectionTitle || 'Umum').trim().slice(0, 80);

  const post = await createProfilePost({
    id: `post-${crypto.randomUUID().slice(0, 12)}`,
    ownerSlug,
    collectionId,
    collectionTitle,
    title,
    content,
    mediaR2Key: mediaKey,
    mediaAlt: (body.mediaAlt || title).trim().slice(0, 160),
  });

  return NextResponse.json(
    { ok: true, post },
    { status: 201, headers: { 'Cache-Control': 'no-store' } }
  );
}
