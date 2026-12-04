'use client';

import React from 'react';
import { useGetAllContractByUser } from '@/api/contract';
import { paths } from '@/routes/paths';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, NotebookPen, Plus } from 'lucide-react';
import { usePermission } from '@/auth/permission/use-permission';
import { formatDateLong } from '@/utils/datetime';
import { encodeId } from '@/utils/encode';
import { Badge } from '@/components/ui/badge';

interface Props {
  userId: string;
}

export default function ContractPanel({ userId }: Props) {
  const { contracts, lastContract, contractType, lamaBekerjaHari, mulaiBekerja, contractsLoading } =
    useGetAllContractByUser(userId);

  const { canCreate } = usePermission();

  if (contractsLoading) {
    return <Skeleton className="h-40 w-full" />;
  }

  const totalContract = contracts.length;
  const isEmpty = totalContract === 0;

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-6">
        <NotebookPen size={32} className="mb-2 text-gray-500" />

        <p className="text-muted-foreground">Belum ada kontrak</p>

        {canCreate('CONTRACT') && (
          <Link href={paths.karyawan.kontrak.createContractRegular}>
            <Button className="mt-3" variant="outline-general">
              <Plus size={16} className="mr-2" />
              Buat Kontrak
            </Button>
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className="grid gap-6 p-6 md:grid-cols-3">
      {/* ======================
          CARD 1 - GAMBARAN UMUM
      ====================== */}

      <Card className="space-y-4 p-5">
        <div className="text-lg font-semibold">Gambaran Umum</div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Status</span>
            <span className="font-medium">{lastContract?.status ?? '-'}</span>
          </div>

          <div className="flex justify-between">
            <span>Tipe Kontrak</span>
            <span className="font-medium">{contractType ?? '-'}</span>
          </div>

          <div className="flex justify-between">
            <span>Jumlah Kontrak</span>
            <span className="font-medium">{totalContract}</span>
          </div>

          <div className="flex justify-between">
            <span>Kontrak Ke</span>
            <span className="font-medium">{lastContract ? totalContract : '-'}</span>
          </div>
        </div>

        <div className="space-y-2 border-t pt-3 text-sm">
          <div className="flex justify-between">
            <span>Mulai Bekerja</span>

            <span className="font-medium">
              {mulaiBekerja ? formatDateLong(mulaiBekerja.toISOString()) : '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Lama Bekerja</span>

            <span className="font-medium">{lamaBekerjaHari ?? '-'} hari</span>
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-5 md:col-span-2">
        <div className="flex items-center justify-between">
          <div className="text-lg font-semibold">Kontrak Terakhir</div>
          <div className="font-medium">
            <Badge
              variant={
                contractType === 'KARTAP' ? 'blue' : contractType === 'PKWT' ? 'pending' : 'default'
              }
              size="small"
            >
              {contractType ?? '—'}
            </Badge>
          </div>
        </div>
        {lastContract ? (
          <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
            <div>
              <div className="text-gray-500">Tanggal Mulai</div>
              <div className="font-medium">{formatDateLong(lastContract.start_date)}</div>
            </div>
            <div>
              <div className="text-gray-500">Tanggal Berakhir</div>

              <div className="font-medium">
                {lastContract?.end_date ? formatDateLong(lastContract.end_date) : '-'}
              </div>
            </div>

            <div>
              <div className="text-gray-500">Sisa Kontrak</div>

              <div className="font-medium">{lastContract.sisa_kontrak ?? '-'} hari</div>
            </div>

            <div>
              <div className="text-gray-500">Durasi Kontrak</div>

              <div className="font-medium">{lastContract.durasi_kontrak ?? '-'} hari</div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-gray-500 italic">Tidak ada kontrak aktif</div>
        )}
        <div className="flex justify-end">
          <Link href={`${paths.karyawan.kontrak.employee}/${encodeId(userId)}`}>
            <Button variant="black">
              <ArrowRight className="h-4 w-4" />
              Lihat Semua Kontrak
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
