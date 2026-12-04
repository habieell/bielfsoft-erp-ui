import { RoleGuard } from '@/auth/guard';
import HolidayPage from '@/features/perusahaan/pages/holiday/HolidayPage';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <HolidayPage />
    </RoleGuard>
  );
}
