import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareEnv } from '@/lib/cloudflare-env';
import { resolveAllowedImageMime } from '@/lib/media-security';

const SAFE_SEGMENT_REGEX = /^[a-zA-Z0-9._-]{1,128}$/;

function isSafeSegment(value: string): boolean {
  if (!value || value.includes('..') || value.startsWith('.')) return false;
  return SAFE_SEGMENT_REGEX.test(value);
}

/**
 * Read-only delivery endpoint for shared VZ user avatars stored in `vzaccounts-avatars` (AVATARS_R2).
 * Mirrors `vzdashboard` (`GET /api/avatar/:sub/:key`) so `profile.vz.gay` can serve avatars
 * directly from the edge without hopping to another Worker. Never performs writes.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ sub: string; key: string }> }
) {
  const { sub: rawSub, key: rawKey } = await context.params;
  let sub: string;
  let key: string;
  try {
    sub = decodeURIComponent(rawSub);
    key = decodeURIComponent(rawKey);
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }

  if (!isSafeSegment(sub) || !isSafeSegment(key)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const cfEnv = getCloudflareEnv();
  if (!cfEnv.AVATARS_R2) {
    return new NextResponse('Not found', { status: 404 });
  }

  const obj = await cfEnv.AVATARS_R2.get(`avatars/${sub}/${key}`);
  if (!obj || !obj.body) {
    return new NextResponse('Not found', { status: 404 });
  }

  const safeMime =
    resolveAllowedImageMime(obj.httpMetadata?.contentType)?.mime || 'image/webp';

  return new NextResponse(obj.body, {
    status: 200,
    headers: {
      'Content-Type': safeMime,
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
