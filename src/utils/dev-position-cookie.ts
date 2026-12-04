import { IS_DEV } from '@/config-global';

const KEY = 'DEV_POSITION_LEVEL';
const DEFAULT_LEVEL = 'STAFF';

export function setDevPositionLevel(level?: string) {
  if (!IS_DEV) return;

  const safeLevel = level || DEFAULT_LEVEL;

  document.cookie = `${KEY}=${safeLevel}; path=/`;
}

export function getDevPositionLevel(): string | null {
  if (!IS_DEV) return null;

  if (typeof window === 'undefined') {
    return null;
  }
  const match = document.cookie.match(new RegExp('(^| )' + KEY + '=([^;]+)'));

  return match ? match[2] : null;
}

export function clearDevPositionLevel() {
  if (!IS_DEV) return;
  document.cookie = `${KEY}=; Max-Age=0; path=/`;
}
