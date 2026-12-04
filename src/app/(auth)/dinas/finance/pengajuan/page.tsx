// ui-hris/src/app/(auth)/dinas/finance/pengajuan/page.tsx
import type { Metadata } from 'next';

import { RoleGuard } from '@/auth/guard';
import FinanceSection from '@/features/dinas/finance/pengajuan/components/sections/FinanceSection';

export const metadata: Metadata = {
  title: 'Pengajuan Dinas (Finance)',
};

export default function Page() {
  return (
    <RoleGuard allowed={['FINANCE']}>
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
        <FinanceSection />
      </div>
    </RoleGuard>
  );
}
