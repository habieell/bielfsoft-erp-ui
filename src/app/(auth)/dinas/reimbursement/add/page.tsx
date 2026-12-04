// ui-hris/src/app/(auth)/dinas/reimbursement/add/page.tsx
import { RoleGuard } from '@/auth/guard';
import AddReimbursementPage from '@/features/dinas/reimbursement/components/add/AddReimbursementPage';

export default function Page() {
  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN']}>
      <AddReimbursementPage />
    </RoleGuard>
  );
}
