'use client';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Users, Building, MapPin, Activity, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import PageHeading from '@/layout/page-heading';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DataTable } from '@/components/custom/table/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { IContract } from '@/types/contract';
import { formatDateLong } from '@/utils/datetime';
import { paths } from '@/routes/paths';
import { encodeId } from '@/utils/encode';
import Image from 'next/image';
import { fmtLocalDateRangeLongID } from '@/utils/datetime';

// charts
import { GenericAreaChart } from '@/components/custom/charts/GenericAreaChart';
// icons (punya kamu)
import IconTotalUser from '@/components/icons/icon-total-user';
import IconActiveUser from '@/components/icons/icon-active-user';
import IconInactiveUser from '@/components/icons/icon-inactive-user';
import IconActiveEmployee from '@/components/icons/icon-active-employee';
import IconInactiveEmployee from '@/components/icons/icon-inactive-emloyee';
import IconTrophy from '@/components/icons/icon-trophy';

// api
import { useGetSummaryUser } from '@/api/summary';
import { useGetSummaryCompany } from '@/api/summary';
import { useGetAllContract } from '@/api/contract';
import { useGetUpcomingBirthdays } from '@/api/employee';
import { useTodayPendingRequests } from '@/api/summary';

/* ======================
   SMALL CARD UI
====================== */
function StatCard({
  title,
  value,
  icon,
  hint,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  hint?: string;
}) {
  return (
    <Card className="group rounded-2xl border-zinc-200/70 bg-white shadow-md transition hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wide text-zinc-500">{title}</p>
            <p className="text-2xl font-semibold tracking-tight text-zinc-950">{value}</p>
            {hint ? <p className="text-xs text-zinc-500">{hint}</p> : null}
          </div>

          <div className="grid size-10 place-content-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-900 transition group-hover:bg-white">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ======================
   PAGE
====================== */
export default function AdminDashboard() {
  const router = useRouter();
  const { summaryUser } = useGetSummaryUser();
  const { summaryCompany } = useGetSummaryCompany();
  const { contract, contractLoading, contractError } = useGetAllContract();
  const { upcomingBirthdays, upcomingBirthdaysLoading, upcomingBirthdaysError } =
    useGetUpcomingBirthdays();
  const { data, isLoading } = useTodayPendingRequests();

  const getRequestDetailPath = (item: any) => {
    switch (item.type) {
      case 'LEAVE':
        return `${paths.absensi.cuti.root}/${encodeId(item.id)}`;
      case 'PERMIT':
        return `${paths.absensi.izin.root}/${encodeId(item.id)}`;
      case 'BUSINESS_TRIP':
        return `${paths.dinas.pengajuanDinas}/${encodeId(item.id)}`;
      default:
        return '#';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'LEAVE':
        return 'Cuti';
      case 'PERMIT':
        return 'Izin';
      case 'BUSINESS_TRIP':
        return 'Dinas';
      default:
        return '';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'LEAVE':
        return 'border border-primary';
      case 'PERMIT':
        return 'border border-warning';
      case 'BUSINESS_TRIP':
        return 'border border-success';
      default:
        return 'bg-zinc-100 text-zinc-600';
    }
  };

  const userChartData = useMemo(
    () => [
      { label: 'Admin', value: summaryUser?.roles?.admin?.total ?? 0 },
      { label: 'HR', value: summaryUser?.roles?.hr?.total ?? 0 },
      { label: 'Finance', value: summaryUser?.roles?.finance?.total ?? 0 },
      { label: 'Employee', value: summaryUser?.roles?.employee?.total ?? 0 },
    ],
    [summaryUser]
  );

  const contractColumns: ColumnDef<IContract>[] = [
    {
      header: 'Karyawan',
      cell: ({ row }) => <div className="font-medium">{row.original.user.first_name ?? '-'}</div>,
    },
    {
      header: 'Berakhir',
      cell: ({ row }) => (
        <div className="text-sm font-medium whitespace-nowrap">
          {row.original.created_at ? formatDateLong(row.original.end_date) : '-'}
        </div>
      ),
    },
    {
      header: 'sisa',
      cell: ({ row }) => <div className="text-sm">{row.original.sisa_kontrak ?? '-'} Hari</div>,
    },
  ];

  return (
    <div className="relative space-y-4">
      <PageHeading />
      {/* background modern */}
      <div className="min-h-[calc(100vh-160px)] w-full">
        <div className="rounded-3xl bg-linear-to-b from-zinc-50 via-white to-zinc-100/50 p-4 shadow-md sm:p-6">
          {/* Top header row */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-zinc-950">Dashboard</h2>
              <p className="text-sm text-zinc-500">
                Overview of users, system activity, and role distribution.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" size="small" className="rounded-lg">
                <ShieldCheck className="h-4 w-4" /> System Status: Normal
              </Badge>
              <Badge variant="green" size="small" className="rounded-lg">
                <Activity className="h-4 w-4" /> Live
              </Badge>
            </div>
          </div>

          {/* =========================
              SUMMARY GRID (modern)
          ========================= */}
          <div className="mt-5 grid gap-4 lg:grid-cols-12">
            {/* Left: summary cards */}
            <div className="lg:col-span-8">
              {/* Quick summary (company/office/user/employee) */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total Company"
                  value={summaryCompany?.total_company ?? 0}
                  icon={<Building2 className="h-5 w-5" />}
                  hint="Registered companies"
                />
                <StatCard
                  title="Total Office"
                  value={summaryCompany?.total_office ?? 0}
                  icon={<MapPin className="h-5 w-5" />}
                  hint="Offices across companies"
                />
                <StatCard
                  title="Total Users"
                  value={summaryUser?.users?.total ?? 0}
                  icon={<Users className="h-5 w-5" />}
                  hint={`${summaryUser?.start_date ?? '-'} → ${summaryUser?.end_date ?? '-'}`}
                />
                <StatCard
                  title="Total Employees"
                  value={summaryUser?.roles?.employee?.total ?? 0}
                  icon={<Building className="h-5 w-5" />}
                  hint="Employee accounts"
                />
              </div>

              {/* Detailed summary (User + Employee) */}
              <div className="mt-4 grid items-stretch gap-4 xl:grid-cols-2">
                <Card className="rounded-2xl border-zinc-200/70 bg-white shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between px-5 py-4">
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                        Summary User
                      </p>
                      <p className="text-sm text-zinc-500">Account status overview</p>
                    </div>
                    <Badge variant="outline" size="small" className="rounded-lg">
                      {summaryUser?.users?.active ?? 0} Active
                    </Badge>
                  </CardHeader>

                  <CardContent className="px-5 pb-5">
                    <div className="grid items-stretch gap-3 sm:grid-cols-3">
                      {/* Total */}
                      <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/70 bg-zinc-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-500">Total</span>
                          <IconTotalUser className="h-6 w-6" />
                        </div>
                        <p className="mt-2 text-3xl font-semibold text-zinc-950">
                          {summaryUser?.users?.total ?? 0}
                        </p>
                      </div>

                      {/* Active */}
                      <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/70 bg-zinc-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-500">Active</span>
                          <IconActiveUser className="h-6 w-6 text-green-500" />
                        </div>
                        <p className="mt-2 text-3xl font-semibold text-zinc-950">
                          {summaryUser?.users?.active ?? 0}
                        </p>
                      </div>

                      {/* Inactive */}
                      <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/70 bg-zinc-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-500">Inactive</span>
                          <IconInactiveUser className="h-6 w-6 text-red-500" />
                        </div>
                        <p className="mt-2 text-3xl font-semibold text-zinc-950">
                          {summaryUser?.users?.inactive ?? 0}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl border-zinc-200/70 bg-white shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between px-5 py-4">
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                        Summary Employee
                      </p>
                      <p className="text-sm text-zinc-500">Employee account health</p>
                    </div>
                    <Badge variant="outline" size="small" className="rounded-lg">
                      {summaryUser?.roles?.employee?.active ?? 0} Active
                    </Badge>
                  </CardHeader>

                  <CardContent className="px-5 pb-5">
                    <div className="grid items-stretch gap-3 sm:grid-cols-3">
                      <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/70 bg-zinc-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-500">Total</span>
                          <IconTrophy className="h-6 w-6 text-yellow-500" />
                        </div>
                        <p className="mt-2 text-3xl font-semibold text-zinc-950">
                          {summaryUser?.roles?.employee?.total ?? 0}
                        </p>
                      </div>

                      <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/70 bg-zinc-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-500">Active</span>
                          <IconActiveEmployee className="h-6 w-6 text-green-500" />
                        </div>
                        <p className="mt-2 text-3xl font-semibold text-zinc-950">
                          {summaryUser?.roles?.employee?.active ?? 0}
                        </p>
                      </div>

                      <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/70 bg-zinc-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-500">Inactive</span>
                          <IconInactiveEmployee className="h-6 w-6 text-red-500" />
                        </div>
                        <p className="mt-2 text-3xl font-semibold text-zinc-950">
                          {summaryUser?.roles?.employee?.inactive ?? 0}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Right: chart */}
            <div className="lg:col-span-4">
              <GenericAreaChart
                title="User Overview"
                subtitle="Role Distribution"
                totalLabel="Users"
                totalValue={summaryUser?.users?.total ?? 0}
                data={userChartData}
                className="rounded-2xl bg-white shadow-md"
              />
            </div>
          </div>
          <div className="mt-6">
            {/* Modern responsive layout: highlight first card + mixed grid */}
            <div className="grid auto-rows-max grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Highlight: Kontrak Akan Habis (dulu di kanan, sekarang di kiri) */}
              <Card className="rounded-2xl border-zinc-200/70 bg-white shadow-md transition-transform duration-300 hover:shadow-xl lg:col-span-6">
                <CardHeader className="flex items-center justify-between px-5 py-4">
                  <p className="text-sm font-semibold text-zinc-500 uppercase">
                    Kontrak Akan Habis
                  </p>
                  <Badge variant="purple" size="small" className="rounded-lg">
                    30 Days
                  </Badge>
                </CardHeader>
                <CardContent className="px-5 pb-5">
                  {contractLoading ? (
                    <p className="text-sm text-zinc-500">Loading...</p>
                  ) : contractError ? (
                    <p className="text-sm text-red-600">Failed to load.</p>
                  ) : (
                    <DataTable
                      columns={contractColumns}
                      data={contract.slice(0, 7)}
                      filterField="user"
                      isRemovePagination={true}
                      viewAllHref={paths.karyawan.kontrak.listContract}
                      viewAllLabel="Lihat Semua Kontrak →"
                      rowProps={(row) => ({
                        onClick: () =>
                          router.push(
                            `${paths.karyawan.kontrak.employee}/${encodeId(row.original.user.id)}`
                          ),
                        className:
                          'cursor-pointer transition-colors hover:bg-black/[0.02] active:bg-black/[0.03]',
                      })}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Right column: Pengajuan + Ulang Tahun Terdekat */}
              <div className="grid grid-cols-1 gap-6 lg:col-span-6">
                {/* Pengajuan Terbaru */}
                <Card className="rounded-2xl border-zinc-200/70 bg-white shadow-md transition-transform duration-300 hover:shadow-xl">
                  <CardHeader className="flex items-center justify-between px-5 py-4">
                    <p className="text-sm font-semibold text-zinc-500 uppercase">
                      Pengajuan Terbaru
                    </p>
                    <Badge variant="red" size="small" className="rounded-lg">
                      Recently
                    </Badge>
                  </CardHeader>

                  <CardContent className="space-y-2 px-5 pb-5">
                    {/* Loading */}
                    {isLoading && (
                      <div className="mt-2 h-16 w-full animate-pulse rounded-lg bg-gradient-to-r from-red-200 via-red-100 to-red-50"></div>
                    )}

                    {/* Empty State */}
                    {!isLoading && data.length === 0 && (
                      <div className="py-6 text-center text-sm text-zinc-500">
                        Tidak ada pengajuan pending hari ini
                      </div>
                    )}

                    {/* Data */}
                    {!isLoading &&
                      data.map((item) => (
                        <Link
                          key={item.id}
                          href={getRequestDetailPath(item)}
                          className="group flex transform cursor-pointer items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 transition hover:scale-[1.02] hover:bg-white"
                        >
                          <div className="flex items-center gap-3">
                            <Activity className="h-4 w-4 text-red-400 transition group-hover:text-red-500" />
                            <span className="text-sm font-medium text-zinc-900">{item.name}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-1 text-xs font-medium ${getTypeColor(
                                item.type
                              )}`}
                            >
                              {getTypeLabel(item.type)}
                            </span>

                            <span className="text-xs text-zinc-500">
                              {(() => {
                                // 🔥 LEAVE → tampilkan total hari
                                if (item.type === 'LEAVE' && item.totalDays) {
                                  return item.totalDays > 1
                                    ? `${item.totalDays} hari`
                                    : fmtLocalDateRangeLongID(item.startDate, item.startDate);
                                }

                                // 🔥 PERMIT
                                if (item.type === 'PERMIT') {
                                  const sameDay =
                                    item.startDate?.slice(0, 10) === item.endDate?.slice(0, 10);

                                  const dateText = sameDay
                                    ? fmtLocalDateRangeLongID(item.startDate, item.startDate)
                                    : fmtLocalDateRangeLongID(item.startDate, item.endDate);

                                  if (item.startTime && item.endTime) {
                                    return `${dateText} (${item.startTime.slice(
                                      0,
                                      5
                                    )} - ${item.endTime.slice(0, 5)})`;
                                  }

                                  return dateText;
                                }

                                // 🔥 BUSINESS TRIP
                                return fmtLocalDateRangeLongID(item.startDate, item.endDate);
                              })()}
                            </span>
                          </div>
                        </Link>
                      ))}
                  </CardContent>
                </Card>

                {/* Ulang Tahun Terdekat */}
                <Card className="rounded-2xl border-zinc-200/70 bg-white shadow-md transition-transform duration-300 hover:shadow-xl">
                  <CardHeader className="flex items-center justify-between px-5 py-4">
                    <p className="text-sm font-semibold text-zinc-500 uppercase">
                      Ulang Tahun Terdekat
                    </p>
                    <Badge variant="orange" size="small" className="rounded-lg">
                      Bulan Ini
                    </Badge>
                  </CardHeader>

                  <CardContent className="space-y-2 px-5 pb-5">
                    {upcomingBirthdaysLoading ? (
                      <div className="h-32 w-full animate-pulse rounded-lg bg-zinc-100"></div>
                    ) : upcomingBirthdaysError ? (
                      <div className="text-sm text-red-500">Gagal memuat data ulang tahun</div>
                    ) : upcomingBirthdays.length === 0 ? (
                      <div className="text-sm text-zinc-500">
                        Tidak ada ulang tahun dalam 30 hari ke depan
                      </div>
                    ) : (
                      upcomingBirthdays.map((user) => (
                        <Link
                          key={user.id}
                          href={`${paths.karyawan.pusatData.root}/${encodeId(user.id)}`}
                          className="group flex transform cursor-pointer items-center justify-between rounded-xl bg-gradient-to-r from-yellow-50 via-yellow-100 to-yellow-50 px-3 py-2 transition hover:scale-105"
                        >
                          <div className="flex items-center gap-2">
                            <Image
                              src={user.photo_url ?? '/images/avatar.svg'}
                              alt={`${user.first_name} ${user.last_name}`}
                              width={8}
                              height={8}
                              className="h-8 w-8 rounded-full border border-zinc-200 object-cover"
                            />
                            <span className="text-sm font-semibold text-zinc-900">
                              {user.first_name} {user.last_name}
                            </span>
                          </div>
                          <span className="text-xs font-medium text-orange-600">
                            {user.nextBirthdayStr} ({user.daysLeft} hari lagi)
                          </span>
                        </Link>
                      ))
                    )}

                    {/* placeholder chart / skeleton */}
                    <div className="mt-2 h-16 w-full animate-pulse rounded-lg bg-gradient-to-r from-yellow-200 via-yellow-100 to-yellow-50"></div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
