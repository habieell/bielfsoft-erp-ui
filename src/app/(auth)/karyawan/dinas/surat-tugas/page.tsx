'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PageHeading from '@/layout/page-heading';
import { Search, LayoutList, LayoutGrid, ChevronUp, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getLocal } from '@/utils/clientStorage';
import { suratTugas as ROWS, type SuratTugas, type STStatus } from '@/lib/mock/surat-tugas';

/* ---------- helpers ---------- */
const fmt = (d: string) =>
  new Date(d).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

function StatusBadge({ s }: { s: STStatus }) {
  if (s === 'ISSUED')
    return (
      <Badge variant="blue" className="rounded-full">
        Issued
      </Badge>
    );
  return <Badge className="rounded-full bg-gray-200 text-gray-800">Cancelled</Badge>;
}

// ambil nama user (opsional). Jika tidak ada, tampilkan semua data.
function useCurrentEmployeeName() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    try {
      const cand = getLocal('hris:name') || getLocal('user:name') || getLocal('me:name');
      setName(cand);
    } catch {}
  }, []);
  return name;
}

function ClientOnly({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m ? <>{children}</> : null;
}

function ViewToggle({
  value,
  onChange,
}: {
  value: 'table' | 'card';
  onChange: (v: 'table' | 'card') => void;
}) {
  return (
    <div className="inline-flex gap-1.5 rounded-lg border border-gray-300 bg-white p-0.5">
      <Button
        type="button"
        size="small"
        variant={value === 'table' ? 'black' : 'outline'}
        onClick={() => onChange('table')}
        className={value === 'table' ? 'gap-1 rounded-md shadow-sm' : 'gap-1 rounded-md'}
      >
        <LayoutList className="h-4 w-4" /> Table
      </Button>
      <Button
        type="button"
        size="small"
        variant={value === 'card' ? 'black' : 'outline'}
        onClick={() => onChange('card')}
        className={value === 'card' ? 'gap-1 rounded-md shadow-sm' : 'gap-1 rounded-md'}
      >
        <LayoutGrid className="h-4 w-4" /> Cards
      </Button>
    </div>
  );
}

/* ---------- sorting ---------- */
type SortKey = 'id' | 'pdId' | 'pemohon' | 'kota' | 'tgl' | 'status';
type SortDir = 'asc' | 'desc';

function compare(a: SuratTugas, b: SuratTugas, key: SortKey) {
  switch (key) {
    case 'tgl':
      return new Date(a.issuedAt).getTime() - new Date(b.issuedAt).getTime();
    case 'pemohon':
      return (a.assignees[0]?.name || '').localeCompare(b.assignees[0]?.name || '', 'id');
    case 'kota':
      return (a.trip.destination || '').localeCompare(b.trip.destination || '', 'id');
    case 'status':
      return (a.status === 'ISSUED' ? 1 : 0) - (b.status === 'ISSUED' ? 1 : 0);
    case 'pdId':
      return a.pdId.localeCompare(b.pdId, 'id');
    default:
      return a.id.localeCompare(b.id, 'id');
  }
}

function SortHead({
  label,
  col,
  sortKey,
  sortDir,
  onToggle,
  className = '',
}: {
  label: string;
  col: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onToggle: (k: SortKey) => void;
  className?: string;
}) {
  const active = sortKey === col;
  return (
    <th className={`px-4 py-3 ${className}`}>
      <button
        type="button"
        onClick={() => onToggle(col)}
        className={`inline-flex items-center gap-1 hover:opacity-80 ${active ? 'text-black' : 'text-gray-600'}`}
      >
        <span>{label}</span>
        {active ? (
          sortDir === 'asc' ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )
        ) : (
          <ChevronDown className="h-4 w-4 opacity-30" />
        )}
      </button>
    </th>
  );
}

