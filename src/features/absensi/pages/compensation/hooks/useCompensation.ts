// ui-hris/src/features/absensi/pages/compensation/hooks/useCompensation.ts
'use client';

import { useCallback, useMemo, useState } from 'react';
import type { BaseListParams } from '@/types/api';
import type { CompensationEvent } from '@/types/compensation';
import { useGetAllCompensationEvents } from '@/api/compensation';

export type CompensationListState = BaseListParams & {
  office_id?: string;
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
  sort?: string;
  order?: 'asc' | 'desc';
};

type ApiCompensationListQuery = {
  page: number;
  per_page: number;
  search?: string;
  office_id?: string;
  from?: string;
  to?: string;
  sort?: string;
  order?: 'asc' | 'desc';
};

export function useCompensation(initial?: Partial<CompensationListState>) {
  const [page, setPage] = useState(initial?.page ?? 1);
  const [perPage, setPerPage] = useState(initial?.perPage ?? 10);
  const [search, setSearch] = useState(initial?.search ?? '');

  const [officeId, setOfficeId] = useState(initial?.office_id ?? '');
  const [from, setFrom] = useState(initial?.from ?? '');
  const [to, setTo] = useState(initial?.to ?? '');

  const [sort, setSort] = useState(initial?.sort ?? '');
  const [order, setOrder] = useState<NonNullable<CompensationListState['order']>>(
    initial?.order ?? 'desc'
  );

  // ✅ map ke format backend/Postman
  const apiQuery: ApiCompensationListQuery = useMemo(
    () => ({
      page,
      per_page: perPage,
      search: search?.trim() ? search.trim() : undefined,
      office_id: officeId || undefined,
      from: from || undefined,
      to: to || undefined,
      sort: sort || undefined,
      order,
    }),
    [page, perPage, search, officeId, from, to, sort, order]
  );

  const {
    compensationEvents,
    meta,
    compensationEventsLoading,
    compensationEventsError,
    refreshCompensationEvents,
  } = useGetAllCompensationEvents(apiQuery as any);

  const resetFilters = useCallback(() => {
    setPage(1);
    setSearch('');
    setOfficeId('');
    setFrom('');
    setTo('');
    setSort('');
    setOrder('desc');
  }, []);

  const onSearch = useCallback((value: string) => {
    setPage(1);
    setSearch(value);
  }, []);

  const onOffice = useCallback((value: string) => {
    setPage(1);
    setOfficeId(value);
  }, []);

  const onDateRange = useCallback((nextFrom: string, nextTo: string) => {
    setPage(1);
    setFrom(nextFrom);
    setTo(nextTo);
  }, []);

  const onSort = useCallback((nextSort: string, nextOrder: 'asc' | 'desc') => {
    setPage(1);
    setSort(nextSort);
    setOrder(nextOrder);
  }, []);

  const onPerPage = useCallback((n: number) => {
    setPage(1);
    setPerPage(n);
  }, []);

  return {
    items: (compensationEvents || []) as CompensationEvent[],
    meta,

    loading: compensationEventsLoading,
    error: compensationEventsError,

    page,
    perPage,
    search,
    officeId,
    from,
    to,
    sort,
    order,

    setPage,
    setPerPage: onPerPage,
    setSearch: onSearch,
    setOfficeId: onOffice,
    setDateRange: onDateRange,
    setSort: onSort,
    resetFilters,
    refresh: refreshCompensationEvents,
  };
}
