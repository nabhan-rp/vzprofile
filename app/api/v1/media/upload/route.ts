import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { resolveWriteActor } from '@/lib/auth-guard';
import { checkRateLimit, extractClientIp } from '@/lib/kv-rate-limit';
import {
  buildMediaKey,
  createBoundedPassThroughStream,
  MAX_IMAGE_BYTES,
  resolveAllowedImageMime,
} from '@/lib/media-security';
import { normalizeHandle } from '@/lib/profile-utils';
import { putMediaStream, saveProfileCover } from '@/lib/social-store';

export async function POST(req: NextRequest) {
  const ip = extractClientIp(req.headers);
  const rl = await checkRateLimit('media-upload', ip, 12, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'INVALID_FORM_DATA' },
      { status: 400 }
    );
  }

  const slug = normalizeHandle(String(formData.get('slug') || ''));
  if (!slug) {
    return NextResponse.json({ ok: false, error: 'INVALID_HANDLE' }, { status: 400 });
  }

  const auth = await resolveWriteActor(req.headers, { requiredOwnerSlug: slug });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const rawPurpose = String(formData.get('purpose') || 'cover');
  const purpose: 'covers' | 'posts' = rawPurpose === 'post' ? 'posts' : 'covers';

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: 'FILE_REQUIRED' }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'FILE_SIZE_EXCEEDED' },
      { status: 413 }
    );
  }

  const mimeInfo = resolveAllowedImageMime(file.type);
  if (!mimeInfo) {
    return NextResponse.json(
      { ok: false, error: 'UNSUPPORTED_IMAGE_FORMAT' },
      { status: 415 }
    );
  }

  const key = buildMediaKey(
    purpose,
    slug,
    mimeInfo.ext,
    crypto.randomUUID().replace(/-/g, '')
  );

  try {
    const bounded = file.stream().pipeThrough(
      createBoundedPassThroughStream(MAX_IMAGE_BYTES)
    );
    const stored = await putMediaStream(key, bounded, mimeInfo.mime, 'upload');

    if (purpose === 'covers') {
      await saveProfileCover({
        publicSlug: slug,
        ownerSub: auth.actor.actorId,
        coverR2Key: stored.key,
        sourceType: 'upload',
      });
    }

    return NextResponse.json(
      { ok: true, key: stored.key, url: stored.url },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'UPLOAD_FAILED' }, { status: 500 });
  }
}
