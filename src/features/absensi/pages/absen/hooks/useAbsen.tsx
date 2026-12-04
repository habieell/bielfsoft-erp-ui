// ui-hris/src/features/absensi/pages/absen/hooks/useAbsen.tsx
'use client';

import { useAuthContext } from '@/auth/hooks';
import { usePermissionContext } from '@/auth/permission/permission.provider';
import { lazy, useEffect, useState } from 'react';
import { Users, UserCheck } from 'lucide-react';

const AdminSection = lazy(() => import('../components/sections/AdminSection'));
const EmployeeSection = lazy(() => import('../components/sections/EmployeeSection'));

function AttendanceDualView({ defaultTab }: { defaultTab: 'me' | 'company' }) {
  const [tab, setTab] = useState<'me' | 'company'>(defaultTab);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div>
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Mode Tampilan Kehadiran
          </p>
          <p className="text-xs text-slate-500">
            Pilih antara absensi pribadi Anda atau pemantauan kehadiran seluruh karyawan.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('me')}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'me'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            Absensi Saya
          </button>
          <button
            type="button"
            onClick={() => setTab('company')}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'company'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Rekap Karyawan
          </button>
        </div>
      </div>

      {tab === 'company' ? <AdminSection /> : <EmployeeSection />}
    </div>
  );
}

export function useAbsen() {
  const { user } = useAuthContext();
  const { positionLevel } = usePermissionContext();
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<React.ReactNode>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const timer = setTimeout(() => {
      const role = (user.role || 'EMPLOYEE').toUpperCase();
      const canMonitorCompany =
        role === 'ADMIN' ||
        role === 'OWNER' ||
        role === 'HR' ||
        role === 'FINANCE' ||
        positionLevel === 'DIRECTOR' ||
        positionLevel === 'OWNER';

      const defaultTab = role === 'ADMIN' || role === 'HR' || role === 'OWNER' ? 'company' : 'me';

      const selected = canMonitorCompany ? (
        <AttendanceDualView defaultTab={defaultTab} />
      ) : (
        <EmployeeSection />
      );

      setSection(selected);
      setLoading(false);
    }, 200);

    return () => clearTimeout(timer);
  }, [user, positionLevel]);

  return { section, loading };
}
