export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB strict cap

export const ALLOWED_IMAGE_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

const SAFE_MEDIA_KEY_REGEX =
  /^(covers|posts)\/[a-z0-9](?:[a-z0-9._-]{0,30}[a-z0-9])?\/[a-zA-Z0-9_-]{8,80}\.(jpg|png|webp|avif)$/;

/**
 * Checks if an IPv4 address string falls into loopback, private, link-local,
 * carrier-grade NAT, unspecified, or reserved ranges.
 */
function isPrivateOrReservedIpv4(host: string): boolean {
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!ipv4Match) return false;
  const parts = ipv4Match.slice(1).map(Number);
  if (parts.some((n) => n < 0 || n > 255)) return true;

  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast & reserved
  return false;
}

/**
 * Detects obfuscated numeric/hex/octal IPs or IPv6 loopback/private literals.
 */
function isUnsafeHostLiteral(hostname: string): boolean {
  const clean = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!clean) return true;

  // Block localhost and internal suffixes
  if (
    clean === 'localhost' ||
    clean.endsWith('.localhost') ||
    clean.endsWith('.local') ||
    clean.endsWith('.internal') ||
    clean.endsWith('.arpa')
  ) {
    return true;
  }

  // Block IPv6 literals entirely for remote image fetches (prevents ::1, ::ffff:127.0.0.1, fe80::, fc00::)
  if (clean.includes(':')) {
    return true;
  }

  // Block single-integer / hex / octal IPv4 obfuscations (e.g. 2130706433, 0x7f000001)
  if (/^(0x[0-9a-f]+|\d+)$/i.test(clean)) {
    return true;
  }
  if (/^\d+\.\d+$/.test(clean) || /^\d+\.\d+\.\d+$/.test(clean)) {
    return true;
  }

  // Standard IPv4 range check
  if (isPrivateOrReservedIpv4(clean)) {
    return true;
  }

  // Require at least one dot for a public domain name
  if (!clean.includes('.')) {
    return true;
  }

  return false;
}

/**
 * Strictly validates a remote image URL before server-side URL-to-R2 streaming.
 * Prevents SSRF by allowing ONLY public HTTPS hosts on default port 443 without credentials.
 */
export function validateRemoteImageUrl(
  rawUrl: string
): { ok: true; url: string } | { ok: false; reason: string } {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { ok: false, reason: 'INVALID_URL' };
  }
  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    return { ok: false, reason: 'URL_TOO_LONG' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'INVALID_URL' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'HTTPS_REQUIRED' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'CREDENTIALS_NOT_ALLOWED' };
  }

  if (parsed.port && parsed.port !== '443') {
    return { ok: false, reason: 'PORT_NOT_ALLOWED' };
  }

  if (isUnsafeHostLiteral(parsed.hostname)) {
    return { ok: false, reason: 'HOST_NOT_ALLOWED' };
  }

  return { ok: true, url: parsed.toString() };
}

/**
 * Maps a raw Content-Type header (e.g. "image/webp; charset=binary") to a safe extension.
 * Explicitly blocks image/svg+xml and non-image MIME types.
 */
export function resolveAllowedImageMime(
  rawContentType: string | null | undefined
): { mime: string; ext: string } | null {
  if (!rawContentType) return null;
  const normalized = rawContentType.split(';')[0].trim().toLowerCase();
  const ext = ALLOWED_IMAGE_MIME_TYPES[normalized];
  if (!ext) return null;
  return { mime: normalized, ext };
}

/**
 * Generates a confined, collision-free R2 object key for covers or post media.
 */
export function buildMediaKey(
  purpose: 'covers' | 'posts',
  cleanSlug: string,
  ext: string,
  uniqueId: string
): string {
  const safeId = uniqueId.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${purpose}/${cleanSlug}/${safeId}.${ext}`;
}

/**
 * Verifies an R2 key strictly matches our confined namespace (prevents path traversal).
 */
export function isValidMediaKey(key: string): boolean {
  if (!key || key.includes('..') || key.startsWith('/')) return false;
  return SAFE_MEDIA_KEY_REGEX.test(key);
}

/**
 * Creates a byte-counting TransformStream so remote image URLs can be streamed
 * straight into Cloudflare R2 without downloading/buffering to disk while still
 * strictly enforcing the maximum byte size mid-flight.
 */
export function createBoundedPassThroughStream(
  maxBytes: number = MAX_IMAGE_BYTES
): TransformStream<Uint8Array, Uint8Array> {
  let received = 0;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (received > maxBytes) {
        controller.error(new Error('IMAGE_TOO_LARGE'));
        return;
      }
      controller.enqueue(chunk);
    },
  });
}
