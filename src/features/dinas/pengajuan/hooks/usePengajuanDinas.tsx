// ui-hris/src/features/dinas/pengajuan/hooks/usePengajuanDinas.tsx
'use client';

import type React from 'react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuthContext } from '@/auth/hooks';
import {
  getMyBusinessTrips,
  getBusinessTripsToApprove,
  getFinanceBusinessTrips,
} from '@/api/dinas';
import type {
  BusinessTrip,
  BusinessTripListResponse,
  BusinessTripListQuery,
  SortOrder,
} from '@/types/dinas';

/* ================== Types ================== */

export type PagerSort = BusinessTripListQuery['sort'];
export type PagerOrder = SortOrder;

export type Pager = {
  page: number;
  perPage: number;
  status?: string;
  sort: PagerSort;
  order: PagerOrder;
  search?: string;
};

export type PengajuanDinasSectionProps = {
  rows: BusinessTrip[];
  meta?: BusinessTripListResponse['meta'];
  loading: boolean;
  error: any;

  page: number;
  perPage: number;
  status?: string;
  sort: PagerSort;
  order: PagerOrder;

  onChangePage: (n: number) => void;
  onChangePerPage: (n: number) => void;
  onChangeStatus: (s?: string) => void;
  onChangeSort: (s: PagerSort, o: PagerOrder) => void;
  onRefresh: () => void;
};

/* ================== Lazy sections (typed) ================== */

const EmployeeSection = lazy(
  () => import('../components/sections/EmployeeSection')
) as unknown as React.LazyExoticComponent<React.ComponentType<PengajuanDinasSectionProps>>;

const AdminSection = lazy(
  () => import('../components/sections/AdminSection')
) as unknown as React.LazyExoticComponent<React.ComponentType<PengajuanDinasSectionProps>>;

const FinanceSection = lazy(
  () => import('../../finance/pengajuan/components/sections/FinanceSection')
) as unknown as React.LazyExoticComponent<React.ComponentType<PengajuanDinasSectionProps>>;

/* ================== Generic data hook ================== */

export function useBusinessTripList(fetcher: (p: Pager) => Promise<BusinessTripListResponse>) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<PagerSort>('created_at');
  const [order, setOrder] = useState<PagerOrder>('DESC');
  const [search, setSearch] = useState<string>('');

  const [rows, setRows] = useState<BusinessTrip[]>([]);
  const [meta, setMeta] = useState<BusinessTripListResponse['meta'] | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [rev, setRev] = useState(0);

  const params: Pager = useMemo(
    () => ({ page, perPage, status, sort, order, search }),
    [page, perPage, status, sort, order, search]
  );

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetcher(params);
        if (!alive) return;
        setRows(res?.data || []);
        setMeta(res?.meta);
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
  const onChangeSort = useCallback((s: PagerSort, o: PagerOrder) => {
    setSort((s ?? 'created_at') as PagerSort);
    setOrder((o ?? 'DESC') as PagerOrder);
    setPage(1);
  }, []);
  const onChangeSearch = useCallback((q: string) => {
    setSearch(q);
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
    search,
    onChangePage,
    onChangePerPage,
    onChangeStatus,
    onChangeSort,
    onChangeSearch,
    onRefresh,
  };
}

/* ========== LIST: EMPLOYEE ========== */

export function usePengajuanDinasEmployeeList() {
  const fetcher = useCallback(
    (p: Pager) =>
      getMyBusinessTrips({
        page: p.page,
        perPage: p.perPage,
        status: p.status,
        sort: p.sort,
        order: p.order,
        search: p.search,
      }),
    []
  );

  return useBusinessTripList(fetcher);
}

/* ========== LIST: APPROVAL (ADMIN/HR/MANAGER) ========== */

export function usePengajuanDinasApprovalList() {
  const fetcher = useCallback(
    (p: Pager) =>
      getBusinessTripsToApprove({
        page: p.page,
        perPage: p.perPage,
        status: p.status,
        sort: p.sort,
        order: p.order,
        search: p.search,
        onlyPending: true,
      }),
    []
  );

  return useBusinessTripList(fetcher);
}

/* ========== LIST: FINANCE ========== */

export function usePengajuanDinasFinanceList() {
  const fetcher = useCallback(
    (p: Pager) =>
      getFinanceBusinessTrips({
        page: p.page,
        perPage: p.perPage,
        status: p.status,
        sort: p.sort,
        order: p.order,
        search: p.search,
        type: 'request_me',
      }),
    []
  );

  return useBusinessTripList(fetcher);
}

/* ========== Containers per role ========== */

function EmployeeListContainer() {
  const data = usePengajuanDinasEmployeeList();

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

function AdminListContainer() {
  const data = usePengajuanDinasApprovalList();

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

function FinanceListContainer() {
  const data = usePengajuanDinasFinanceList();

  return (
    <Suspense fallback={null}>
      <FinanceSection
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

/* ========== Public hook ========== */

export function usePengajuanDinas() {
  const { user } = useAuthContext();

  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<ReactNode>(null);

  useEffect(() => {
    if (!user) {
      setSection(null);
      setLoading(true);
      return;
    }

    const role = String((user as any)?.role || '').toUpperCase();

    if (role === 'FINANCE') {
      setSection(<FinanceListContainer />);
    } else if (role === 'ADMIN' || role === 'HR' || role === 'OWNER') {
      setSection(<AdminListContainer />);
    } else {
      setSection(<EmployeeListContainer />);
    }

    setLoading(false);
  }, [user]);

  return { section, loading };
}

export default usePengajuanDinas;
