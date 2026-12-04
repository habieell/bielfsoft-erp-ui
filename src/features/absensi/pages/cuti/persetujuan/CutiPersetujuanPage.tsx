'use client';

import { Suspense } from 'react';

import { useCutiPersetujuanList } from './hooks/useCutiPersetujuan';
import ManagerSection from './components/sections/ManagerSection';

export default function CutiPersetujuanPage() {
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
}
