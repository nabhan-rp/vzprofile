'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock, RefreshCw, Search } from 'lucide-react';
import { usePreferences } from './PreferencesContext';
import { UI_COPY } from '@/lib/i18n';
import { normalizeHandle } from '@/lib/profile-utils';

export function ProfileStatusView({
  mode,
  slug,
  replacedBySlug,
}: {
  mode: 'retired' | 'unavailable';
  slug?: string;
  replacedBySlug?: string | null;
}) {
  const router = useRouter();
  const { locale } = usePreferences();
  const t = UI_COPY[locale];
  const [lookup, setLookup] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeHandle(lookup);
    if (clean) {
      router.push(`/@${clean}`);
    }
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0F4F9] text-[#0B57D0] dark:bg-[#252A34] dark:text-[#8AB4F8]">
        {mode === 'retired' ? (
          <RefreshCw className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Lock className="h-6 w-6" aria-hidden="true" />
        )}
      </div>

      <h1 className="mt-5 text-balance font-display text-2xl font-bold tracking-tight text-[#1F1F1F] sm:text-3xl dark:text-[#E8EAED]">
        {mode === 'retired' ? t.retiredTitle : t.unavailableTitle}
      </h1>

      {slug && (
        <p className="mt-2 font-mono text-xs text-[#444746] dark:text-[#A8B0BC]">
          profile.vz.gay/@{slug}
        </p>
      )}

      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
        {mode === 'retired' ? t.retiredDesc : t.unavailableDesc}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        {mode === 'retired' && replacedBySlug && (
          <Link
            href={`/@${replacedBySlug}`}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0B57D0] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] dark:bg-[#8AB4F8] dark:text-[#0B1320] dark:hover:bg-[#AECBFA]"
          >
            <span>
              {t.retiredCta} (@{replacedBySlug})
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}

        <Link
          href="/"
          className={`inline-flex h-11 items-center rounded-xl px-5 text-sm font-medium transition-colors ${
            mode === 'retired' && replacedBySlug
              ? 'border border-[#747775] text-[#1F1F1F] hover:bg-[#F0F4F9] dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]'
              : 'bg-[#0B57D0] text-white hover:bg-[#0842A0] dark:bg-[#8AB4F8] dark:text-[#0B1320] dark:hover:bg-[#AECBFA]'
          }`}
        >
          {t.backToDirectory}
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-10 flex w-full max-w-md items-center gap-2"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#444746] dark:text-[#A8B0BC]"
            aria-hidden="true"
          />
          <label htmlFor="vz-status-lookup" className="sr-only">
            {t.tryAnotherHandle}
          </label>
          <input
            id="vz-status-lookup"
            type="text"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder={t.tryAnotherHandle}
            className="h-11 w-full rounded-xl border border-[#747775] bg-white pl-10 pr-3 text-sm text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#1B1F27] dark:text-[#E8EAED] dark:focus:border-[#8AB4F8]"
          />
        </div>
        <button
          type="submit"
          className="h-11 rounded-xl border border-[#747775] px-4 text-sm font-medium text-[#1F1F1F] transition-colors hover:bg-[#F0F4F9] whitespace-nowrap dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
        >
          {t.searchButton}
        </button>
      </form>
    </div>
  );
}
