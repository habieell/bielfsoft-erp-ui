'use client';

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type ComponentType,
} from 'react';

import { useAuthContext } from '@/auth/hooks';
import { getMyRequestLeaves, type LeaveListResponse } from '@/api/leave';
import { useCutiData, type Pager } from '../../hooks/useCuti';

/* ================== LIST DATA (request-me) ================== */

export function useCutiPersetujuanList() {
  const fetcher = useCallback((p: Pager): Promise<LeaveListResponse> => {
    return getMyRequestLeaves({
      page: p.page,
      per_page: p.perPage,
      status: p.status,
      sort: p.sort,
      order: p.order,
    });
  }, []);

  // struktur return-nya sama persis dengan usePermitData / useCutiData lain:
  // { rows, meta, loading, error, page, perPage, status, sort, order, onChangePage, ... }
  return useCutiData(fetcher);
}

/* ================== LAZY VIEW (opsional, via hook useCutiPersetujuan) ================== */

// ambil named export ManagerSection kalau ada, kalau tidak pakai default
const ManagerSectionLazy = lazy(() =>
  import('../components/sections/ManagerSection').then((m: any) => ({
    default: m.ManagerSection ?? m.default,
  }))
);

// paksa props any supaya fleksibel dipanggil dari hook
const ManagerSection = ManagerSectionLazy as ComponentType<any>;

/* ================== PUBLIC HOOK UNTUK PAGE (versi dengan access control) ================== */

export function useCutiPersetujuan(): {
  section: ReactNode;
  loading: boolean;
  canAccess: boolean;
} {
  const { user } = useAuthContext();
  const [section, setSection] = useState<ReactNode>(null);
  const [loading, setLoading] = useState(true);

  // simple role check di sini (ADMIN / HR / MANAGER / SUPERVISOR boleh akses)
  const canAccess = useMemo(() => {
    const role = (user?.role || '').toString().toUpperCase();
    return ['ADMIN', 'HR', 'MANAGER', 'SUPERVISOR'].includes(role);
  }, [user]);

  useEffect(() => {
    if (!user) return;

    setLoading(true);

    if (!canAccess) {
      setSection(null);
      setLoading(false);
      return;
    }

    const ListContainer = () => {
      const data = useCutiPersetujuanList();

      return (
        <Suspense fallback={null}>
          <ManagerSection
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
    };

    setSection(<ListContainer />);
    setLoading(false);
  }, [user, canAccess]);

  return { section, loading, canAccess };
}

export default useCutiPersetujuan;
