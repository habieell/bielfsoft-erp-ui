'use client';

import PageHeading from '@/layout/page-heading';
import { Card } from '@/components/ui/card';

export default function AbsensiIzinLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <PageHeading
        title="Absensi & Izin"
        description="Pantau absensi harian, pengajuan izin, dan cuti."
      />
      <Card className="p-4 md:p-6">{children}</Card>
    </div>
  );
}
