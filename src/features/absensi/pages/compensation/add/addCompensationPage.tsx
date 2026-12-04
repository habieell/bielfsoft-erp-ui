// ui-hris/src/features/absensi/pages/compensation/add/AddCompensationPage.tsx
'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { paths } from '@/routes/paths';

import CompensationForm from '../components/forms/CompensationForm';

export default function AddCompensationPage() {
  const router = useRouter();

  return (
    <div className="container space-y-4 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-lg font-semibold text-black">Tambah Compensation Event</div>
          <div className="text-sm font-medium text-black/50">Buat event kompensasi baru.</div>
        </div>

        <Button
          variant="outline-general"
          className="h-10 w-fit gap-2 rounded-2xl"
          onClick={() => router.push(paths.absensi.compensation.root)}
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Button>
      </div>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <CompensationForm
          mode="create"
          onCancel={() => router.push(paths.absensi.compensation.root)}
          onSuccess={() => router.push(paths.absensi.compensation.root)}
        />
      </Card>
    </div>
  );
}
