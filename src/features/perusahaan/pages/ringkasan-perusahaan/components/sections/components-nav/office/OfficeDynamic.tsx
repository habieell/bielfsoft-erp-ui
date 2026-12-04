'use client';

import { Button } from '@/components/ui/button';
import { IOffice } from '@/types/company';
import { useRouter } from 'next/navigation';
import { useGetAllUsersPrimary } from '@/api/employee';
import { useGetOneOffice } from '@/api/company';
import OfficeNav from '../../../nav/OfficeNav';

interface Props {
  OfficeId: string;
}

export default function OfficeDynamic({ OfficeId }: Props) {
  const router = useRouter();

  const { office, officeLoading, officeError } = useGetOneOffice(OfficeId) as {
    office: IOffice | null;
    officeLoading: boolean;
    officeError: boolean;
  };

  useGetAllUsersPrimary({
    page: 1,
    perPage: 50,
  });

  if (officeLoading) {
    return (
      <div className="text-muted-foreground py-10 text-center text-sm">Memuat data kantor...</div>
    );
  }

  if (officeError || !office) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground text-sm">Cabang tidak ditemukan atau gagal dimuat.</p>
        <Button variant="outline-general" onClick={() => router.back()}>
          ← Kembali
        </Button>
      </div>
    );
  }

  // Format alamat
  const addressText =
    office.address && typeof office.address === 'object'
      ? [
          office.address.street,
          office.address.village,
          office.address.sub_district,
          office.address.city,
          office.address.province,
          office.address.country,
          office.address.postal_code,
        ]
          .filter(Boolean)
          .join(', ')
      : office.address || '—';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Perusahaan : {office.company?.name ?? '—'}</h2>
          <h3 className="text-lg font-semibold">Kantor : {office.name}</h3>

          <p className="text-muted-foreground text-sm">{addressText}</p>
        </div>

        <Button variant="outline-general" onClick={() => router.back()}>
          ← Kembali
        </Button>
      </div>

      {/* Table Karyawan */}
      <OfficeNav officeId={OfficeId} />
    </div>
  );
}
