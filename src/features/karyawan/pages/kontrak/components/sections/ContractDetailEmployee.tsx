'use client';
import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CalendarDays, Building2, User, Landmark, ArrowLeft } from 'lucide-react';
import { useGetContractWithComponentEmployee } from '@/api/contract';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import Avatar from '@/components/ui/Avatar';
import PreviewPhoto from '@/components/ui/preview-photo';

interface Props {
  detailId: string;
}

export default function ContractDetailEmployee({ detailId }: Props) {
  const router = useRouter();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const { contract, loading, error } = useGetContractWithComponentEmployee(detailId);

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

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Back */}
      <Button
        variant="outline-general"
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        onClick={() => router.back()}
      >
        <ArrowLeft size={18} />
        Kembali
      </Button>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* TITLE */}
          <h1 className="text-xl font-bold tracking-tight sm:text-3xl">Contract Details</h1>

          {/* ACTIONS */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Badge
              variant={statusBadgeVariant(contract.status)}
              className="px-3 py-1 text-xs sm:px-4 sm:text-sm"
            >
              {safe(contract.status)}
            </Badge>

            {/* DOWNLOAD */}
            {/* <Button
              variant="outline"
              size="small"
              className="flex items-center gap-2 text-xs sm:text-sm"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Unduh</span>
            </Button> */}
          </div>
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
                src={contract.user?.photo_url || '/images/avatar.svg'}
                alt={contract.user?.first_name || 'nickname'}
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
      {/* <Card>
        <CardHeader className="p-4">
          <CardTitle className="font-bold">Salary Breakdown</CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <div className="hidden sm:block">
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
          </div>
          <div className="space-y-3 p-3 sm:hidden">
            {components.length === 0 ? (
              <div className="text-center text-sm text-gray-500">No salary components</div>
            ) : (
              components.map((c, idx) => (
                <div key={c.id} className="rounded-xl border bg-white p-3 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium text-gray-900">
                        {c.component_type?.name ?? '-'}
                      </div>

                      {c.note && <div className="text-xs text-gray-500">{c.note}</div>}

                      <div className="mt-1 text-xs text-gray-500">
                        Group: {c.component_type?.display_group ?? '-'}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-semibold">
                        Rp {c.amount.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[11px] text-gray-400">#{idx + 1}</div>
                    </div>
                  </div>
                </div>
              ))
            )}

            {components.length > 0 && (
              <div className="flex justify-between rounded-xl bg-gray-50 p-3 text-sm font-semibold">
                <span>Total</span>
                <span>Rp {totalSalary.toLocaleString('id-ID')}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card> */}

      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={contract.user?.photo_url ?? '/images/avatar.svg'}
        alt={contract.user?.first_name ?? 'nickname'}
      />
    </div>
  );
}
