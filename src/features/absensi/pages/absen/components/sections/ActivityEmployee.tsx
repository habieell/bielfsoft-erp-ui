'use client';

import { useMemo, useState } from 'react';
import { Search, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { format, parseISO, addMonths, subMonths } from 'date-fns';
import { useRouter } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import MonthPicker from '../helper/MonthPicker';
import { IAttendance } from '@/types/attendance';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/custom/table/data-table';
import { Badge } from '@/components/ui/badge';
import { formatDateLong, formatToTimeStringLong } from '@/utils/datetime';
import { paths } from '@/routes/paths';
import { useGetAllAttendance } from '@/api/attendance';
import { encodeId } from '@/utils/encode';

export default function AdminSectionPusatData() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filterMonth, setFilterMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [viewMode, setViewMode] = useState<'MONTHLY' | 'DAILY'>('MONTHLY');
  const [filterDate, setFilterDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  /* ===== MONTH ===== */
  const getFromTo = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    const from = `${ym}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const to = `${ym}-${String(lastDay).padStart(2, '0')}`;
    return { from, to };
  };
  const range = useMemo(() => {
    if (viewMode === 'MONTHLY') {
      return getFromTo(filterMonth);
    }

    return {
      from: filterDate,
      to: filterDate,
    };
  }, [viewMode, filterMonth, filterDate]);

  const { from, to } = range;
  const [dayStatusFilter, setDayStatusFilter] = useState<string>('ALL');
  const DAY_STATUS_MAP: Record<string, string> = {
    PRESENT: 'Hadir',
    ABSENT: 'Tidak Hadir',
    ON_LEAVE: 'Cuti',
    ON_PERMIT: 'Izin',
  };

  /* ===== ATTENDANCE ===== */
  const { attendance, attendanceLoading, attendanceError } = useGetAllAttendance({
    from,
    to,
  });
  /* ===== FILTER ===== */
  const tableData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendance.filter((a) => {
      /* SEARCH */
      const fullName = `${a.user.first_name} ${a.user.last_name}`.toLowerCase();
      const matchSearch = !q || fullName.includes(q) || a.user.nip?.toLowerCase().includes(q);
      /* DAY STATUS */
      const matchStatus = dayStatusFilter === 'ALL' || a.day_status === dayStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [attendance, search, dayStatusFilter]);

  /* ===== TABLE ===== */

  const columns: ColumnDef<IAttendance>[] = [
    {
      accessorKey: 'no',
      header: 'No',
      cell: ({ row }) => <div className="text-center font-medium">{row.index + 1}</div>,
    },
    {
      accessorKey: 'nama',
      header: 'Nama',
      cell: ({ row }) => (
        <div className="font-medium">
          {row.original.user.first_name} {row.original.user.last_name}
        </div>
      ),
    },
    {
      accessorKey: 'nip',
      header: 'NIP',
      cell: ({ row }) => (
        <div className="text-sm text-black/60">{row.original.user.nip || '-'}</div>
      ),
    },
    {
      accessorKey: 'date',
      header: 'Tanggal',
      cell: ({ row }) => <div className="text-sm">{formatDateLong(row.original.date)}</div>,
    },
    {
      accessorKey: 'checkin',
      header: 'Check In',
      cell: ({ row }) => (
        <div className="text-sm">
          {formatToTimeStringLong(row.original.check_in?.taken_at) || '-'}
        </div>
      ),
    },
    {
      accessorKey: 'checkout',
      header: 'Check Out',
      cell: ({ row }) => (
        <div className="text-sm">
          {formatToTimeStringLong(row.original.check_out?.taken_at) || '-'}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.original.status;
        if (!status) return <div className="text-sm text-black/40">-</div>;
        if (status === 'LATE')
          return (
            <Badge variant="red" size="small">
              Terlambat
            </Badge>
          );
        if (status === 'ON_TIME')
          return (
            <Badge variant="green" size="small">
              Tepat Waktu
            </Badge>
          );
        return <div className="text-sm">-</div>;
      },
    },
    {
      accessorKey: 'dayStatus',
      header: 'Day Status',
      cell: ({ row }) => {
        const status = row.original.day_status;
        return <div className="text-sm">{status ? DAY_STATUS_MAP[status] || status : '-'}</div>;
      },
    },
  ];

  if (attendanceError) return <div className="p-6 text-red-500">Gagal memuat riwayat</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black md:text-3xl">
            Aktivitas Karyawan
          </h2>
          <p className="hidden text-sm font-medium text-black/50 md:block">
            Kelola dan pantau aktivitas kehadiran karyawan termasuk hadir, cuti, dan izin secara
            bulanan maupun harian.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg bg-gray-100 p-1">
            <button
              onClick={() => setViewMode('MONTHLY')}
              className={`rounded-md px-4 py-1.5 text-sm transition ${
                viewMode === 'MONTHLY' ? 'bg-white font-medium shadow' : 'text-black/60'
              }`}
            >
              Bulanan
            </button>
            <button
              onClick={() => setViewMode('DAILY')}
              className={`rounded-md px-4 py-1.5 text-sm transition ${
                viewMode === 'DAILY' ? 'bg-white font-medium shadow' : 'text-black/60'
              }`}
            >
              Harian
            </button>
          </div>
          {viewMode === 'MONTHLY' ? (
            <div className="flex items-center gap-1">
              <Button
                variant="outline-general"
                onClick={() =>
                  setFilterMonth(format(subMonths(parseISO(`${filterMonth}-01`), 1), 'yyyy-MM'))
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <MonthPicker ym={filterMonth} onChange={setFilterMonth} />
              <Button
                variant="outline-general"
                onClick={() =>
                  setFilterMonth(format(addMonths(parseISO(`${filterMonth}-01`), 1), 'yyyy-MM'))
                }
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="rounded-md px-3 py-2"
            />
          )}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <label className="flex w-full max-w-[320px] items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
          <Search className="h-4 w-4" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search nama / NIP"
            className="w-full outline-none"
          />
        </label>
        <div className="text-end">
          <Select value={dayStatusFilter} onValueChange={setDayStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua</SelectItem>
              {Object.entries(DAY_STATUS_MAP).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {attendanceLoading ? (
        <div className="flex h-[300px] items-center justify-center">
          <div className="flex items-center gap-2 text-black/60">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Memuat data...</span>
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={tableData}
          filterField="nama"
          isRemovePagination={false}
          rowProps={(row) => ({
            onClick: () =>
              router.push(
                `${paths.absensi.employee}/${encodeId(row.original.user.id)}/${encodeId(row.original.id)}`
              ),
            className: 'cursor-pointer transition-colors hover:bg-gray-200 active:bg-gray-300',
          })}
        />
      )}
    </div>
  );
}
