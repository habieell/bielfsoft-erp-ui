'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Loader2,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/custom/table/data-table';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { paths } from '@/routes/paths';
import { ColumnDef } from '@tanstack/react-table';
import { useGetAllUsersMin } from '@/api/employee';
import { useAlert } from '@/components/providers/alert-dialog-global';
import {
  useGetAllCompany,
  useGetAllOffice,
  useGetAllDepartments,
  useGetAllPosition,
} from '@/api/company';
// import { useDownloadAttendanceReport } from '@/api/summary';
import { useRouter } from 'next/navigation';
import { format, parseISO, addMonths, subMonths } from 'date-fns';
import { encodeId } from '@/utils/encode';
import { AttendancePdf } from '@/api/custom-hook-pdf';
import SummaryMonthBulk from '@/components/print-out/attendance/present/summaryMonthBulk';
import { IAttendance } from '@/types/attendance';
import { CalendarDay } from '@/types/calendar';
import { pdf } from '@react-pdf/renderer';
import { getCurrentYearMonth } from '@/utils/datetime';
import { Input } from '@/components/ui/input';
import SummaryMonthConclusion from '@/components/print-out/attendance/present/summaryMonthConclusion';

/* ================= TYPES ================= */

type FilterState = {
  q: string;
  isActive: '' | 'active' | 'inactive';
  companyId: string;
  officeId: string;
  departmentId: string;
  jabatan: string;
};

const initialFilter: FilterState = {
  q: '',
  isActive: '',
  companyId: '',
  officeId: '',
  departmentId: '',
  jabatan: '',
};

/* ================= PAGE ================= */

function getMonthRange(ym: string) {
  const start = parseISO(`${ym}-01`);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);

  return {
    from: format(start, 'yyyy-MM-dd'),
    to: format(end, 'yyyy-MM-dd'),
  };
}

