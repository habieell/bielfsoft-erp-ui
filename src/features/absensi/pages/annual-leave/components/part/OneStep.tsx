import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Search, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable } from '@/components/custom/table/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { IAnnualLeaveBalance } from '@/types/attendance';
import { useGetAllAnnualLeave, deleteAnnualLeave } from '@/api/attendance';
import { useAlert } from '@/components/providers/alert-dialog-global';

/* ===================== PROPS ===================== */
type OneStepProps = {
  onNext: (data: { year: number }) => void;
  onEdit: (data: IAnnualLeaveBalance) => void;
};

export default function OneStep({ onNext, onEdit }: OneStepProps) {
  const alert = useAlert();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [search, setSearch] = useState('');

  /* ===== API: DATA ASLI (TIDAK TERPENGARUH SEARCH) ===== */
  const { annualLeave, totalAllocatedUsers, uniqueUserCount, annualLeaveLoading } =
    useGetAllAnnualLeave({
      year,
    });

  const hasAllocation = totalAllocatedUsers > 0;

  const handlePrevYear = () => setYear((y) => y - 1);
  const handleNextYear = () => setYear((y) => y + 1);

  /* ===== DATA TABEL (TERPENGARUH SEARCH, UI ONLY) ===== */
  const tableData = useMemo(() => {
    if (!annualLeave) return [];
    const q = search.trim().toLowerCase();
    if (!q) return annualLeave;

    return annualLeave.filter((item) =>
      `${item.first_name ?? ''} ${item.last_name ?? ''}`.toLowerCase().includes(q)
    );
  }, [annualLeave, search]);

  /* ===== COLUMNS ===== */
  const userPreviewColumns: ColumnDef<IAnnualLeaveBalance>[] = [
    {
      accessorKey: 'name',
      header: 'Nama',
      cell: ({ row }) => (
        <div className="font-medium text-black">
          {row.original.first_name} {row.original.last_name}
        </div>
      ),
    },
    {
      accessorKey: 'quota_days',
      header: 'Jatah Cuti',
      cell: ({ row }) => (
        <div className="text-sm text-black/60">{row.original.quota_days} Hari</div>
      ),
    },
    {
      accessorKey: 'remaining_days',
      header: 'Sisa Cuti',
      cell: ({ row }) => (
        <div className="text-sm text-black/60">{row.original.remaining_days} Hari</div>
      ),
    },
    {
      accessorKey: 'year',
      header: 'Tahun',
      cell: ({ row }) => <div className="font-medium text-black">{row.original.year}</div>,
    },
    {
      id: 'action',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {/* Edit */}
          <Button size="small" variant="ghost" onClick={() => onEdit(row.original)}>
            <Edit className="text-warning h-4 w-4" />
          </Button>

          {/* Delete */}
          <Button
            size="small"
            variant="ghost"
            onClick={() => handleDelete(row.original.id, row.original.first_name)}
          >
            <Trash2 className="text-danger h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteAnnualLeave(id);
      if (res.success) {
        alert.success('cuti tahunan berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  return (
    <div className="mx-auto max-w-6xl p-6">
      {/* PAGE HEADER */}
      <div className="mb-6">
        <div className="text-xl font-semibold text-black">Alokasi Cuti Tahunan</div>
        <div className="text-sm text-black/45">Step 1 — Pilih Tahun</div>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT */}
        <div className="lg:col-span-4">
          <Card className="h-full p-6">
            <div className="space-y-6">
              <div>
                <div className="text-sm font-semibold text-black">Tahun Alokasi</div>
                <div className="text-xs text-black/45">Pilih tahun cuti tahunan</div>
              </div>

              <div className="flex items-center justify-between">
                <Button
                  onClick={handlePrevYear}
                  variant="outline-general"
                  className="h-10 w-10 rounded-full p-0"
                  disabled={annualLeaveLoading}
                >
                  <ChevronLeft size={18} />
                </Button>

                <div className="text-4xl font-bold text-black">{year}</div>

                <Button
                  onClick={handleNextYear}
                  variant="outline-general"
                  className="h-10 w-10 rounded-full p-0"
                  disabled={annualLeaveLoading}
                >
                  <ChevronRight size={18} />
                </Button>
              </div>

              <Button
                className="h-11 w-full rounded-2xl"
                variant="black"
                disabled={annualLeaveLoading}
                onClick={() => onNext({ year })}
              >
                {hasAllocation ? 'Review / Input' : 'Lanjut'}
              </Button>

              {annualLeaveLoading && (
                <div className="text-center text-xs text-black/45">Memeriksa data alokasi…</div>
              )}

              {hasAllocation && !annualLeaveLoading && (
                <div className="text-center text-xs font-medium text-black/45">
                  Tahun ini sudah memiliki alokasi cuti. Silakan masuk ke menu <b>Edit / Review</b>.
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* RIGHT */}
        <div className="lg:col-span-8">
          <Card className="h-full p-6">
            <div className="space-y-4">
              <div className="text-sm font-semibold text-black">Ringkasan Tahun {year}</div>

              {annualLeaveLoading ? (
                <div className="text-sm text-black/45">Memuat data alokasi cuti…</div>
              ) : hasAllocation ? (
                <div className="space-y-3">
                  <div className="inline-flex rounded-lg bg-green-50 px-3 py-1 text-sm font-medium text-green-700">
                    Sudah ada alokasi
                  </div>

                  <div className="text-sm text-black/60">
                    Total user teralokasi: <b className="text-black">{uniqueUserCount}</b>
                  </div>

                  <div className="rounded-xl border border-black/10 bg-black/[0.02] p-4 text-sm text-black/65">
                    Data di bawah ini menunjukkan user yang sudah memiliki alokasi cuti tahunan
                    untuk tahun {year}.
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="inline-flex rounded-lg bg-yellow-50 px-3 py-1 text-sm font-medium text-yellow-700">
                    Belum ada alokasi
                  </div>

                  <div className="rounded-xl border border-black/10 bg-black/[0.02] p-4 text-sm text-black/65">
                    Belum terdapat data alokasi cuti tahunan untuk tahun {year}. Klik <b>Lanjut</b>{' '}
                    untuk membuat alokasi baru.
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* TABLE */}
      <div className="border-t border-black/10 pt-4">
        <div className="mb-2 flex w-full items-center gap-2 md:max-w-[420px]">
          <label className="flex w-full items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
            <Search className="h-4 w-4 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500"
            />
          </label>
        </div>

        <DataTable
          columns={userPreviewColumns}
          data={tableData}
          filterField="user.first_name"
          isRemovePagination={false}
        />

        <div className="mt-2 text-xs text-black/45">
          * Menampilkan user yang sudah memiliki alokasi cuti pada tahun {year}
        </div>
      </div>
    </div>
  );
}
