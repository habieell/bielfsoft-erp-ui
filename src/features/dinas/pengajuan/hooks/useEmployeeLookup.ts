// ui-hris/src/features/dinas/pengajuan/hooks/useEmployeeLookup.ts
'use client';

import { useCallback, useRef } from 'react';
import axiosInstance, { endpoints } from '@/utils/axios';
import type { IUser } from '@/types/employee';

// ✅ FIX: generic T dipakai beneran biar ga "defined but never used"
type ApiList<T> = {
  data?: T[] | { data?: T[] } | any;
};

const norm = (v: any) => String(v ?? '').trim();

function normalizeList(body: ApiList<IUser> | any): IUser[] {
  const raw = (body as any)?.data ?? body;
  if (Array.isArray(raw)) return raw as IUser[];
  if (Array.isArray(raw?.data)) return raw.data as IUser[];
  return [];
}

export function useEmployeeLookup() {
  const cacheRef = useRef<Map<string, IUser | null>>(new Map());
  const inflightRef = useRef<Map<string, Promise<IUser | null>>>(new Map());

  const first = useCallback(async (keyword: string): Promise<IUser | null> => {
    const q = norm(keyword);
    if (!q) return null;

    if (cacheRef.current.has(q)) return cacheRef.current.get(q) ?? null;

    const inflight = inflightRef.current.get(q);
    if (inflight) return inflight;

    const p = (async () => {
      try {
        const res = await axiosInstance.get<ApiList<IUser>>(endpoints.user.byemployee, {
          params: { page: 1, per_page: 1, sort: 'created_at', order: 'desc', search: q },
        });

        const list = normalizeList(res.data);
        const u = list?.[0] ?? null;
        cacheRef.current.set(q, u);
        return u;
      } finally {
        inflightRef.current.delete(q);
      }
    })();

    inflightRef.current.set(q, p);
    return p;
  }, []);

  const search = useCallback(async (keyword: string, perPage = 10): Promise<IUser[]> => {
    const q = norm(keyword);
    if (!q) return [];

    const res = await axiosInstance.get<ApiList<IUser>>(endpoints.user.byemployee, {
      params: { page: 1, per_page: perPage, sort: 'created_at', order: 'desc', search: q },
    });

    return normalizeList(res.data);
  }, []);

  return { search, first };
}
