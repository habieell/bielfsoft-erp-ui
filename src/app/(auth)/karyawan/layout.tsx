'use client';

import React from 'react';
import PageHeading from '@/layout/page-heading';
import { Card } from '@/components/ui/card';

export default function KaryawanLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <PageHeading
        title="Karyawan"
        description="Kelola data pegawai, kontrak, KPI, struktur, dan dokumen."
      />
      <Card className="p-4 md:p-6">{children}</Card>
    </div>
  );
}
