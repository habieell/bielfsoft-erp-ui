import { Suspense } from 'react';
import NewRequest from '@/features/erp/NewRequest';
export default function Page() {
  return (
    <Suspense fallback={<p>Memuat formulir…</p>}>
      <NewRequest />
    </Suspense>
  );
}
