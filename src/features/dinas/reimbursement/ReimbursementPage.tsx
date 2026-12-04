'use client';

import { useMemo, useState, useCallback } from 'react';
import { useAuthContext } from '@/auth/hooks';

import { useReimbursementList } from '@/features/dinas/reimbursement/hooks/useReimbursementList';
import EmployeeSection from '@/features/dinas/reimbursement/components/sections/EmployeeSection';
import FinanceSection from '@/features/dinas/reimbursement/components/sections/FinanceSection';
import type { SortOrder } from '@/types/reimbursement';

function isFinanceRole(role?: string) {
  const r = String(role ?? '').toUpperCase();
  return r === 'FINANCE' || r === 'ADMIN' || r === 'HR';
}

export default function ReimbursementPage() {
  const { user } = useAuthContext();
  const finance = isFinanceRole(user?.role);

  // pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // server filters
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [from, setFrom] = useState<string | undefined>(undefined);
  const [to, setTo] = useState<string | undefined>(undefined);

  // sort
  const [sort, setSort] = useState('created_at');
  const [order, setOrder] = useState<SortOrder>('desc');

  const query = useMemo(
    () => ({ page, perPage, status, search, from, to, sort, order }),
    [page, perPage, status, search, from, to, sort, order]
  );

  const { rows, meta, loading, error, isValidating, refresh } = useReimbursementList(query);

  const onChangePage = useCallback((n: number) => setPage(Math.max(1, n)), []);
  const onChangePerPage = useCallback((n: number) => {
    const x = Number(n);
    setPerPage(Number.isFinite(x) && x > 0 ? x : 10);
    setPage(1);
  }, []);
  const onChangeStatus = useCallback((s?: string) => {
    setStatus(s || undefined);
    setPage(1);
  }, []);
  const onChangeSearch = useCallback((v?: string) => {
    setSearch(v || undefined);
    setPage(1);
  }, []);
  const onChangeDateRange = useCallback((f?: string, t?: string) => {
    setFrom(f || undefined);
    setTo(t || undefined);
    setPage(1);
  }, []);
  const onChangeSort = useCallback((s?: string, o?: SortOrder) => {
    setSort(s ?? 'created_at');
    setOrder(o ?? 'desc');
    setPage(1);
  }, []);

  const Section = finance ? FinanceSection : EmployeeSection;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-3 sm:px-0">
      <Section
        rows={rows}
        meta={meta}
        loading={!!loading || !!isValidating}
        error={error}
        page={page}
        perPage={perPage}
        status={status}
        search={search}
        from={from}
        to={to}
        sort={sort}
        order={order}
        onChangePage={onChangePage}
        onChangePerPage={onChangePerPage}
        onChangeStatus={onChangeStatus}
        onChangeSearch={onChangeSearch}
        onChangeDateRange={onChangeDateRange}
        onChangeSort={onChangeSort}
        onRefresh={refresh}
      />
    </div>
  );
}
