// src/features/absensi/pages/izin/hooks/useIzin.tsx
'use client';
import type React from 'react';

import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuthContext } from '@/auth/hooks';
import { getIzinMe, getIzinListAdmin } from '@/api/izin';
import type { Izin, IzinListResponse } from '@/types/izin';

/* ================== Lazy views ================== */
const EmployeeSection = lazy(() => import('../components/sections/EmployeeSection'));
const AdminSection = lazy(() => import('../components/sections/AdminSection'));

/* ================== Types ================== */
export type Pager = {
  page: number;
  perPage: number;
  status?: string;
  sort: string;
  order: 'asc' | 'desc';
};

/* ================== Generic data hook ================== */
export function usePermitData(fetcher: (p: Pager) => Promise<IzinListResponse>) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');

  const [rows, setRows] = useState<Izin[]>([]);
  const [meta, setMeta] = useState<IzinListResponse['meta'] | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [rev, setRev] = useState(0); // manual refresh

  const params: Pager = useMemo(
    () => ({ page, perPage, status, sort, order }),
    [page, perPage, status, sort, order]
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetcher(params);
        if (!alive) return;
        setRows(res.data || []);
        setMeta(res.meta);
      } catch (e) {
        if (!alive) return;
        setError(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [params, fetcher, rev]);

  const onChangePage = useCallback((n: number) => setPage(n), []);
  const onChangePerPage = useCallback((n: number) => {
    setPerPage(n);
    setPage(1);
  }, []);
  const onChangeStatus = useCallback((s?: string) => {
    setStatus(s);
    setPage(1);
  }, []);
  const onChangeSort = useCallback((s: string, o: 'asc' | 'desc') => {
    setSort(s);
    setOrder(o);
    setPage(1);
  }, []);
  const onRefresh = useCallback(() => setRev((x) => x + 1), []);

  return {
    rows,
    meta,
    loading,
    error,
    page,
    perPage,
    status,
    sort,
    order,
    onChangePage,
    onChangePerPage,
    onChangeStatus,
    onChangeSort,
    onRefresh,
  };
}

/* ========= HOOK LIST UNTUK EMPLOYEE ========= */
export function useIzinList() {
  const fetcher = useCallback((p: Pager) => {
    return getIzinMe({
      page: p.page,
      per_page: p.perPage,
      status: p.status,
      sort: p.sort,
      order: p.order,
    });
  }, []);

  return usePermitData(fetcher);
}

/* ========= HOOK LIST UNTUK ADMIN / HR (semua izin) ========= */
export function useIzinListAdmin() {
  const fetcher = useCallback((p: Pager) => {
    return getIzinListAdmin({
      page: p.page,
      per_page: p.perPage,
      status: p.status,
      sort: p.sort,
      order: p.order,
    });
  }, []);

  return usePermitData(fetcher);
}

/* ========= Employee List Container ========= */
function EmployeeListContainer() {
  const data = useIzinList();

  return (
    <Suspense fallback={null}>
      <EmployeeSection
        rows={data.rows}
        meta={data.meta}
        loading={data.loading}
        error={data.error}
        page={data.page}
        perPage={data.perPage}
        status={data.status}
        sort={data.sort}
        order={data.order}
        onChangePage={data.onChangePage}
        onChangePerPage={data.onChangePerPage}
        onChangeStatus={data.onChangeStatus}
        onChangeSort={data.onChangeSort}
        onRefresh={data.onRefresh}
      />
    </Suspense>
  );
}

/* ========= Admin List Container ========= */
function AdminListContainer() {
  const data = useIzinListAdmin();

  return (
    <Suspense fallback={null}>
      <AdminSection
        rows={data.rows}
        meta={data.meta}
        loading={data.loading}
        error={data.error}
        page={data.page}
        perPage={data.perPage}
        status={data.status}
        sort={data.sort}
        order={data.order}
        onChangePage={data.onChangePage}
        onChangePerPage={data.onChangePerPage}
        onChangeStatus={data.onChangeStatus}
        onChangeSort={data.onChangeSort}
        onRefresh={data.onRefresh}
      />
    </Suspense>
  );
}

/* ========= Public Hook: pilih section by role ========= */
export function useIzin() {
  const { user } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<ReactNode>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    if (user.role === 'ADMIN' || user.role === 'HR' || user.role === 'OWNER') {
      setSection(<AdminListContainer />);
    } else {
      setSection(<EmployeeListContainer />);
    }

    setLoading(false);
  }, [user]);

  return { section, loading };
}

export default useIzin;
