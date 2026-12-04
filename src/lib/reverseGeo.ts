import { getLocal } from '@/utils/clientStorage';

const CACHE_KEY = 'revgeo-cache-v1';

type CacheMap = Record<string, string>;

function loadCache(): CacheMap {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(getLocal(CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveCache(cache: CacheMap) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {
      // silently ignore storage errors
    }
  }
}

export async function reverseGeocode(lat: number, lon: number): Promise<string> {
  const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  const cache = loadCache();

  if (cache[key]) return cache[key];

  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'jkerp-attendance/1.0',
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    cache[key] = 'Lokasi tidak diketahui';
    saveCache(cache);
    return cache[key];
  }

  const data = await res.json();

  let address: string =
    data?.address?.road ||
    data?.address?.neighbourhood ||
    data?.address?.suburb ||
    data?.address?.village ||
    data?.display_name ||
    'Lokasi tidak diketahui';

  // pendekin dikit
  address = address.replace(/, Indonesia/gi, '');
  address = address.replace(/, Banten/gi, '');

  cache[key] = address;
  saveCache(cache);

  return address;
}
