'use client';

import { Button } from '@/components/ui/button';
import { IDepartment } from '@/types/company';
import { useRouter } from 'next/navigation';
import { useGetOneDepartment } from '@/api/company';
import DepartmentNav from '../../../nav/DepartmentNav';

interface Props {
  DepartmentId: string;
}

export default function DepartmentDynamic({ DepartmentId }: Props) {
  const router = useRouter();

  const { department, departmentLoading } = useGetOneDepartment(DepartmentId) as {
    department: IDepartment | null;
    departmentLoading: boolean;
    departmentError: boolean;
  };

  /* =========================
      LOADING & ERROR STATE
  ============================ */

  if (departmentLoading) {
    return (
      <div className="text-muted-foreground py-10 text-center text-sm">
        Memuat data departemen & karyawan...
      </div>
    );
  }

  /* =========================
      DATA TIDAK ADA
  ============================ */
  if (!department) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground text-sm">
          Departemen tidak ditemukan atau gagal dimuat.
        </p>
        <Button variant="outline-general" onClick={() => router.back()}>
          ← Kembali
        </Button>
      </div>
    );
  }

  /* =========================
      DI SINI department PASTI ADA
  ============================ */

  /* =========================
           UI UTAMA
  ============================ */

  return (
    <div className="space-y-8">
      {/* ================= HEADER ================= */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Perusahaan: {department.office?.name ?? '—'}</h2>
          <h3 className="text-lg font-semibold">Departemen: {department.name ?? '—'}</h3>
        </div>

        <Button variant="outline-general" onClick={() => router.back()}>
          ← Kembali
        </Button>
      </div>

      {/* ================= TAB NAV ================= */}
      <DepartmentNav departmentId={DepartmentId} />
    </div>
  );
}
