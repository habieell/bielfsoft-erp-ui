// ui-hris/src/features/absensi/pages/izin/persetujuan/IzinPersetujuanPage.tsx

'use client';

import { Suspense } from 'react';
import { useIzinPersetujuanList } from './hooks/useIzinPersetujuan';
import ManagerSection from './components/sections/ManagerSection';

export default function IzinPersetujuanPage() {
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
}
