// ui-hris/src/features/absensi/pages/izin/persetujuan/hooks/useIzinPersetujuan.tsx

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
import { getIzinRequestMe } from '@/api/izin';
import type { IzinListResponse } from '@/types/izin';

import { usePermitData, type Pager } from '../../hooks/useIzin';
import { canSeeIzinApproval } from '@/layout/sidebar.config';

/* ================== LIST DATA (request-me) ================== */

export function useIzinPersetujuanList() {
  const fetcher = useCallback((p: Pager): Promise<IzinListResponse> => {
    return getIzinRequestMe({
      page: p.page,
      per_page: p.perPage,
      status: p.status,
      sort: p.sort,
      order: p.order,
    });
  }, []);

  return usePermitData(fetcher);
}

/* ================== LAZY VIEW ================== */

// ambil named export ManagerSection kalau ada, kalau nggak pakai default
const ManagerSectionLazy = lazy(() =>
  import('../components/sections/ManagerSection').then((m: any) => ({
    default: m.ManagerSection ?? m.default,
  }))
);

// paksa tipe props = any supaya TS nggak rewel waktu kita kirim rows/meta/dll
const ManagerSection = ManagerSectionLazy as ComponentType<any>;

/* ================== PUBLIC HOOK UNTUK PAGE ================== */

export function useIzinPersetujuan(): {
  section: ReactNode;
  loading: boolean;
  canAccess: boolean;
} {
  const { user } = useAuthContext();
  const [section, setSection] = useState<ReactNode>(null);
  const [loading, setLoading] = useState(true);

  const canAccess = useMemo(() => canSeeIzinApproval(user), [user]);

  useEffect(() => {
    if (!user) return;

    setLoading(true);

    if (!canAccess) {
      setSection(null);
      setLoading(false);
      return;
    }

    const ListContainer = () => {
      const data = useIzinPersetujuanList();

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
