// src/features/karyawan/EmployeeContractDetail.tsx
'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { FileText, ArrowLeft, Plus, Eye, Building2, Trash2 } from 'lucide-react';
import { useGetAllContractByUser } from '@/api/contract';
import { encodeId } from '@/utils/encode';
import { paths } from '@/routes/paths';
import { usePermission } from '@/auth/permission/use-permission';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { deleteContract } from '@/api/contract';
import { formatDateLong, formatDateShort } from '@/utils/datetime';
import { Badge } from '@/components/ui/badge';
import PreviewPhoto from '@/components/ui/preview-photo';
import Avatar from '@/components/ui/Avatar';

import { useGetOneUser } from '@/api/employee';

interface Props {
  employeeId: string;
}

export default function EmployeeContractDetail({ employeeId }: Props) {
  const router = useRouter();
  const alert = useAlert();
  const { canCreate, canDelete } = usePermission();
  const { contracts, lastContract, contractType, mulaiBekerja, lamaBekerjaHari, contractsLoading } =
    useGetAllContractByUser(employeeId);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const { user } = useGetOneUser(employeeId);

  // derive employee info from first contract if available
  const employee = useMemo(() => {
    const c = contracts[0];
    if (c?.user) {
      return {
        id: c.user.id,
        first_name: c.user.first_name,
        last_name: c.user.last_name,
        name: `${c.user.first_name ?? ''} ${c.user.last_name ?? ''}`.trim(),
        avatar: (c.user as any).photo_url ?? '/images/avatar.svg',
        company: c.company?.name ?? '-',
        department: c.department?.name ?? '-',
        position: c.position?.name ?? '-',
        office: c.office?.name ?? '-',
      };
    }
    return null;
  }, [contracts]);

  // HANDLE
  const handleDelete = async (id: string) => {
    alert.confirm(`Yakin ingin menghapus kontrak ini ?`, async () => {
      const res = await deleteContract(id);
      if (res.success) {
        alert.success('Kontrak berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="outline-general"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft size={16} />
          Kembali
        </Button>
        <h1 className="text-2xl font-semibold">Detail Kontrak Karyawan</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Profile card */}
        <Card className="col-span-1 p-4">
          <div className="flex items-center gap-4">
            <div className="relative h-24 w-24 overflow-hidden rounded-full bg-gray-100">
              <Avatar
                src={user?.photo_url || '/images/avatar.svg'}
                alt={user?.nickname || 'nickname'}
                size={96}
                className="cursor-pointer transition hover:scale-105"
                onClick={() => setPhotoModalOpen(true)}
              />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">{employee?.name ?? '—'}</h2>
                <span className="text-xs">({contracts.length} kontrak)</span>
              </div>
              <p className="text-muted-foreground text-sm">• {employee?.position ?? '-'}</p>
              <p className="text-muted-foreground text-sm">• {employee?.department ?? '-'}</p>
              <p className="text-sm">• {employee?.company ?? '-'}</p>
              <p className="text-sm">• {employee?.office ?? '-'}</p>
            </div>
          </div>

          <div className="mt-4 text-sm">
            <div>
              <strong>Status:</strong>{' '}
              <span
                className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
                  lastContract ? 'bg-emerald-100 text-emerald-800' : 'bg-red-50 text-red-700'
                }`}
              >
                {lastContract ? 'Active' : 'No Active Contract'}
              </span>
            </div>

            <div className="mt-3 space-y-1 border-t pt-3 text-xs">
              <div>
                <strong>Lama Bekerja:</strong>{' '}
                {lamaBekerjaHari !== null ? `${lamaBekerjaHari} hari` : '—'}
              </div>
              <div>
                <strong>Mulai Bekerja:</strong>{' '}
                {mulaiBekerja ? formatDateLong(mulaiBekerja.toISOString()) : '—'}
              </div>
            </div>
          </div>
        </Card>
        {/* Active contract card */}
        <Card className="col-span-2 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText size={20} className="text-blue-600" />
              <div>
                <div className="text-sm font-semibold">Kontrak Aktif Saat Ini</div>
                <div className="text-muted-foreground text-xs">
                  Ringkasan kontrak yang sedang berjalan
                </div>
              </div>
            </div>
            <div className="text-sm">
              <Badge
                variant={
                  contractType === 'KARTAP'
                    ? 'blue'
                    : contractType === 'PKWT'
                      ? 'pending'
                      : 'default'
                }
                size="small"
              >
                {contractType ?? '—'}
              </Badge>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {lastContract ? (
              <>
                <div>
                  <div className="text-xs">Periode</div>
                  <div className="text-sm font-medium">
                    {lastContract?.start_date ? formatDateLong(lastContract.start_date) : '—'} —{' '}
                    {lastContract?.end_date ? formatDateLong(lastContract.end_date) : '—'}
                  </div>
                </div>

                <div>
                  <div className="text-xs">Sisa</div>
                  <div className="text-sm font-medium">
                    {lastContract?.sisa_kontrak !== null && lastContract?.sisa_kontrak !== undefined
                      ? `${lastContract.sisa_kontrak} hari`
                      : '—'}
                  </div>
                </div>

                <div>
                  <div className="text-xs">Durasi</div>
                  <div className="text-sm font-medium">
                    {lastContract?.durasi_kontrak ? `${lastContract.durasi_kontrak} hari` : '—'}
                  </div>
                </div>

                {/* extra details */}
                <div className="mt-2 md:col-span-3">
                  <div className="text-xs">Bank</div>
                  <div className="text-sm">
                    {lastContract.bank_name ?? '—'} • {lastContract.bank_account_no ?? '—'}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm text-gray-500 italic md:col-span-3">
                Tidak ada kontrak aktif saat ini.
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-end gap-2">
            {canCreate('CONTRACT') && (
              <Button variant="black">
                <Link
                  href={`${paths.karyawan.kontrak.promotion}`}
                  className="flex items-center gap-1"
                >
                  <Plus size={20} className="text-blue-600" />
                  Buat Kontrak Baru
                </Link>
              </Button>
            )}
            {lastContract && (
              <Button size="small" variant="outline-general">
                <Link
                  href={`${paths.karyawan.kontrak.listContract}/${encodeId(lastContract.id)}`}
                  className="flex items-center gap-1"
                >
                  <Eye className="h-4 w-4" />
                  Lihat Detail Kontrak
                </Link>
              </Button>
            )}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b p-4">
          <div className="text-sm font-medium">Riwayat Kontrak</div>
          <div className="text-muted-foreground text-xs">
            Semua kontrak karyawan (urut terbaru → lama)
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]">No</TableHead>
                <TableHead>Mulai</TableHead>
                <TableHead>Berakhir</TableHead>
                <TableHead>Durasi</TableHead>
                <TableHead>Sisa</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[160px] text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {contractsLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-20 text-center">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : contracts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-20 text-center">
                    Belum ada kontrak.
                  </TableCell>
                </TableRow>
              ) : (
                contracts.map((c, i) => (
                  <TableRow key={c.id} className="border-t">
                    <TableCell>{i + 1}</TableCell>

                    <TableCell>{c.start_date ? formatDateShort(c.start_date) : '—'}</TableCell>

                    <TableCell>{c.end_date ? formatDateShort(c.end_date) : '—'}</TableCell>

                    <TableCell>{c.durasi_kontrak ? `${c.durasi_kontrak} hari` : '—'}</TableCell>

                    <TableCell>{c.sisa_kontrak ? `${c.sisa_kontrak} hari` : '—'}</TableCell>

                    <TableCell>
                      <span
                        className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${
                          c.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.status === 'INACTIVE'
                              ? 'bg-gray-100 text-gray-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.status}
                      </span>
                    </TableCell>

                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button size="small" variant="black">
                          <Link
                            href={`${paths.karyawan.kontrak.listContract}/${encodeId(c.id)}`}
                            className="flex items-center gap-1"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Link>
                        </Button>

                        {canDelete('CONTRACT') && (
                          <Button
                            size="small"
                            variant="destructive"
                            onClick={() => handleDelete(c.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Hapus
                          </Button>
                        )}

                        <Button
                          size="small"
                          variant="outline-general"
                          onClick={() =>
                            router.push(
                              `${paths.perusahaan.office}/${encodeId(c.office?.id ?? '')}`
                            )
                          }
                        >
                          <Building2 className="h-4 w-4" />
                          Office
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={user?.photo_url ?? '/images/avatar.svg'}
        alt={user?.nickname ?? 'nickname'}
      />
    </div>
  );
}
