'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { usePreferences } from './PreferencesContext';
import { VzBrandMark } from './VzLogo';
import { UI_COPY, VZ_LINKS } from '@/lib/i18n';

export function SiteHeader() {
  const { locale } = usePreferences();
  const t = UI_COPY[locale];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E0E2E0] bg-white/90 backdrop-blur-md dark:border-[#2E3440] dark:bg-[#1B1F27]/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-base font-display font-bold tracking-[-0.01em] text-[#1F1F1F] transition-opacity hover:opacity-85 whitespace-nowrap shrink-0 dark:text-[#E8EAED]"
        >
          <VzBrandMark size={28} />
          <span>VZ Profile</span>
        </Link>

        {/* Zone 2: 4 Concise Single-Line Navigation Links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#444746] dark:text-[#A8B0BC]"
        >
          <Link
            href="/"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1F1F1F] hover:underline underline-offset-4 dark:hover:text-[#E8EAED]"
          >
            {t.navExplore}
          </Link>
          <Link
            href="/#koleksi"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1F1F1F] hover:underline underline-offset-4 dark:hover:text-[#E8EAED]"
          >
            {t.navCollections}
          </Link>
          <Link
            href="/#komunitas"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1F1F1F] hover:underline underline-offset-4 dark:hover:text-[#E8EAED]"
          >
            {t.navCommunities}
          </Link>
          <a
            href={VZ_LINKS.portal}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#1F1F1F] hover:underline underline-offset-4 dark:hover:text-[#E8EAED]"
          >
            <span>{t.navEcosystem}</span>
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <a
            href={VZ_LINKS.editProfile}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0B57D0] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B57D0] whitespace-nowrap shrink-0 dark:bg-[#8AB4F8] dark:text-[#0B1320] dark:hover:bg-[#AECBFA]"
          >
            <span>{t.navManageAccount}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
