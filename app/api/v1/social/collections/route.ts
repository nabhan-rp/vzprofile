import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { resolveWriteActor } from '@/lib/auth-guard';
import { checkRateLimit, extractClientIp } from '@/lib/kv-rate-limit';
import { isValidMediaKey } from '@/lib/media-security';
import { normalizeHandle } from '@/lib/profile-utils';
import { createProfileCollection } from '@/lib/social-store';
import type { DirectoryCategory } from '@/lib/types';

const ALLOWED_CATEGORIES = new Set<Exclude<DirectoryCategory, 'all'>>([
  'creator',
  'technology',
  'culture',
  'education',
  'media',
]);

const ALLOWED_TONES = new Set([
  'cobalt',
  'emerald',
  'amber',
  'crimson',
  'slate',
]);

export async function POST(req: NextRequest) {
  const ip = extractClientIp(req.headers);
  const rl = await checkRateLimit('social-collection', ip, 10, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  let body: {
    ownerSlug?: string;
    title?: string;
    description?: string;
    category?: string;
    accentTone?: string;
    coverKey?: string | null;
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

  const title = (body.title || '').trim();
  const description = (body.description || '').trim();
  if (title.length < 2 || title.length > 80) {
    return NextResponse.json({ ok: false, error: 'INVALID_TITLE' }, { status: 400 });
  }
  if (description.length > 300) {
    return NextResponse.json(
      { ok: false, error: 'INVALID_DESCRIPTION' },
      { status: 400 }
    );
  }

  const rawCategory = (body.category || 'creator') as Exclude<DirectoryCategory, 'all'>;
  const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : 'creator';

  const rawTone = (body.accentTone || 'cobalt') as
    | 'cobalt'
    | 'emerald'
    | 'amber'
    | 'crimson'
    | 'slate';
  const accentTone = ALLOWED_TONES.has(rawTone) ? rawTone : 'cobalt';

  const coverKey = body.coverKey ? body.coverKey.trim() : null;
  if (coverKey && !isValidMediaKey(coverKey)) {
    return NextResponse.json({ ok: false, error: 'INVALID_MEDIA_KEY' }, { status: 400 });
  }

  const collection = await createProfileCollection({
    id: `col-${crypto.randomUUID().slice(0, 10)}`,
    ownerSlug,
    title,
    description,
    category,
    accentTone,
    coverR2Key: coverKey,
  });

  return NextResponse.json(
    { ok: true, collection },
    { status: 201, headers: { 'Cache-Control': 'no-store' } }
  );
}
