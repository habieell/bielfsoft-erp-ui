'use client';
import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CalendarDays, Building2, User, Landmark, ArrowLeft, Pencil, Eye } from 'lucide-react';
import { useGetContractWithComponentAdmin, editContract, useGetOneContract } from '@/api/contract';
import { UpdateContractInfo, IContract } from '@/types/contract';
import Avatar from '@/components/ui/Avatar';
import PreviewPhoto from '@/components/ui/preview-photo';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { paths } from '@/routes/paths';
import { encodeId } from '@/utils/encode';
import ModalForm from '@/components/ui/modal-form';
import { useAlert } from '@/components/providers/alert-dialog-global';
import EditContractForm from '../sections/form/EditContract';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  detailId: string;
}

export default function ContractDetail({ detailId }: Props) {
  const router = useRouter();
  const { canEdit } = usePermission();
  const alert = useAlert();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const { contractOne } = useGetOneContract(detailId);
  const [editFormData, setEditFormData] = useState<UpdateContractInfo | null>(null);

  const [originalEditData, setOriginalEditData] = useState<UpdateContractInfo | null>(null);

  const { contract, components, totalSalary, loading, error, employee } =
    useGetContractWithComponentAdmin(detailId);

  if (loading) return <p className="mt-10 text-center">Loading...</p>;

  if (error || !contract)
    return <p className="mt-10 text-center text-red-500">Failed to load contract.</p>;

  // helpers
  const safe = (value: any) => value ?? '-';

  const statusBadgeVariant = (status?: string | null) => {
    switch (status) {
      case 'ACTIVE':
        return 'success';
      case 'PENDING':
        return 'pending';
      case 'TERMINATED':
        return 'danger';
      default:
        return 'grey';
    }
  };

  const getChangedFields = <T extends Record<string, any>>(newData: T, oldData: T): Partial<T> => {
    const changed: Partial<T> = {};
    for (const key in newData) {
      if (newData[key] !== oldData[key]) {
        changed[key] = newData[key];
      }
    }
    return changed;
  };

  const cleanPayload = (obj: Record<string, any>) => {
    return Object.fromEntries(
      Object.entries(obj).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
    );
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.id || !originalEditData) return;

    alert.confirm('Yakin ingin menyimpan perubahan?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, originalEditData);

        if (Object.keys(changedOnly).length === 0) {
          alert.info('Tidak ada perubahan');
          return;
        }

        const payload = cleanPayload(changedOnly) as UpdateContractInfo;

        await editContract(editFormData.id!, payload);

        alert.success('Kontrak berhasil diperbarui');
        setIsEditModalOpen(false);
        setEditFormData(null);
        setOriginalEditData(null);
      } catch (err: any) {
        alert.error(err?.message || 'Gagal memperbarui Kontrak');
      }
    });
  };

  const handleViewEmployee = () => {
    if (!contract.user?.id) return;
    router.push(`${paths.karyawan.pusatData.root}/${encodeId(contract.user.id)}`);
  };

  const mapContractToForm = (c: IContract): UpdateContractInfo => ({
    ...c,
    start_date: c.start_date,
    end_date: c.end_date,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Back */}
      <Button
        variant="outline-general"
        className="flex items-center gap-2"
        onClick={() => router.back()}
      >
        <ArrowLeft size={18} />
        Kembali
      </Button>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contract Details</h1>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant={statusBadgeVariant(contract.status)} className="px-4 py-1 text-sm">
            {safe(contract.status)}
          </Badge>
          {canEdit('CONTRACT') && (
            <Button
              size="small"
              variant="black"
              className="flex items-center gap-2"
              onClick={() => {
                if (!contractOne) return;
                const mapped = mapContractToForm(contractOne);
                setEditFormData(mapped);
                setOriginalEditData(mapped);
                setIsEditModalOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
              Update
            </Button>
          )}
          {/* DOWNLOAD */}
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Employee */}
        <Card>
          <CardHeader className="flex items-center gap-2 p-4">
            <CardTitle className="flex items-center gap-2 font-bold">
              <User className="h-5 w-5" /> Employee
            </CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col items-center space-y-4 p-4 text-sm">
            <div className="relative h-20 w-20">
              <Avatar
                src={employee?.photo_url || '/images/avatar.svg'}
                alt={employee?.first_name || 'nickname'}
                size={70}
                className="cursor-pointer transition hover:scale-105"
                onClick={() => setPhotoModalOpen(true)}
              />
            </div>

            <div className="space-y-1 text-center">
              <p>
                <span className="font-semibold">Name:</span> {safe(contract.user?.first_name)}{' '}
                {safe(contract.user?.last_name)}
              </p>
              <p>
                <span className="font-semibold">NIP:</span> {safe(contract.user?.nip)}
              </p>
              <p>
                <span className="font-semibold">Position:</span> {safe(contract.position?.name)}
              </p>
              <p>
                <span className="font-semibold">Department:</span> {safe(contract.department?.name)}
              </p>
            </div>
            <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row">
              <Button size="small" variant="black" onClick={handleViewEmployee}>
                <Eye className="h-5 w-5" />
                View Employee
              </Button>
              {/* <Link href={`${paths.karyawan.kontrak.employee}/${encodeId(contract.user.id)}`}>
                <Button size="small" variant="outline-general">
                  <Contact className="h-5 w-5" />
                  Other Contracts
                </Button>
              </Link> */}
            </div>
          </CardContent>
        </Card>

        {/* Company */}
        <Card>
          <CardHeader className="p-4">
            <CardTitle className="flex items-center gap-2 font-bold">
              <Building2 className="h-5 w-5" /> Company
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4 text-sm">
            <p>
              <span className="font-semibold">Company:</span> {safe(contract.company?.name)}
            </p>
            <p>
              <span className="font-semibold">Office:</span> {safe(contract?.office?.name)}
            </p>
            <p>
              <span className="font-semibold">Attendance Mode:</span>{' '}
              {safe(contract?.attendance_mode)}
            </p>
            <p>
              <span className="font-semibold">Jam Kerja:</span>{' '}
              {safe(contract.work_schedule?.name ?? '-')}
            </p>
          </CardContent>
        </Card>

        {/* Dates */}
        <Card>
          <CardHeader className="p-4">
            <CardTitle className="flex items-center gap-2 font-bold">
              <CalendarDays className="h-5 w-5" /> Contract Duration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4 text-sm">
            <p>
              <span className="font-semibold">Start Date:</span>{' '}
              {contract.start_date ? new Date(contract.start_date).toLocaleDateString() : '-'}
            </p>
            <p>
              <span className="font-semibold">End Date:</span>{' '}
              {contract.end_date ? new Date(contract.end_date).toLocaleDateString() : '-'}
            </p>
          </CardContent>
        </Card>

        {/* Bank */}
        <Card>
          <CardHeader className="p-4">
            <CardTitle className="flex items-center gap-2 font-bold">
              <Landmark className="h-5 w-5" /> Bank Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4 text-sm">
            <p>
              <span className="font-semibold">Bank:</span> {safe(contract.bank_name)}
            </p>
            <p>
              <span className="font-semibold">Account No:</span> {safe(contract.bank_account_no)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* Salary Breakdown */}
      <Card>
        <CardHeader className="p-4">
          <CardTitle className="font-bold">Salary Breakdown</CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="w-12 px-4 py-2 text-center">No</th>
                <th className="px-4 py-2 text-left">Component</th>
                <th className="px-4 py-2 text-left">Group</th>
                <th className="px-4 py-2 text-right">Amount</th>
              </tr>
            </thead>

            <tbody>
              {components.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                    No salary components
                  </td>
                </tr>
              ) : (
                components.map((c, idx) => (
                  <tr key={c.id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-2 text-center text-gray-500">{idx + 1}</td>

                    <td className="px-4 py-2">
                      <div className="font-medium">{c.component_type?.name ?? '-'}</div>
                      {c.note && <div className="text-xs text-gray-500">{c.note}</div>}
                    </td>

                    <td className="px-4 py-2 text-gray-600">
                      {c.component_type?.display_group ?? '-'}
                    </td>

                    <td className="px-4 py-2 text-right font-medium">
                      Rp {c.amount.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {components.length > 0 && (
              <tfoot>
                <tr className="border-t-2 bg-gray-50">
                  <td colSpan={3} className="px-4 py-3 text-right font-semibold">
                    Total Salary
                  </td>
                  <td className="px-4 py-3 text-right font-bold">
                    Rp {totalSalary.toLocaleString('id-ID')}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </CardContent>
      </Card>

      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Contract"
      >
        {editFormData && (
          <EditContractForm
            onChange={(data) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
            formData={editFormData}
          />
        )}
      </ModalForm>
      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={employee?.photo_url ?? '/images/avatar.svg'}
        alt={employee?.first_name ?? 'nickname'}
      />
    </div>
  );
}
