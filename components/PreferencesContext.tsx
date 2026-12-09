'use client';

import React, { createContext, useContext, useEffect } from 'react';
import { useStoredString } from '@/lib/use-client-storage';
import type { Locale, ThemeMode } from '@/lib/types';

interface PreferencesContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  locale: 'id',
  setLocale: () => {},
  theme: 'system',
  setTheme: () => {},
});

const THEME_STORAGE_KEY = 'vz_profile_theme';
const LOCALE_STORAGE_KEY = 'vz_profile_locale';

function applyThemeToDocument(mode: ThemeMode) {
  if (typeof window === 'undefined') return;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [rawLocale, setRawLocale] = useStoredString(LOCALE_STORAGE_KEY, 'id');
  const [rawTheme, setRawTheme] = useStoredString(THEME_STORAGE_KEY, 'system');

  const locale: Locale = rawLocale === 'en' ? 'en' : 'id';
  const theme: ThemeMode =
    rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : 'system';

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    applyThemeToDocument(theme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        applyThemeToDocument('system');
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, [theme]);

  const setLocale = (next: Locale) => setRawLocale(next);
  const setTheme = (next: ThemeMode) => setRawTheme(next);

  return (
    <PreferencesContext.Provider value={{ locale, setLocale, theme, setTheme }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
