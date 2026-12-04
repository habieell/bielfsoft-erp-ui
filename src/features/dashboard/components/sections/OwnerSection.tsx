'use client';
import { useMemo } from 'react';
import { Building2, Users, Building, MapPin, Activity, ShieldCheck } from 'lucide-react';

import PageHeading from '@/layout/page-heading';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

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
  const { summaryUser } = useGetSummaryUser();
  const { summaryCompany } = useGetSummaryCompany();
  // const { activityLog } = useGetDashboardActivityLog();

  const userChartData = useMemo(
    () => [
      { label: 'Admin', value: summaryUser?.roles?.admin?.total ?? 0 },
      { label: 'HR', value: summaryUser?.roles?.hr?.total ?? 0 },
      { label: 'Finance', value: summaryUser?.roles?.finance?.total ?? 0 },
      { label: 'Employee', value: summaryUser?.roles?.employee?.total ?? 0 },
    ],
    [summaryUser]
  );
  // const activityTableData = activityLog.map((log) => ({
  //   id: log.id,
  //   user: log.user.name,
  //   company: log.company.name,
  //   action: log.action,
  //   category: log.category,
  //   description: log.description,
  //   date: new Date(log.created_at).toLocaleString('id-ID'),
  // }));
  // type ActivityRow = {
  //   id: string;
  //   user: string;
  //   company: string;
  //   action: string;
  //   category: string;
  //   description: string;
  //   date: string;
  // };

  // const activityColumns: ColumnDef<ActivityRow>[] = [
  //   {
  //     header: 'User',
  //     accessorKey: 'user',
  //   },
  //   {
  //     header: 'Company',
  //     accessorKey: 'company',
  //   },
  //   {
  //     header: 'Action',
  //     accessorKey: 'action',
  //     cell: ({ getValue }) => {
  //       const v = getValue() as string;
  //       return (
  //         <Badge
  //           size="small"
  //           className={
  //             v === 'CREATE'
  //               ? 'bg-green-100 text-green-700'
  //               : v === 'UPDATE'
  //                 ? 'bg-blue-100 text-blue-700'
  //                 : 'bg-red-100 text-red-700'
  //           }
  //         >
  //           {v}
  //         </Badge>
  //       );
  //     },
  //   },
  //   {
  //     header: 'Category',
  //     accessorKey: 'category',
  //   },
  //   {
  //     header: 'Description',
  //     accessorKey: 'description',
  //   },
  //   {
  //     header: 'Date',
  //     accessorKey: 'date',
  //   },
  // ];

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

          {/* =========================
              LOGS + DISTRIBUTION
          ========================= */}
          {/* <div className="mt-5 grid gap-4 lg:grid-cols-12">
            <Card className="rounded-2xl border-zinc-200/70 bg-white shadow-md lg:col-span-8">
              <CardHeader className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-zinc-950">System Activity Logs</h3>
                  <p className="text-xs text-zinc-500">
                    Recent actions performed by users across the system
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline-general" className="h-9">
                    Export
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="px-5 pb-5">
                {activityLogLoading ? (
                  <p className="text-sm text-zinc-500">Loading activity logs...</p>
                ) : activityLogError ? (
                  <p className="text-sm text-red-600">Failed to load activity logs.</p>
                ) : (
                  <>
                    <div className="space-y-3 md:hidden">
                      {activityTableData.slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-zinc-200 bg-white p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium text-zinc-900">{item.user}</p>
                              <p className="text-xs text-zinc-500">{item.company}</p>
                            </div>

                            <span className="text-xs text-zinc-400">{item.date}</span>
                          </div>

                          <div className="mt-2 flex items-center gap-2">
                            <Badge
                              size="small"
                              className={
                                item.action === 'CREATE'
                                  ? 'bg-green-100 text-green-700'
                                  : item.action === 'UPDATE'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-red-100 text-red-700'
                              }
                            >
                              {item.action}
                            </Badge>

                            <span className="text-xs text-zinc-500">{item.category}</span>
                          </div>

                          {item.description && (
                            <p className="mt-2 text-xs text-zinc-600">{item.description}</p>
                          )}
                        </div>
                      ))}

                      <a
                        href={paths.activityLog}
                        className="block pt-2 text-center text-sm font-medium text-blue-600"
                      >
                        View all activity logs →
                      </a>
                    </div>
                    <div className="hidden md:block">
                      <DataTable
                        columns={activityColumns}
                        data={activityTableData.slice(0, 5)}
                        filterField="user"
                        isRemovePagination={true}
                        viewAllHref={paths.activityLog}
                        viewAllLabel="View all activity logs →"
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div> */}
        </div>
      </div>
    </div>
  );
}
