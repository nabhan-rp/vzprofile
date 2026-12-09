import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { resolveWriteActor } from '@/lib/auth-guard';
import { checkRateLimit, extractClientIp } from '@/lib/kv-rate-limit';
import {
  buildMediaKey,
  createBoundedPassThroughStream,
  MAX_IMAGE_BYTES,
  resolveAllowedImageMime,
  validateRemoteImageUrl,
} from '@/lib/media-security';
import { normalizeHandle } from '@/lib/profile-utils';
import { putMediaStream, saveProfileCover } from '@/lib/social-store';

/**
 * Direct Remote URL -> Cloudflare R2 Stream Upload (`POST /api/v1/media/upload-url`).
 * Streams the upstream response body straight through a bounded TransformStream into R2
 * without writing temporary files or buffering full downloads to disk.
 */
export async function POST(req: NextRequest) {
  const ip = extractClientIp(req.headers);
  const rl = await checkRateLimit('media-url-stream', ip, 10, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  let body: {
    slug?: string;
    imageUrl?: string;
    purpose?: 'cover' | 'post';
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 });
  }

  const slug = normalizeHandle(body.slug);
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

  const urlCheck = validateRemoteImageUrl(body.imageUrl || '');
  if (!urlCheck.ok) {
    return NextResponse.json(
      { ok: false, error: urlCheck.reason },
      { status: 400 }
    );
  }

  const purpose: 'covers' | 'posts' =
    body.purpose === 'post' ? 'posts' : 'covers';

  let upstream: Response;
  try {
    // Disable redirects (`manual`) to block open-redirect SSRF attacks to private/metadata IPs
    upstream = await fetch(urlCheck.url, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        Accept: 'image/avif,image/webp,image/png,image/jpeg,*/*;q=0.1',
      },
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'REMOTE_IMAGE_UNREACHABLE' },
      { status: 422 }
    );
  }

  if (upstream.status >= 300 && upstream.status < 400) {
    return NextResponse.json(
      { ok: false, error: 'REDIRECTS_NOT_SUPPORTED' },
      { status: 422 }
    );
  }

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json(
      { ok: false, error: 'REMOTE_IMAGE_UNAVAILABLE' },
      { status: 422 }
    );
  }

  const mimeInfo = resolveAllowedImageMime(upstream.headers.get('content-type'));
  if (!mimeInfo) {
    return NextResponse.json(
      { ok: false, error: 'UNSUPPORTED_IMAGE_FORMAT' },
      { status: 415 }
    );
  }

  const declaredLength = Number.parseInt(
    upstream.headers.get('content-length') || '0',
    10
  );
  if (declaredLength > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'FILE_SIZE_EXCEEDED' },
      { status: 413 }
    );
  }

  const key = buildMediaKey(
    purpose,
    slug,
    mimeInfo.ext,
    crypto.randomUUID().replace(/-/g, '')
  );

  try {
    // Pipe upstream ReadableStream directly into R2 through a strict 5MB byte guard
    const boundedStream = upstream.body.pipeThrough(
      createBoundedPassThroughStream(MAX_IMAGE_BYTES)
    );
    const stored = await putMediaStream(
      key,
      boundedStream,
      mimeInfo.mime,
      'url_stream'
    );

    if (purpose === 'covers') {
      await saveProfileCover({
        publicSlug: slug,
        ownerSub: auth.actor.actorId,
        coverR2Key: stored.key,
        sourceType: 'url_stream',
      });
    }

    return NextResponse.json(
      { ok: true, key: stored.key, url: stored.url },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'IMAGE_TOO_LARGE') {
      return NextResponse.json(
        { ok: false, error: 'FILE_SIZE_EXCEEDED' },
        { status: 413 }
      );
    }
    return NextResponse.json(
      { ok: false, error: 'STREAM_UPLOAD_FAILED' },
      { status: 500 }
    );
  }
}
