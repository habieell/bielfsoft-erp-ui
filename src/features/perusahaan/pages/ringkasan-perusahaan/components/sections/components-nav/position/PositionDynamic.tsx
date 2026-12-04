'use client';

import { Button } from '@/components/ui/button';
import { IPosition } from '@/types/company';
import { useRouter } from 'next/navigation';
import { useGetOnePosition } from '@/api/company';
import JobdeskPanel from '../jobdesk/index';

interface Props {
  PositionId: string;
}

export default function PositionDynamic({ PositionId }: Props) {
  const router = useRouter();

  const { position, positionLoading, positionError } = useGetOnePosition(PositionId) as {
    position: IPosition | null;
    positionLoading: boolean;
    positionError: boolean;
  };

  if (positionLoading) {
    return (
      <div className="text-muted-foreground py-10 text-center text-sm">Memuat data posisi...</div>
    );
  }

  if (positionError || !position) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground text-sm">Posisi tidak ditemukan atau gagal dimuat.</p>
        <Button variant="outline" onClick={() => router.back()}>
          ← Kembali
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">
            Posisi : {position.name ?? '—'} ({position?.position_level?.name})
          </h2>
          <p className="text-muted-foreground text-sm">Deskripsi : {position.description ?? '-'}</p>
        </div>

        <Button variant="outline-general" onClick={() => router.back()}>
          ← Kembali
        </Button>
      </div>

      {/* ✅ Jobdesk Panel */}
      <JobdeskPanel positionId={position.id} />
    </div>
  );
}
