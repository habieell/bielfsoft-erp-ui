'use client';

import * as React from 'react';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Download,
  Search,
  ChevronDown,
  ChevronUp,
  LayoutList,
  LayoutGrid,
  Filter,
  Plus,
} from 'lucide-react';

import {
  REIMBURSEMENTS,
  type ReimbRow,
  type ReimbStatus,
  type ReimbType,
} from '@/lib/mock/reimbursements';

/* ===================== helpers ===================== */
const rp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

const ym = (iso: string) => iso.slice(0, 7); // YYYY-MM
const monthLabel = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
};

const badgeVariant = (s: ReimbStatus) =>
  s === 'Dibayar'
    ? ('success' as const)
    : s === 'Disetujui'
      ? ('blue' as const)
      : s === 'Menunggu'
        ? ('pending' as const)
        : ('danger' as const);

type SortKey = keyof Pick<
  ReimbRow,
  'tanggal' | 'nama' | 'nip' | 'tipe' | 'deskripsi' | 'nominal' | 'status'
>;
type SortDir = 'asc' | 'desc';

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <ChevronDown className="ml-1 h-3.5 w-3.5 opacity-40" />;
  return dir === 'asc' ? (
    <ChevronUp className="ml-1 h-3.5 w-3.5" />
  ) : (
    <ChevronDown className="ml-1 h-3.5 w-3.5" />
  );
}

/* ====== tiny components ====== */
function ViewToggle({
  value,
  onChange,
}: {
  value: 'table' | 'card';
  onChange: (v: 'table' | 'card') => void;
}) {
  return (
    <div className="inline-flex gap-1 rounded-md border border-gray-400 bg-white p-0.5">
      <Button
        type="button"
        size="large"
        variant={value === 'table' ? 'default' : 'outline'}
        className="h-9 w-9 p-0"
        onClick={() => onChange('table')}
        title="Table"
        aria-pressed={value === 'table'}
      >
        <LayoutList className="h-4 w-4" />
      </Button>

      <Button
        type="button"
        size="large"
        variant={value === 'card' ? 'default' : 'outline'}
        className="h-9 w-9 p-0"
        onClick={() => onChange('card')}
        title="Cards"
        aria-pressed={value === 'card'}
      >
        <LayoutGrid className="h-4 w-4" />
      </Button>
    </div>
  );
}

