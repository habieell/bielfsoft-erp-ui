// src/lib/clientStorage.ts
'use client';

/**
 * Safe localStorage.getItem — returns null on SSR or if the
 * Web Storage polyfill is broken (e.g. Node.js --localstorage-file
 * without a valid path, which is a known Next.js 15/Turbopack issue).
 */
export const getLocal = (key: string): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const setLocal = (key: string, value: string): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // silently ignore — storage unavailable (SSR polyfill or private mode)
  }
};
