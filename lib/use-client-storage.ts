'use client';

import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_EVENT = 'vz-profile-storage';

function subscribe(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const onStorage = () => callback();
  window.addEventListener('storage', onStorage);
  window.addEventListener(STORAGE_EVENT, onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(STORAGE_EVENT, onStorage);
  };
}

export function useStoredString(
  key: string,
  fallback: string
): [string, (next: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key) ?? fallback;
      } catch {
        return fallback;
      }
    },
    () => fallback
  );

  const setValue = useCallback(
    (next: string) => {
      try {
        window.localStorage.setItem(key, next);
        window.dispatchEvent(new Event(STORAGE_EVENT));
      } catch {
        // Ignore storage quota/restriction errors
      }
    },
    [key]
  );

  return [value, setValue];
}

const EMPTY_LIST_RAW = '[]';

export function useStoredStringList(
  key: string
): [string[], (updater: (prev: string[]) => string[]) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key) ?? EMPTY_LIST_RAW;
      } catch {
        return EMPTY_LIST_RAW;
      }
    },
    () => EMPTY_LIST_RAW
  );

  let items: string[] = [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      items = parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    items = [];
  }

  const updateList = useCallback(
    (updater: (prev: string[]) => string[]) => {
      try {
        const currentRaw = window.localStorage.getItem(key) ?? EMPTY_LIST_RAW;
        const parsed = JSON.parse(currentRaw);
        const current = Array.isArray(parsed)
          ? parsed.filter((x): x is string => typeof x === 'string')
          : [];
        const next = updater(current);
        window.localStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(new Event(STORAGE_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [key]
  );

  return [items, updateList];
}