function FilterPopover({
  periode,
  setPeriode,
  periodeOpts,
  tipe,
  setTipe,
  tipeOpts,
  status,
  setStatus,
  onReset,
}: {
  periode: string;
  setPeriode: (v: string) => void;
  periodeOpts: string[];
  tipe: '' | ReimbType;
  setTipe: (v: '' | ReimbType) => void;
  tipeOpts: ReimbType[];
  status: '' | ReimbStatus;
  setStatus: (v: '' | ReimbStatus) => void;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="small"
        className="h-9 gap-1"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        title="Filter"
      >
        <Filter className="h-4 w-4" />
        <span className="hidden sm:inline">Filter</span>
      </Button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 w-72 rounded-xl border bg-white p-3 shadow-lg">
          <div className="space-y-2 text-sm">
            <select
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="w-full rounded-md border bg-white px-2 py-2"
            >
              {periodeOpts.map((p) => (
                <option key={p} value={p}>
                  {monthLabel(p)}
                </option>
              ))}
            </select>

            <select
              value={tipe}
              onChange={(e) => setTipe(e.target.value as ReimbType | '')}
              className="w-full rounded-md border bg-white px-2 py-2"
            >
              <option value="">Semua Tipe</option>
              {tipeOpts.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ReimbStatus | '')}
              className="w-full rounded-md border bg-white px-2 py-2"
            >
              <option value="">Semua Status</option>
              <option value="Menunggu">Menunggu</option>
              <option value="Disetujui">Disetujui</option>
              <option value="Ditolak">Ditolak</option>
              <option value="Dibayar">Dibayar</option>
            </select>

            <div className="flex justify-between pt-1">
              <Button
                variant="default"
                size="small"
                onClick={() => {
                  onReset();
                  setOpen(false);
                }}
              >
                Reset
              </Button>
              <Button size="small" onClick={() => setOpen(false)}>
                Terapkan
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================== page ===================== */
export default function ReimbursementListPage() {
  const router = useRouter();

  // filter & sort state
  const [q, setQ] = useState('');
  const [periode, setPeriode] = useState<string>(() => {
    const list = Array.from(new Set(REIMBURSEMENTS.map((r) => ym(r.tanggal))))
      .sort()
      .reverse();
    return list[0] ?? '';
  });
  const [tipe, setTipe] = useState<'' | ReimbType>('');
  const [status, setStatus] = useState<'' | ReimbStatus>('');

  const [sortBy, setSortBy] = useState<SortKey>('tanggal');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const [view, setView] = useState<'table' | 'card'>('table');

  const handleSort = (key: SortKey) => {
    if (sortBy === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(key);
      setSortDir('asc');
    }
  };

  // options
  const periodeOpts = useMemo(
    () =>
      Array.from(new Set(REIMBURSEMENTS.map((r) => ym(r.tanggal))))
        .sort()
        .reverse(),
    []
  );
  const tipeOpts = useMemo(() => Array.from(new Set(REIMBURSEMENTS.map((r) => r.tipe))).sort(), []);

  // filtered + sorted rows
  const rows: ReimbRow[] = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return [...REIMBURSEMENTS]
      .filter((r) => {
        if (periode && ym(r.tanggal) !== periode) return false;
        if (tipe && r.tipe !== tipe) return false;
        if (status && r.status !== status) return false;
        if (qq) {
          const bag = `${r.nama} ${r.nip} ${r.deskripsi}`.toLowerCase();
          if (!bag.includes(qq)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const A = a[sortBy];
        const B = b[sortBy];
        if (typeof A === 'number' && typeof B === 'number')
          return sortDir === 'asc' ? A - B : B - A;
        return sortDir === 'asc'
          ? String(A).localeCompare(String(B))
          : String(B).localeCompare(String(A));
      });
  }, [q, periode, tipe, status, sortBy, sortDir]);

  const totalPeriode = rows.reduce((s, r) => s + (r.nominal ?? 0), 0);

  return (
    <div className="space-y-6 p-6">
      {/* ===== Header ===== */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reimbursement</h1>
          <p className="text-muted-foreground">
            Kelola pengajuan biaya (transport, makan, kesehatan, operasional).
          </p>
        </div>
        <div className="flex gap-2">
          {/* + Pengajuan */}
          <Button asChild className="gap-2">
            <Link href="/karyawan/dinas/reimbursement/add">
              <Plus className="h-4 w-4" /> Pengajuan
            </Link>
          </Button>

          {/* Export */}
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* ===== Compact filters ===== */}
      <Card className="p-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama / NIP / deskripsi…"
              className="h-9 pl-9"
            />
          </div>

          <FilterPopover
            periode={periode}
            setPeriode={setPeriode}
            periodeOpts={periodeOpts}
            tipe={tipe}
            setTipe={setTipe}
            tipeOpts={tipeOpts}
            status={status}
            setStatus={setStatus}
            onReset={() => {
              setQ('');
              setTipe('');
              setStatus('');
            }}
          />

          <ViewToggle value={view} onChange={setView} />
        </div>
      </Card>

      {/* ===== Content ===== */}
      <Card className="overflow-hidden p-0">
        {/* TABLE VIEW */}
        {view === 'table' && (
          <>
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>

                  <TableHead onClick={() => handleSort('tanggal')} className="cursor-pointer">
                    <div className="flex items-center">
                      Tanggal
                      <SortIcon active={sortBy === 'tanggal'} dir={sortDir} />
                    </div>
                  </TableHead>

                  <TableHead onClick={() => handleSort('nama')} className="cursor-pointer">
                    <div className="flex items-center">
                      Nama / NIP
                      <SortIcon active={sortBy === 'nama'} dir={sortDir} />
                    </div>
                  </TableHead>

                  <TableHead onClick={() => handleSort('tipe')} className="cursor-pointer">
                    <div className="flex items-center">
                      Tipe
                      <SortIcon active={sortBy === 'tipe'} dir={sortDir} />
                    </div>
                  </TableHead>

                  <TableHead onClick={() => handleSort('deskripsi')} className="cursor-pointer">
                    <div className="flex items-center">
                      Deskripsi
                      <SortIcon active={sortBy === 'deskripsi'} dir={sortDir} />
                    </div>
                  </TableHead>

                  <TableHead
                    onClick={() => handleSort('nominal')}
                    className="cursor-pointer text-right"
                  >
                    <div className="ml-auto flex items-center justify-end">
                      Nominal
                      <SortIcon active={sortBy === 'nominal'} dir={sortDir} />
                    </div>
                  </TableHead>

                  <TableHead onClick={() => handleSort('status')} className="cursor-pointer">
                    <div className="flex items-center">
                      Status
                      <SortIcon active={sortBy === 'status'} dir={sortDir} />
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {rows.map((r, i) => (
                  <TableRow
                    key={r.id}
                    className="cursor-pointer align-top hover:bg-gray-50"
                    onClick={() => router.push(`/karyawan/dinas/reimbursement/${r.id}`)}
                  >
                    <TableCell className="text-center">{i + 1}</TableCell>

                    <TableCell className="whitespace-nowrap">{fmtDate(r.tanggal)}</TableCell>

                    <TableCell>
                      <div className="leading-tight font-medium">{r.nama}</div>
                      <div className="text-muted-foreground text-xs">{r.nip}</div>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">{r.tipe}</TableCell>

                    <TableCell className="max-w-[480px] truncate">{r.deskripsi}</TableCell>

                    <TableCell className="text-right whitespace-nowrap">{rp(r.nominal)}</TableCell>

                    <TableCell className="whitespace-nowrap">
                      <Badge variant={badgeVariant(r.status)}>{r.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}

                {rows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-muted-foreground py-10 text-center text-sm"
                    >
                      Tidak ada data pada filter/periode ini.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <div className="text-muted-foreground flex items-center justify-between border-t p-3 text-sm">
              <div>
                Menampilkan {rows.length} dari {REIMBURSEMENTS.length} data
              </div>
              <div className="flex items-center gap-6">
                <span>
                  Total nominal periode: <b>{rp(totalPeriode)}</b>
                </span>
              </div>
            </div>
          </>
        )}

        {/* CARD VIEW */}
        {view === 'card' && (
          <>
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((r) => (
                <div
                  key={r.id}
                  className="group cursor-pointer rounded-xl border bg-white p-4 shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
                  onClick={() => router.push(`/karyawan/dinas/reimbursement/${r.id}`)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-gray-500">{fmtDate(r.tanggal)}</div>
                      <div className="text-base leading-tight font-semibold">{r.nama}</div>
                      <div className="text-muted-foreground text-xs">{r.nip}</div>
                    </div>
                    <Badge variant={badgeVariant(r.status)}>{r.status}</Badge>
                  </div>

                  <div className="mt-3 text-sm">
                    <div className="font-medium">{r.tipe}</div>
                    <div className="text-gray-700">{r.deskripsi}</div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t pt-3">
                    <div className="text-muted-foreground text-sm">Nominal</div>
                    <div className="font-semibold">{rp(r.nominal)}</div>
                  </div>

                  <div className="mt-3 flex justify-end">
                    <Button
                      size="small"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/karyawan/dinas/reimbursement/${r.id}`);
                      }}
                    >
                      Detail
                    </Button>
                  </div>
                </div>
              ))}

              {rows.length === 0 && (
                <div className="text-muted-foreground col-span-full py-10 text-center">
                  Tidak ada data pada filter/periode ini.
                </div>
              )}
            </div>

            <div className="text-muted-foreground border-t p-3 text-right text-sm">
              Total nominal periode: <b>{rp(totalPeriode)}</b>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
