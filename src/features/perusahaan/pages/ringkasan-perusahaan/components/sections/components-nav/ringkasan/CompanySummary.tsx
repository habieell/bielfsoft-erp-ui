'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetAllOffice, useGetOneCompany, useEmployeeCountByCompany } from '@/api/company';
import { useGetAssetSummaryCompany } from '@/api/assets';
import { IOffice, ICompany } from '@/types/company';
import { paths } from '@/routes/paths';
import { encodeId } from '@/utils/encode';
import { useAuthContext } from '@/auth/hooks';
import { View } from 'lucide-react';
import {
  Building2,
  Users2,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Globe,
  Briefcase,
  CheckCircle,
  Building,
  ArrowRight,
} from 'lucide-react';

interface Props {
  companyId: string;
}

export default function RingkasanPanel({ companyId }: Props) {
  const { company, companyLoading, companyError } = useGetOneCompany(companyId);
  const { user } = useAuthContext();
  const { office, totalOffice, officeLoading, officeError } = useGetAllOffice(
    companyId,
    user?.id,
    user?.role
  ) as {
    office: IOffice[];
    totalOffice: number;
    officeLoading: boolean;
    officeError: boolean;
  };

  const { assetSummaryCompany, assetSummaryCompanyLoading, assetSummaryCompanyError } =
    useGetAssetSummaryCompany({ company_id: companyId });

  const { employeeCount, employeeLoading, employeeError } = useEmployeeCountByCompany(companyId);

  if (companyLoading) return <Skeleton className="h-96 w-full" />;
  if (companyError || !company)
    return <p className="text-red-500">Gagal memuat data perusahaan.</p>;

  const data: ICompany = company;

  return (
    <div className="space-y-6">
      {/* Stats Section */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-content-center rounded-lg bg-indigo-50">
              <Building2 className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Total Office Di perusahaan ini</p>
              <p className="text-xl font-semibold">{totalOffice ?? '-'}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-content-center rounded-lg bg-emerald-50">
              <Users2 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Total Karyawan</p>
              <p className="text-xl font-semibold">
                {employeeLoading ? '...' : employeeError ? 'Error' : (employeeCount ?? 0)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            {/* LEFT */}
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-content-center rounded-lg bg-emerald-50">
                <Building className="h-5 w-5 text-emerald-600" />
              </div>

              <div>
                <p className="text-muted-foreground text-xs">Total Aset</p>
                <p className="text-xl font-semibold">
                  {assetSummaryCompanyLoading
                    ? '...'
                    : assetSummaryCompanyError
                      ? 'Error'
                      : (assetSummaryCompany?.asset_count ?? 0)}
                </p>
              </div>
            </div>

            {/* RIGHT */}
            <Button variant="ghost" size="small" className="text-xs">
              Lihat Semua
              <ArrowRight className="h-3 w-3" />
            </Button>
          </div>
        </Card>
      </div>

      {/* Tentang Perusahaan */}
      <Card className="space-y-3 p-5">
        <h3 className="text-base font-semibold">Tentang Perusahaan</h3>

        {/* Deskripsi */}
        {data.description ? (
          <div className="prose prose-sm text-foreground/90 max-w-none">
            {data.description.split('\n').map((p: string, i: number) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">Belum ada deskripsi.</p>
        )}

        {/* Detail lain */}
        <div className="text-foreground/90 space-y-1 text-sm">
          {data.foundation_year && (
            <div className="flex items-center gap-2">
              <Calendar size={16} />
              <span>Tahun Berdiri: {data.foundation_year}</span>
            </div>
          )}

          {data.website_url && (
            <div className="flex items-center gap-2">
              <Globe size={16} />
              <a
                href={data.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-blue-600"
              >
                {data.website_url}
              </a>
            </div>
          )}

          {data.industry && (
            <div className="flex items-center gap-2">
              <Briefcase size={16} />
              <span>Industri: {data.industry}</span>
            </div>
          )}

          {data.status && (
            <div className="flex items-center gap-2">
              <CheckCircle size={16} />
              <span>Status: {data.status}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Daftar Office */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold">Office</h3>
        </div>

        {officeLoading ? (
          <p className="text-muted-foreground text-sm">Memuat data office...</p>
        ) : officeError ? (
          <p className="text-sm text-red-500">Gagal memuat data office.</p>
        ) : totalOffice === 0 ? (
          <p className="text-muted-foreground text-sm">
            Belum ada office terdaftar untuk perusahaan ini.
          </p>
        ) : office.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Anda bukan PIC (HR/Finance) dari kantor manapun.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {office.map((o) => (
              <div
                key={o.id}
                className="flex flex-col justify-between rounded-xl border border-black/10 bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <div>
                  <h4 className="font-medium">{o.name}</h4>
                  <p className="text-muted-foreground mb-2 text-xs">{o.office_type || '—'}</p>

                  <div className="text-muted-foreground space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 opacity-70" />
                      <span>{o.phone_number || 'Tidak ada nomor'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 opacity-70" />
                      <span>{o.email || 'Tidak ada email'}</span>
                    </div>

                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 opacity-70" />
                      <span>
                        {o.address
                          ? `${o.address.street}, ${o.address.village}, ${o.address.sub_district}, ${o.address.city}, ${o.address.province}, ${o.address.country}, ${o.address.postal_code}`
                          : 'Alamat belum diisi'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <Button size="small" variant="outline" asChild>
                    <Link href={`${paths.perusahaan.office}/${encodeId(o.id)}`} prefetch={false}>
                      <View size={14} />
                      Detail
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
