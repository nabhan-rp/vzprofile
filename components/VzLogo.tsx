'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { getInitials } from '@/lib/profile-utils';

export function VzBrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="16" fill="#0B0D11" />
      <path d="M16 20L27 44L38 20H32.5L27 33.2L21.5 20H16Z" fill="#FFFFFF" />
      <path
        d="M36 24H48L36 44H48"
        stroke="#3B82F6"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const TONE_AVATAR_BG: Record<string, string> = {
  cobalt: 'bg-[#D3E3FD] text-[#0842A0] dark:bg-[#004A77] dark:text-[#D3E3FD]',
  emerald: 'bg-[#DCFCE7] text-[#14532D] dark:bg-[#123A24] dark:text-[#86EFAC]',
  amber: 'bg-[#FEF3C7] text-[#78350F] dark:bg-[#3F2A0D] dark:text-[#FDE68A]',
  crimson: 'bg-[#FCE8E6] text-[#991B1B] dark:bg-[#3C1E1E] dark:text-[#FCA5A5]',
  slate: 'bg-[#E2E8F0] text-[#1E293B] dark:bg-[#252A34] dark:text-[#E2E8F0]',
};

export function ProfileAvatar({
  name,
  avatarUrl,
  size = 'md',
  tone = 'cobalt',
  className = '',
}: {
  name: string;
  avatarUrl: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = Boolean(avatarUrl && failedUrl === avatarUrl);

  const dims: Record<'sm' | 'md' | 'lg' | 'xl', { box: string; px: number; text: string }> = {
    sm: { box: 'h-9 w-9', px: 36, text: 'text-xs' },
    md: { box: 'h-14 w-14', px: 56, text: 'text-base' },
    lg: { box: 'h-20 w-20', px: 80, text: 'text-2xl' },
    xl: { box: 'h-28 w-28 sm:h-32 sm:w-32', px: 128, text: 'text-3xl sm:text-4xl' },
  };

  const { box, px, text } = dims[size];

  if (avatarUrl && !failed) {
    const isDynamicApiMedia = avatarUrl.startsWith('/api/');
    return (
      <div
        className={`relative z-10 ${box} shrink-0 overflow-hidden rounded-full bg-[#F0F4F9] dark:bg-[#252A34] ring-2 ring-white dark:ring-[#1B1F27] ${className}`}
      >
        {isDynamicApiMedia ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={name}
            width={px}
            height={px}
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(avatarUrl)}
            className="h-full w-full object-cover"
          />
        ) : (
          <Image
            src={avatarUrl}
            alt={name}
            width={px}
            height={px}
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(avatarUrl)}
            className="h-full w-full object-cover"
          />
        )}
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      className={`relative z-10 flex ${box} ${text} shrink-0 items-center justify-center rounded-full font-display font-semibold tracking-tight ring-2 ring-white dark:ring-[#1B1F27] ${TONE_AVATAR_BG[tone] || TONE_AVATAR_BG.cobalt} ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}

const COVER_PATTERN_STYLE: Record<string, string> = {
  cobalt:
    'bg-gradient-to-br from-[#DCE8FC] via-[#EEF4FD] to-[#C2D8FB] dark:from-[#0E2447] dark:via-[#162742] dark:to-[#0A1930]',
  emerald:
    'bg-gradient-to-br from-[#DDF4E8] via-[#ECF9F2] to-[#C4EBD7] dark:from-[#0E2D20] dark:via-[#143326] dark:to-[#0A2017]',
  amber:
    'bg-gradient-to-br from-[#FAEEDB] via-[#FDF6EA] to-[#F3DFBE] dark:from-[#2F220F] dark:via-[#2A2013] dark:to-[#1E160B]',
  crimson:
    'bg-gradient-to-br from-[#FADFD9] via-[#FDF0ED] to-[#F4C8BF] dark:from-[#381B1A] dark:via-[#2C1818] dark:to-[#211111]',
  slate:
    'bg-gradient-to-br from-[#E3E8EF] via-[#F1F4F8] to-[#D2DBE6] dark:from-[#1E2430] dark:via-[#1B1F27] dark:to-[#131720]',
};

export function CoverArtwork({
  coverUrl,
  alt,
  tone = 'cobalt',
  priority = false,
  className = '',
}: {
  coverUrl: string | null;
  alt: string;
  tone?: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'slate';
  priority?: boolean;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = Boolean(coverUrl && failedUrl === coverUrl);

  if (coverUrl && !failed) {
    const isDynamicApiMedia = coverUrl.startsWith('/api/');
    return (
      <div className={`relative overflow-hidden bg-[#1B1F27] ${className}`}>
        {isDynamicApiMedia ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(coverUrl)}
            className="h-full w-full object-cover"
          />
        ) : (
          <Image
            src={coverUrl}
            alt={alt}
            fill
            priority={priority}
            sizes="(max-width: 768px) 100vw, 1152px"
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(coverUrl)}
            className="object-cover"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={alt}
      className={`relative overflow-hidden ${COVER_PATTERN_STYLE[tone] || COVER_PATTERN_STYLE.cobalt} ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35 dark:opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />
    </div>
  );
}
