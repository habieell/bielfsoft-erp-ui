'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import Avatar from '@/components/ui/Avatar';
import PreviewPhoto from '@/components/ui/preview-photo';
import {
  Calendar as CalendarIcon,
  Building2,
  MapPin,
  Boxes,
  UserRound,
  CalendarRange,
  BadgeCheck,
  Clock4,
  Timer,
  Eye,
} from 'lucide-react';
import { useGetUserMe } from '@/api/employee';
import { useGetContractMe } from '@/api/contract';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { paths } from '@/routes/paths';
import { encodeId } from '@/utils/encode';

export default function KaryawanKontrakPage() {
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const router = useRouter();

  const { user: fetchedUser = null } = useGetUserMe();
  const {
    contracts,
    currentContract,
    currentType,
    daysLeft,
    progressUsed,
    progressTotal,
    totalHari,
  } = useGetContractMe();

  const rows = contracts.map((ctr) => ({
    key: `${ctr.id}-${ctr.user.id}`,
    id: ctr.id,
    name: `${ctr.user.first_name} ${ctr.user.last_name}`,
    nip: ctr.user.nip,
    position: ctr.position?.name ?? '—',
    department: ctr.department?.name ?? '—',
    office: ctr.office?.name ?? '—',
    start: ctr.start_date,
    end: ctr.end_date,
    status: ctr.status,
    bankAccount: ctr.bank_account_no ?? '—',
    photo_url: ctr.user.photo_url ?? '/images/avatar.svg',
  }));

  return (
    <div className="space-y-4 bg-gradient-to-b from-white to-gray-50 pb-20">
      {/* ===== HEADER ===== */}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
        <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
          <Avatar
            src={fetchedUser?.photo_url || '/images/avatar.svg'}
            alt={fetchedUser?.nickname || 'nickname'}
            size={70}
            className="cursor-pointer transition hover:scale-105"
            onClick={() => setPhotoModalOpen(true)}
          />

          <div className="min-w-0">
            <h2 className="text-base leading-tight font-semibold sm:text-2xl">
              Kontrak Kerja Saya
            </h2>
            <p className="text-muted-foreground text-[12px] sm:text-sm">
              Ringkasan kontrak aktif, sisa hari, dan riwayat pembaruan.
            </p>
          </div>
        </div>

        <div className="w-full sm:w-60">
          <label className="text-muted-foreground text-xs">Tanggal patokan</label>
          <div className="relative mt-1">
            <CalendarIcon className="text-muted-foreground absolute top-2.5 left-2 h-4 w-4" />
            <Input type="date" className="pl-8" />
          </div>
        </div>
      </div>

      {/* ===== RINGKASAN ===== */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-3 sm:p-4">
          <div className="text-muted-foreground text-sm">Status</div>
          <div className="mt-1">
            {currentContract ? (
              <Badge variant={statusBadge(currentContract.status)} className="capitalize">
                {currentContract.status}
              </Badge>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
          <div className="text-muted-foreground mt-2 text-xs">
            Total Hari: <span className="text-foreground font-medium">{totalHari ?? '—'}</span>
          </div>
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="text-muted-foreground text-sm">Sisa Hari</div>
          <div className="mt-1 text-xl font-semibold sm:text-2xl">{daysLeft ?? '—'}</div>
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="text-muted-foreground text-sm">Tipe Kontrak</div>
          <div className="mt-1 text-xl font-semibold sm:text-2xl">{currentType ?? '-'}</div>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-2 sm:p-4">
          <div className="space-y-1">
            <div className="text-muted-foreground text-[12px] font-medium">Compliance</div>
            <div className="text-muted-foreground text-sm font-medium">Compliance</div>
            <div className="text-muted-foreground text-sm">Riwayat saya</div>
          </div>

          <div className="text-primary">
            <Donut value={progressUsed} total={progressTotal} />
          </div>
        </Card>
      </div>

      {/* ===== KONTRAK AKTIF ===== */}
      <Card className="p-3 sm:p-4">
        <div className="mb-3 text-base font-semibold">Kontrak Aktif Saat Ini</div>

        {currentContract ? (
          <div className="grid gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  icon: Building2,
                  label: 'Perusahaan',
                  value: currentContract.company?.name,
                },
                {
                  icon: MapPin,
                  label: 'Office',
                  value: currentContract.office?.name,
                },
                {
                  icon: Boxes,
                  label: 'Departemen',
                  value: currentContract.department?.name,
                },
                {
                  icon: UserRound,
                  label: 'Jabatan',
                  value: currentContract.position?.name,
                },
                {
                  icon: CalendarRange,
                  label: 'Periode',
                  value:
                    currentContract.start_date && currentContract.end_date
                      ? `${formatTanggal(new Date(currentContract.start_date))} — ${formatTanggal(
                          new Date(currentContract.end_date)
                        )}`
                      : '-',
                },
                {
                  icon: BadgeCheck,
                  label: 'Tipe',
                  value: currentContract.end_date ? 'PKWT' : 'KARTAP',
                },
                {
                  icon: Clock4,
                  label: 'Terbit',
                  value: formatTanggal(currentContract.created_at),
                },
                {
                  icon: Timer,
                  label: 'Sisa Hari',
                  value: `${daysLeft} hari`,
                },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg bg-gray-50 p-3">
                  <item.icon className="text-primary h-5 w-5" />
                  <div>
                    <div className="text-muted-foreground text-xs">{item.label}</div>
                    <div className="font-medium">{item.value ?? '—'}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              {/* <a href="##" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="w-full gap-2 sm:w-auto">
                  <Download className="h-4 w-4" />
                  Unduh Kontrak
                </Button>
              </a> */}

              <Button
                variant="black"
                className="w-full gap-2 sm:w-auto"
                onClick={() =>
                  router.push(
                    `${paths.karyawan.kontrak.listContract}/${encodeId(currentContract.id)}`
                  )
                }
              >
                <Eye className="h-4 w-4" />
                View Detail
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground text-sm">Belum ada kontrak aktif.</div>
        )}
      </Card>

      {/* ===== RIWAYAT ===== */}
      <h2 className="text-base font-semibold sm:text-lg">Riwayat Kontrak</h2>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {rows.map((emp) => (
          <Card
            key={emp.key}
            className="rounded-xl border p-3 shadow-sm transition-all hover:shadow-md sm:p-4"
          >
            <div className="grid grid-cols-2 gap-y-1 text-sm">
              <div className="text-black">Nama</div>
              <div className="font-sm">{emp.name}</div>

              <div className="text-black">NIP</div>
              <div className="font-sm">{emp.nip}</div>

              <div className="text-black">Jabatan</div>
              <div className="font-sm">{emp.position}</div>

              <div className="text-black">Departemen</div>
              <div className="font-sm">{emp.department}</div>

              <div className="text-black">Office</div>
              <div className="font-sm">{emp.office}</div>

              <div className="text-black">Status</div>
              <div>
                <Badge className="bg-success rounded-md px-2 py-0.5 text-xs text-white">
                  {emp.status}
                </Badge>
              </div>
            </div>

            <div className="mt-3 flex justify-end">
              <Button size="small" variant="outline">
                <Link
                  href={`${paths.karyawan.kontrak.listContract}/${encodeId(emp.id)}`}
                  className="flex items-center gap-1"
                >
                  <Eye className="h-4 w-4" />
                  View Detail
                </Link>
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={fetchedUser?.photo_url ?? '/images/avatar.svg'}
        alt={fetchedUser?.nickname ?? 'nickname'}
      />
    </div>
  );
}

function formatTanggal(dateString?: Date | null) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function statusBadge(s: string) {
  switch (s) {
    case 'ACTIVE':
      return 'success';
    case 'expiring':
      return 'blue';
    case 'probation':
      return 'purple';
    default:
      return 'danger';
  }
}

function Donut({ value, total }: { value: number; total: number }) {
  const pct = Math.max(0, Math.min(1, total ? value / total : 0));
  const R = 18;
  const C = 2 * Math.PI * R;
  const dash = C * pct;

  return (
    <svg viewBox="0 0 44 44" className="h-16 w-16 sm:h-20 sm:w-20">
      <circle cx="22" cy="22" r={R} stroke="rgba(0,0,0,.1)" strokeWidth="6" fill="none" />

      <circle
        cx="22"
        cy="22"
        r={R}
        stroke="currentColor"
        strokeWidth="6"
        fill="none"
        strokeDasharray={`${dash} ${C - dash}`}
        strokeLinecap="round"
        transform="rotate(-90 22 22)"
      />

      <text
        x="50%"
        y="50%"
        dominantBaseline="middle"
        textAnchor="middle"
        className="fill-current text-[10px] font-semibold sm:text-xs"
      >
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}
