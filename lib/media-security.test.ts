import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMediaKey,
  createBoundedPassThroughStream,
  isValidMediaKey,
  resolveAllowedImageMime,
  validateRemoteImageUrl,
} from './media-security';
import { checkRateLimit } from './kv-rate-limit';
import {
  createProfileCollection,
  createProfilePost,
  getProfileSocialOverlay,
  putMediaStream,
  getMediaObject,
  saveProfileCover,
  toggleSocialInteraction,
} from './social-store';

test('validateRemoteImageUrl allows clean public HTTPS URLs', () => {
  const res = validateRemoteImageUrl('https://cdn.example.com/photos/cover.webp');
  assert.equal(res.ok, true);
});

test('validateRemoteImageUrl blocks SSRF vectors, private IPs, HTTP, and obfuscated IPs', () => {
  const blocked = [
    'http://cdn.example.com/a.jpg',
    'https://127.0.0.1/secret.png',
    'https://localhost/admin.jpg',
    'https://169.254.169.254/latest/meta-data/',
    'https://10.0.0.1/internal.jpg',
    'https://172.16.0.5/internal.jpg',
    'https://192.168.1.10/cam.jpg',
    'https://[::1]/a.jpg',
    'https://2130706433/a.jpg',
    'https://0x7f000001/a.jpg',
    'https://user:pass@cdn.example.com/a.jpg',
    'https://cdn.example.com:8443/a.jpg',
    'https://vzdashboard.internal/secret.jpg',
    'file:///etc/passwd',
    'javascript:alert(1)',
  ];

  for (const url of blocked) {
    const res = validateRemoteImageUrl(url);
    assert.equal(res.ok, false, `Expected URL to be blocked: ${url}`);
  }
});

test('resolveAllowedImageMime permits safe raster images and blocks SVG/HTML', () => {
  assert.deepEqual(resolveAllowedImageMime('image/jpeg; charset=binary'), {
    mime: 'image/jpeg',
    ext: 'jpg',
  });
  assert.deepEqual(resolveAllowedImageMime('image/webp'), {
    mime: 'image/webp',
    ext: 'webp',
  });
  assert.equal(resolveAllowedImageMime('image/svg+xml'), null);
  assert.equal(resolveAllowedImageMime('text/html'), null);
});

test('buildMediaKey and isValidMediaKey confine keys and reject traversal', () => {
  const key = buildMediaKey('covers', 'nabhan', 'webp', 'abc123456789');
  assert.equal(key, 'covers/nabhan/abc123456789.webp');
  assert.equal(isValidMediaKey(key), true);

  assert.equal(isValidMediaKey('../etc/passwd'), false);
  assert.equal(isValidMediaKey('covers/nabhan/../../secret.jpg'), false);
  assert.equal(isValidMediaKey('covers/nabhan/payload.svg'), false);
  assert.equal(isValidMediaKey('/covers/nabhan/abc123456789.jpg'), false);
});

test('createBoundedPassThroughStream aborts streams exceeding byte cap', async () => {
  const source = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(64));
      controller.enqueue(new Uint8Array(64));
      controller.close();
    },
  });

  const bounded = source.pipeThrough(createBoundedPassThroughStream(100));
  const reader = bounded.getReader();

  let failed = false;
  try {
    while (true) {
      const { done } = await reader.read();
      if (done) break;
    }
  } catch (err) {
    failed = err instanceof Error && err.message === 'IMAGE_TOO_LARGE';
  }
  assert.equal(failed, true);
});

test('checkRateLimit enforces fixed-window limits cleanly', async () => {
  const bucket = `test-rl-${Date.now()}`;
  const r1 = await checkRateLimit(bucket, '203.0.113.10', 2, 60);
  const r2 = await checkRateLimit(bucket, '203.0.113.10', 2, 60);
  const r3 = await checkRateLimit(bucket, '203.0.113.10', 2, 60);

  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
});

test('social store persists covers, media streams, collections, posts, and +1/follow toggles', async () => {
  const slug = 'testuser';
  const key = buildMediaKey('covers', slug, 'png', 'unitcover12345');
  const bytes = new Uint8Array([137, 80, 78, 71]);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });

  const stored = await putMediaStream(key, stream, 'image/png', 'url_stream');
  assert.equal(stored.url, `/api/v1/media/${key}`);

  const retrieved = await getMediaObject(key);
  assert.ok(retrieved);
  assert.equal(retrieved.contentType, 'image/png');

  await saveProfileCover({
    publicSlug: slug,
    coverR2Key: key,
    sourceType: 'url_stream',
  });

  const col = await createProfileCollection({
    id: 'col-unit-1',
    ownerSlug: slug,
    title: 'Koleksi Uji',
    description: 'Deskripsi uji',
    category: 'technology',
    accentTone: 'cobalt',
  });
  assert.equal(col.title, 'Koleksi Uji');

  const post = await createProfilePost({
    id: 'post-unit-1',
    ownerSlug: slug,
    collectionId: col.id,
    collectionTitle: col.title,
    title: 'Judul Uji',
    content: 'Isi kiriman uji coba',
  });
  assert.equal(post.id, 'post-unit-1');

  const plus1 = await toggleSocialInteraction({
    kind: 'post_plus_one',
    targetId: post.id,
    actorId: 'actor-1',
    ownerSlug: slug,
  });
  assert.equal(plus1.active, true);

  const follow = await toggleSocialInteraction({
    kind: 'profile_follow',
    targetId: slug,
    actorId: 'actor-1',
  });
  assert.equal(follow.active, true);

  const overlay = await getProfileSocialOverlay(slug);
  assert.equal(overlay.cover?.coverUrl, `/api/v1/media/${key}`);
  assert.equal(overlay.extraCollections.length, 1);
  assert.equal(overlay.extraPosts.length, 1);
  assert.equal(overlay.postPlusOneDeltas[post.id], 1);
  assert.equal(overlay.followerDelta, 1);
});
