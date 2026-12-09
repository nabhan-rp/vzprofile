import { NextRequest, NextResponse } from 'next/server';
import { isValidMediaKey } from '@/lib/media-security';
import { getMediaObject } from '@/lib/social-store';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key: segments } = await context.params;
  if (!Array.isArray(segments) || segments.length !== 3) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const joined = segments.join('/');
  if (!isValidMediaKey(joined)) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const obj = await getMediaObject(joined);
  if (!obj) {
    return new NextResponse('Not Found', { status: 404 });
  }

  return new NextResponse(obj.body, {
    status: 200,
    headers: {
      'Content-Type': obj.contentType,
      'Cache-Control': obj.cacheControl,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