/* ---------- page (role karyawan) ---------- */
export default function SuratTugasListPage() {
  const router = useRouter();
  const meName = useCurrentEmployeeName(); // optional, kalau ada → filter “milik saya”
  const [q, setQ] = useState('');
  const [view, setView] = useState<'table' | 'card'>('table');
  const [sortKey, setSortKey] = useState<SortKey>('tgl');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const toggleSort = (k: SortKey) => {
    if (k === sortKey) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(k);
      setSortDir(k === 'tgl' ? 'desc' : 'asc');
    }
  };

  // filter keyword
  const rowsFilteredKw = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return ROWS.filter((r) => {
      const fields = [r.id, r.pdId, r.trip.destination, r.assignees.map((a) => a.name).join(' ')];
      return !kw || fields.some((f) => f.toLowerCase().includes(kw));
    });
  }, [q]);

  // filter “milik saya” kalau meName tersedia
  const rowsMine = useMemo(() => {
    if (!meName) return rowsFilteredKw;
    const nm = meName.toLowerCase();
    return rowsFilteredKw.filter((r) =>
      (r.assignees || []).some((a) => (a?.name || '').toLowerCase().includes(nm))
    );
  }, [rowsFilteredKw, meName]);

  // sorting
  const rowsSorted = useMemo(() => {
    const list = [...rowsMine].sort((a, b) => {
      const cmp = compare(a, b, sortKey);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [rowsMine, sortKey, sortDir]);

  const goDetail = (id: string) => router.push(`/karyawan/dinas/surat-tugas/${id}`);

  return (
    <div className="mx-auto w-full max-w-[1700px] space-y-6 px-6 pb-12">
      <PageHeading heading="Surat Tugas Saya" />

      <Card className="shadow-sm">
        <CardHeader className="sticky top-0 z-10 bg-white/90 px-5 py-4 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold">Daftar Surat Tugas</h2>

            {/* RIGHT CLUSTER */}
            <div className="ml-auto flex w-full items-center justify-end gap-2 sm:w-auto">
              <div className="relative w-full sm:w-[360px]">
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari No. ST / PD / pemohon / kota…"
                  className="pl-9"
                />
                <Search className="absolute top-2.5 left-3 h-4 w-4 text-gray-600" />
              </div>

              <ClientOnly>
                <ViewToggle value={view} onChange={setView} />
              </ClientOnly>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* TABLE */}
          {view === 'table' && (
            <div className="overflow-x-auto">
              <div className="min-w-[980px] overflow-hidden rounded-lg border border-gray-200">
                <table className="w-full border-collapse text-sm">
                  <thead className="bg-gray-50 text-left text-xs font-medium text-gray-600">
                    <tr>
                      <SortHead
                        label="No. ST"
                        col="id"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onToggle={toggleSort}
                      />
                      <SortHead
                        label="PD"
                        col="pdId"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onToggle={toggleSort}
                      />
                      <SortHead
                        label="Pemohon"
                        col="pemohon"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onToggle={toggleSort}
                      />
                      <SortHead
                        label="Kota"
                        col="kota"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onToggle={toggleSort}
                        className="hidden md:table-cell"
                      />
                      <SortHead
                        label="Tanggal"
                        col="tgl"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onToggle={toggleSort}
                      />
                      <SortHead
                        label="Status"
                        col="status"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onToggle={toggleSort}
                        className="text-right"
                      />
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {rowsSorted.map((r, idx) => (
                      <tr
                        key={r.id}
                        className={`cursor-pointer transition hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'}`}
                        onClick={() => goDetail(r.id)}
                      >
                        <td className="px-4 py-3 font-semibold">{r.id}</td>
                        <td className="px-4 py-3">{r.pdId}</td>
                        <td className="px-4 py-3">{r.assignees[0]?.name || '-'}</td>
                        <td className="hidden px-4 py-3 md:table-cell">{r.trip.destination}</td>
                        <td className="px-4 py-3">{fmt(r.issuedAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <StatusBadge s={r.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <Button
                              size="small"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                goDetail(r.id);
                              }}
                            >
                              Detail
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {rowsSorted.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                          Tidak ada data.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CARDS */}
          {view === 'card' && (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {rowsSorted.map((r) => (
                <div
                  key={r.id}
                  className="group cursor-pointer rounded-xl border bg-white p-4 shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
                  onClick={() => goDetail(r.id)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-gray-500">Surat Tugas</div>
                      <div className="text-base font-semibold">{r.id}</div>
                      <div className="text-xs text-gray-500">PD: {r.pdId}</div>
                    </div>
                    <StatusBadge s={r.status} />
                  </div>

                  <div className="mt-3 text-sm">
                    <div className="font-medium">{r.assignees[0]?.name}</div>
                    <div className="text-gray-600">{r.trip.destination}</div>
                    <div className="text-gray-600">{fmt(r.issuedAt)}</div>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <Button size="small" variant="outline">
                      Detail
                    </Button>
                  </div>
                </div>
              ))}
              {rowsSorted.length === 0 && (
                <div className="col-span-full py-10 text-center text-gray-500">Tidak ada data.</div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
