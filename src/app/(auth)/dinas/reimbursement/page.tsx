// ui-hris/src/app/(auth)/dinas/reimbursement/page.tsx
import { RoleGuard } from '@/auth/guard';
import ReuimbursementPage from '@/features/dinas/reimbursement/ReimbursementPage';

export default function Page() {
  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'FINANCE']}>
      <ReuimbursementPage />
    </RoleGuard>
  );
}