export default function AdminSectionPusatData() {
  const [f, setF] = useState<FilterState>(initialFilter);
  // const [, setExportLoading] = useState(false);
  // const { download } = useDownloadAttendanceReport();
  const router = useRouter();
  const alert = useAlert();
  const [exportYm, setExportYm] = useState(getCurrentYearMonth());
  const [selectedUsers, setSelectedUsers] = useState<any[]>([]);
  const exportLabel = new Date(`${exportYm}-01`).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
  // const exportParams = useMemo(() => {
  //   const [y, m] = exportYm.split('-');

  //   return {
  //     year: Number(y),
  //     month: Number(m),
  //     company_id: f.companyId || undefined,
  //     office_id: f.officeId || undefined,
  //     department_id: f.departmentId || undefined,
  //     position_id: f.jabatan || undefined,
  //   };
  // }, [exportYm, f]);

  const [mode, setMode] = useState<'monthly' | 'range'>('monthly');

  const [range, setRange] = useState<{
    from?: string;
    to?: string;
  }>({});

  const isRangeValid = !!range.from && !!range.to;

  const [_, setPdfData] = useState<{
    attendance: IAttendance[];
    calendarDays: CalendarDay[];
  } | null>(null);

  const [pdfLoading, setPdfLoading] = useState(false);

  // ================== ONLY CHANGED PART ==================

  const { from, to } = useMemo(() => {
    if (mode === 'monthly') {
      return getMonthRange(exportYm);
    }

    return {
      from: range.from || '',
      to: range.to || '',
    };
  }, [mode, exportYm, range]);

  //========================================================================

  // 👇 baru handle
  // const handleDownloadExcel = async () => {
  //   try {
  //     if (mode === 'range' && !isRangeValid) {
  //       alert.error('Pilih tanggal range dulu');
  //       return;
  //     }

  //     setExportLoading(true);
  //     await download(exportParams);
  //   } catch {
  //     alert.error('Gagal download laporan');
  //   } finally {
  //     setExportLoading(false);
  //   }
  // };

  const goPrevMonth = () => {
    const d = subMonths(parseISO(`${exportYm}-01`), 1);
    setExportYm(format(d, 'yyyy-MM'));
  };
  const goNextMonth = () => {
    const d = addMonths(parseISO(`${exportYm}-01`), 1);
    setExportYm(format(d, 'yyyy-MM'));
  };

  const handleDownloadPdf = async () => {
    try {
      if (mode === 'range') {
        alert.error('PDF hanya tersedia untuk mode bulanan');
        return;
      }

      setPdfLoading(true);

      const data = await AttendancePdf({
        from,
        to,
      });

      const usersToExport = selectedUsers.length > 0 ? selectedUsers : filteredUsers;

      const blob = await pdf(
        <SummaryMonthBulk
          users={usersToExport.map((u) => ({
            user: u,
            attendance: data.attendance.filter((a: any) => a.user?.id === u.id) || [],
          }))}
          calendarDays={data.calendarDays}
          yearMonth={exportYm}
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `attendance-${exportYm}.pdf`;
      link.click();

      URL.revokeObjectURL(url);

      alert.success('PDF berhasil di download');
    } catch {
      alert.error('Gagal menyiapkan PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  const handleSummary = async () => {
    try {
      if (mode === 'range' && !isRangeValid) {
        alert.error('Pilih range dulu');
        return;
      }

      const usersToExport = selectedUsers.length > 0 ? selectedUsers : filteredUsers;

      if (!usersToExport.length) {
        alert.error('Tidak ada user');
        return;
      }

      setPdfLoading(true);

      const data = await AttendancePdf({ from, to });

      const blob = await pdf(
        <SummaryMonthConclusion
          users={usersToExport.map((u) => ({
            user: u,
            attendance: data.attendance.filter((a: any) => a.user?.id === u.id) || [],
          }))}
          calendarDays={data.calendarDays}
          from={from}
          to={to}
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-summary-${exportYm}.pdf`;

      a.click();

      URL.revokeObjectURL(url);

      alert.success('Summary berhasil didownload');
    } catch {
      alert.error('Gagal menyiapkan summary');
    } finally {
      setPdfLoading(false);
    }
  };

  useEffect(() => {
    setPdfData(null);
  }, [exportYm]);

  //helper url builder for rekap link
  /* ================= MASTER DATA ================= */
  const { company: companies } = useGetAllCompany();
  const { office: offices } = useGetAllOffice(f.companyId || undefined);
  const { departments } = useGetAllDepartments(f.officeId || undefined);
  const { position: positions } = useGetAllPosition(f.departmentId || undefined);

  /* ================= USERS ================= */
  const { user, userLoading, userError } = useGetAllUsersMin();

  /* ================= FILTER LOGIC ================= */
  const filteredUsers = useMemo(() => {
    if (!user) return [];
    const q = f.q.toLowerCase();
    return user.filter((u) => {
      /* SEARCH */
      if (q) {
        const fullName = `${u.first_name} ${u.last_name}`.toLowerCase();

        if (!fullName.includes(q) && !u.nip?.toLowerCase().includes(q)) return false;
      }
      /* STATUS */
      if (f.isActive) {
        const active = u.auth?.is_active ? 'active' : 'inactive';
        if (active !== f.isActive) return false;
      }
      /* MASTER FILTER */
      if (f.companyId && u.company?.id !== f.companyId) return false;
      if (f.officeId && u.office?.id !== f.officeId) return false;
      if (f.departmentId && u.department?.id !== f.departmentId) return false;
      if (f.jabatan && u.position?.id !== f.jabatan) return false;
      return true;
    });
  }, [user, f]);

  const columns: ColumnDef<any>[] = [
    {
      id: 'no',
      header: 'No',
      cell: ({ row }) => <div className="text-center font-medium">{row.index + 1}</div>,
    },
    {
      accessorKey: 'first_name',
      header: 'Nama',
      cell: ({ row }) => (
        <div className="font-medium text-black">
          {row.original.first_name} {row.original.last_name}
        </div>
      ),
      enableSorting: true,
    },
    {
      accessorKey: 'nip',
      header: 'NIP',
      enableSorting: false,
      cell: ({ row }) => <div className="text-sm text-black/60">{row.original.nip || '-'}</div>,
    },
    {
      id: 'jabatan',
      header: 'Jabatan',
      cell: ({ row }) => <div className="text-sm">{row.original.position?.name || '-'}</div>,
    },
    {
      id: 'department',
      header: 'Department',
      cell: ({ row }) => <div className="text-sm">{row.original.department?.name || '-'}</div>,
    },
    {
      id: 'Perusahaan',
      header: 'Perusahaan',
      cell: ({ row }) => <div className="text-sm">{row.original.company?.name || '-'}</div>,
    },
    {
      id: 'status',
      header: 'Status Karyawan',
      cell: ({ row }) => {
        const active = row.original.auth?.is_active;
        return (
          <Badge variant={active ? 'green' : 'red'} size="small">
            {active ? 'Active' : 'Inactive'}
          </Badge>
        );
      },
    },
  ];

  const resetFilters = () => setF(initialFilter);
  if (userError) return <div className="p-6 text-red-500">Gagal memuat user</div>;

  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        {/* LEFT SIDE (HEADER) */}
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black md:text-3xl">
            Kehadiran Karyawan
          </h2>
          <p className="text-sm font-medium text-black/50">
            Pilih karyawan untuk melihat riwayat absensi per bulan, lalu buka detail harian.
          </p>
        </div>

        {/* RIGHT SIDE (ACTIONS) */}
        <div className="flex flex-wrap items-center justify-end gap-2 lg:ml-auto">
          {/* SWITCH MODE */}
          <div className="hidden items-center gap-2 rounded-full border px-1 py-1 md:block lg:block">
            <Button
              size="small"
              variant={mode === 'monthly' ? 'black' : 'ghost'}
              className="rounded-full"
              onClick={() => setMode('monthly')}
            >
              Bulanan
            </Button>
            <Button
              size="small"
              variant={mode === 'range' ? 'black' : 'ghost'}
              className="rounded-full"
              onClick={() => setMode('range')}
            >
              Range
            </Button>
          </div>

          {/* prev month */}
          <Button
            type="button"
            variant="outline-general"
            onClick={goPrevMonth}
            disabled={mode !== 'monthly'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"
            title="Bulan sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {/* month pill */}
          <Button
            type="button"
            variant="outline-general"
            disabled={mode !== 'monthly'}
            className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-40"
            onClick={() => {
              const next = window.prompt('Pilih bulan (format: YYYY-MM):', exportYm);
              if (!next) return;
              if (/^\d{4}-\d{2}$/.test(next)) setExportYm(next);
            }}
          >
            <CalendarIcon className="h-4 w-4" />
            <span className="truncate">{exportLabel}</span>
          </Button>

          {/* next month */}
          <Button
            type="button"
            variant="outline-general"
            onClick={goNextMonth}
            disabled={mode !== 'monthly'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"
            title="Bulan berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          {/* RANGE (ALWAYS SHOW, NO FLICKER) */}
          <div className="hidden md:block lg:block">
            <div className="flex items-center gap-2 rounded-md border px-3 py-2">
              <span className="text-xs text-black/50">Range</span>

              <Input
                type="date"
                value={range.from || ''}
                disabled={mode !== 'range'}
                onChange={(e) => setRange((prev) => ({ ...prev, from: e.target.value }))}
                className="rounded-md border px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              />

              <span className="text-sm text-black/40">-</span>

              <Input
                type="date"
                value={range.to || ''}
                disabled={mode !== 'range'}
                onChange={(e) => setRange((prev) => ({ ...prev, to: e.target.value }))}
                className="rounded-md border px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>
          {/* ACTION */}
          <div className="flex flex-wrap gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex items-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                {pdfLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Download
                  </>
                )}
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-[180px]">
                {/* PDF (ONLY MONTHLY) */}
                <DropdownMenuItem
                  disabled={pdfLoading || mode === 'range'}
                  onClick={() => handleDownloadPdf()}
                >
                  {mode === 'range'
                    ? 'PDF hanya untuk bulanan'
                    : pdfLoading
                      ? 'Menyiapkan PDF...'
                      : 'Download PDF'}
                </DropdownMenuItem>

                {/* EXCEL */}
                {/* <DropdownMenuItem onClick={() => handleDownloadExcel()}>
                  {mode === 'range' ? 'Download Summary (Range)' : 'Download Excel'}
                </DropdownMenuItem> */}

                {/* SUMMARY */}
                <DropdownMenuItem
                  disabled={mode === 'range' && !isRangeValid}
                  onClick={() => handleSummary()}
                >
                  {mode === 'range' && !isRangeValid ? 'Pilih range dulu' : 'Download Summary'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* <Button
              variant="black"
              disabled={exportLoading}
              onClick={async () => {
                try {
                  setExportLoading(true);

                  const { from, to } = useMemo(() => {
                    if (mode === 'monthly') {
                      return getMonthRange(exportYm);
                    }

                    return {
                      from: range.from || '',
                      to: range.to || '',
                    };
                  }, [mode, exportYm, range]);

                  const res = await fetch(`/api/templates/attendance?from=${from}&to=${to}`);

                  if (!res.ok) {
                    alert.error('Session expired / gagal export');
                    return;
                  }

                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);

                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `absensi-${from}-to-${to}.xlsx`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();

                  URL.revokeObjectURL(url);
                } catch (err) {
                  console.error(err);
                  alert.error('Terjadi kesalahan saat export');
                } finally {
                  setExportLoading(false);
                }
              }}
              className="flex items-center gap-2"
            >
              {exportLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyiapkan Excel...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Export Excel</span>
                </>
              )}
            </Button> */}
          </div>
        </div>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex items-center justify-between gap-3">
        {/* SEARCH */}
        <label className="flex w-full max-w-[320px] items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-gray-500" />
          <input
            value={f.q}
            onChange={(e) => setF((prev) => ({ ...prev, q: e.target.value }))}
            placeholder="Search nama / NIP"
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>

        {/* RIGHT SIDE */}
        <div className="flex items-center gap-2">
          {/* FILTER POPOVER */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline-general">Filter</Button>
            </PopoverTrigger>

            <PopoverContent className="w-[260px] space-y-3">
              {/* COMPANY */}
              <Select
                value={f.companyId || 'all'}
                onValueChange={(val) =>
                  setF({
                    ...initialFilter,
                    companyId: val === 'all' ? '' : val,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Company" />
                </SelectTrigger>
                <SelectContent className="pb-2">
                  <SelectItem value="all">Semua Company</SelectItem>
                  {companies?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* OFFICE */}
              <Select
                value={f.officeId || 'all'}
                onValueChange={(val) =>
                  setF((prev) => ({
                    ...prev,
                    officeId: val === 'all' ? '' : val,
                    departmentId: '',
                    jabatan: '',
                  }))
                }
                disabled={!f.companyId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Office" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Office</SelectItem>
                  {offices?.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* DEPARTMENT */}
              <Select
                value={f.departmentId || 'all'}
                onValueChange={(val) =>
                  setF((prev) => ({
                    ...prev,
                    departmentId: val === 'all' ? '' : val,
                    jabatan: '',
                  }))
                }
                disabled={!f.officeId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Department</SelectItem>
                  {departments?.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* POSITION */}
              <Select
                value={f.jabatan || 'all'}
                onValueChange={(val) =>
                  setF((prev) => ({
                    ...prev,
                    jabatan: val === 'all' ? '' : val,
                  }))
                }
                disabled={!f.departmentId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Jabatan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Jabatan</SelectItem>
                  {positions?.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button variant="ghost" size="small" className="w-full" onClick={resetFilters}>
                Reset Filter
              </Button>
            </PopoverContent>
          </Popover>

          {/* STATUS */}
          <Select
            value={f.isActive || 'all'}
            onValueChange={(val) =>
              setF((prev) => ({
                ...prev,
                isActive: val === 'all' ? '' : (val as 'active' | 'inactive'),
              }))
            }
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* TABLE */}
      {userLoading ? (
        <div className="flex h-[300px] items-center justify-center">
          <div className="flex items-center gap-2 text-black/60">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Memuat data karyawan...</span>
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredUsers}
          filterField="first_name"
          isRemovePagination={false}
          rowProps={(row) => ({
            onClick: () => router.push(`${paths.absensi.employee}/${encodeId(row.original.id)}`),
            className: 'cursor-pointer transition-colors hover:bg-gray-200 active:bg-gray-300',
          })}
          enableRowSelection
          onSelectionChange={setSelectedUsers}
        />
      )}
    </div>
  );
}
