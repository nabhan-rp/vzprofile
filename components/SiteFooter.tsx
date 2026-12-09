'use client';

import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { usePreferences } from './PreferencesContext';
import { UI_COPY, VZ_LINKS } from '@/lib/i18n';
import type { ThemeMode } from '@/lib/types';

export function SiteFooter() {
  const { locale, setLocale, theme, setTheme } = usePreferences();
  const t = UI_COPY[locale];

  const themeOptions: Array<{ value: ThemeMode; label: string; icon: React.ReactNode }> = [
    { value: 'system', label: t.themeSystem, icon: <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> },
    { value: 'light', label: t.themeLight, icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" /> },
    { value: 'dark', label: t.themeDark, icon: <Moon className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  return (
    <footer className="mt-16 border-t border-[#E0E2E0] bg-white dark:border-[#2E3440] dark:bg-[#1B1F27]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-[#444746] dark:text-[#A8B0BC]">
              <a
                href={VZ_LINKS.portal}
                target="_blank"
                rel="noopener noreferrer"
                className="font-display font-bold text-[#1F1F1F] hover:text-[#0B57D0] dark:text-[#E8EAED] dark:hover:text-[#8AB4F8]"
              >
                vz.gay
              </a>
              <span aria-hidden="true">·</span>
              <span>{t.footerOrg}</span>
            </div>
            <p className="text-xs text-[#444746]/80 dark:text-[#A8B0BC]/80">
              {t.footerUmbrellaNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Language Switcher */}
            <div
              role="group"
              aria-label="Bahasa"
              className="inline-flex items-center rounded-lg bg-[#F0F4F9] p-1 dark:bg-[#252A34]"
            >
              <button
                type="button"
                onClick={() => setLocale('id')}
                aria-pressed={locale === 'id'}
                className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  locale === 'id'
                    ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#1B1F27] dark:text-[#E8EAED]'
                    : 'text-[#444746] hover:text-[#1F1F1F] dark:text-[#A8B0BC] dark:hover:text-[#E8EAED]'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
                className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  locale === 'en'
                    ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#1B1F27] dark:text-[#E8EAED]'
                    : 'text-[#444746] hover:text-[#1F1F1F] dark:text-[#A8B0BC] dark:hover:text-[#E8EAED]'
                }`}
              >
                EN
              </button>
            </div>

            {/* Theme Switcher */}
            <div
              role="group"
              aria-label="Tema tampilan"
              className="inline-flex items-center rounded-lg bg-[#F0F4F9] p-1 dark:bg-[#252A34]"
            >
              {themeOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  aria-pressed={theme === opt.value}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    theme === opt.value
                      ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#1B1F27] dark:text-[#E8EAED]'
                      : 'text-[#444746] hover:text-[#1F1F1F] dark:text-[#A8B0BC] dark:hover:text-[#E8EAED]'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-[#E0E2E0] pt-6 text-xs sm:text-sm text-[#444746] dark:border-[#2E3440] dark:text-[#A8B0BC]">
          <a
            href={VZ_LINKS.terms}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap transition-colors hover:text-[#1F1F1F] dark:hover:text-white"
          >
            {t.footerTerms}
          </a>
          <a
            href={VZ_LINKS.privacy}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap transition-colors hover:text-[#1F1F1F] dark:hover:text-white"
          >
            {t.footerPrivacy}
          </a>
          <a
            href={VZ_LINKS.abuse}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap font-medium text-[#1F1F1F] transition-colors hover:text-[#0B57D0] dark:text-[#E8EAED] dark:hover:text-[#8AB4F8]"
          >
            {t.footerAbuse}
          </a>
          <a
            href={VZ_LINKS.myAccount}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap transition-colors hover:text-[#1F1F1F] dark:hover:text-white"
          >
            {t.footerMyAccount}
          </a>
          <a
            href={VZ_LINKS.support}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap transition-colors hover:text-[#1F1F1F] dark:hover:text-white"
          >
            {t.footerSupport}
          </a>
          <a
            href={VZ_LINKS.search}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap transition-colors hover:text-[#1F1F1F] dark:hover:text-white"
          >
            {t.footerSearch}
          </a>
          <a
            href={VZ_LINKS.files}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap transition-colors hover:text-[#1F1F1F] dark:hover:text-white"
          >
            {t.footerFiles}
          </a>
          <a
            href={VZ_LINKS.sponsor}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap transition-colors hover:text-[#1F1F1F] dark:hover:text-white"
          >
            {t.footerSponsor}
          </a>
          <a
            href={VZ_LINKS.founder}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap transition-colors hover:text-[#1F1F1F] dark:hover:text-white"
          >
            {t.footerFounder}
          </a>
        </div>
      </div>
    </footer>
  );
}
