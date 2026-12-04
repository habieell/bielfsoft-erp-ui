'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EditCompanyForm, ICompany, IOffice } from '@/types/company';
import ModalForm from '@/components/ui/modal-form';
import EditPerusahaanSection from './sections/EditPerusahaanSection';
import { useAlert } from '@/components/providers/alert-dialog-global';
import CompanyNav from './nav/CompanyNav';
import { useGetOneCompany, useGetAllOffice, editCompany } from '@/api/company';
import { ArrowLeft, Pencil } from 'lucide-react';
import { usePermission } from '@/auth/permission/use-permission';
import { paths } from '@/routes/paths';

interface Props {
  DataId: string;
}

export default function PerusahaanDetailDynamic({ DataId }: Props) {
  const router = useRouter();
  const alert = useAlert();
  const { canEdit } = usePermission();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<(EditCompanyForm & { logoFile?: File | null }) | null>(
    null
  );
  const {
    company: data,
    companyLoading,
    companyError,
  } = useGetOneCompany(DataId) as {
    company: ICompany | null;
    companyLoading: boolean;
    companyError: boolean;
  };

  //office
  const { officeError } = useGetAllOffice(DataId) as {
    office: IOffice[];
    totalOffice: number;
    officeLoading: boolean;
    officeError: boolean;
  };

  useEffect(() => {
    if (data) {
      setFormData((prev) => ({
        ...prev, // biar logoFile tetap ada
        name: data.name ?? '',
        description: data.description ?? '',
        logo_url: data.logo_url ?? '',
        foundation_year: data.foundation_year ? Number(data.foundation_year) : undefined,
        website_url: data.website_url ?? '',
        industry: data.industry ?? '',
        status: (data.status as any) ?? 'active',
      }));
    }
  }, [data]);

  const handleSubmit = async () => {
    if (!formData) return alert.error('Form masih kosong!');
    if (!formData.name || !formData.description)
      return alert.error('Nama dan deskripsi wajib diisi!');

    alert.confirm('Yakin ingin menyimpan perubahan perusahaan ini?', async () => {
      try {
        const payload = {
          ...formData,
          logoFile: formData.logoFile ?? null,
        };

        const res = await editCompany(DataId, payload);

        if (res) {
          alert.success('Perusahaan berhasil diperbarui!');
          setTimeout(() => setIsModalOpen(false), 250);
        } else {
          alert.error('Gagal memperbarui perusahaan.');
        }
      } catch (err) {
        console.error(err);
        alert.error('Terjadi kesalahan.');
      }
    });
  };

  // === STATE: LOADING ===
  if (companyLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <div className="grid gap-4 md:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  // === STATE: ERROR ===
  if (companyError || officeError) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-red-600">Gagal memuat data perusahaan.</h2>
        <Button
          variant="outline"
          onClick={() => router.push(`${paths.perusahaan.ringkasanPerusahaan}`)}
        >
          ← Kembali
        </Button>
      </div>
    );
  }

  // === STATE: DATA TIDAK DITEMUKAN ===
  if (!data) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Perusahaan tidak ditemukan</h2>
        <Button
          variant="outline"
          onClick={() => router.push(`${paths.perusahaan.ringkasanPerusahaan}`)}
        >
          ← Kembali
        </Button>
      </div>
    );
  }

  // === RENDER DATA ===
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{data.name}</h2>
          <p className="text-muted-foreground text-sm">Ringkasan perusahaan dan cabang.</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline-general"
            onClick={() => router.push(`${paths.perusahaan.ringkasanPerusahaan}`)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>
          {canEdit('COMPANY') && (
            <Button
              variant="black"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2"
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          )}
        </div>
      </div>

      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl border border-black/5 shadow ring-1 ring-black/5">
        <Image
          src={
            data.logo_url && data.logo_url.trim() !== ''
              ? data.logo_url
              : '/banners/banner-company.jpg'
          }
          alt={`${data.name ?? 'Perusahaan'} banner`}
          fill
          sizes="(min-width:1280px) 1200px, 100vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-black/30" />

        <div className="relative flex flex-wrap items-end gap-4 px-6 pt-20 pb-6">
          <div className="grid size-16 place-content-center overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
            {data.logo_url ? (
              <Image
                src={data.logo_url}
                alt={`${data.name ?? 'Logo perusahaan'}`}
                width={56}
                height={56}
                className="object-contain"
                priority
              />
            ) : (
              <div className="px-2 text-center text-sm font-bold">
                {data.name?.[0]?.toUpperCase() ?? 'P'}
              </div>
            )}
          </div>

          <div className="min-w-0 text-white">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-xl font-semibold">{data.name ?? 'Tanpa Nama'}</h1>
              <Badge variant="outline" className="rounded-full bg-white/20 text-white">
                {data.status ?? 'active'}
              </Badge>
            </div>
            <p className="text-xs">
              ID: <span className="font-medium">{data.id}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Company Tabs */}
      <CompanyNav companyId={DataId} />

      <ModalForm
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        title="Edit Perusahaan"
      >
        {formData && (
          <EditPerusahaanSection formData={formData} onChange={(updated) => setFormData(updated)} />
        )}
      </ModalForm>
    </div>
  );
}
