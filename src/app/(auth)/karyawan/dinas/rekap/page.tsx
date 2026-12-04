'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// recharts (hanya dipakai kondisional)
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';

/* ===================== MOCK DATA ===================== */
type Rec = {
  id: string;
  pemohon: string;
  kota: string;
  tujuan: string;
  tgl: string; // yyyy-mm-dd
  status: 'disetujui' | 'terkirim' | 'draft';
  biaya: number;
};
const ROWS: Rec[] = [
  {
    id: 'PD-0001',
    pemohon: 'Budi',
    kota: 'Surabaya',
    tujuan: 'Audit',
    tgl: '2025-01-14',
    status: 'disetujui',
    biaya: 2_000_000,
  },
  {
    id: 'PD-0002',
    pemohon: 'Rani',
    kota: 'Bandung',
    tujuan: 'Meeting',
    tgl: '2025-02-20',
    status: 'terkirim',
    biaya: 1_250_000,
  },
  {
    id: 'PD-0003',
    pemohon: 'Dimas',
    kota: 'Medan',
    tujuan: 'Training',
    tgl: '2025-02-22',
    status: 'draft',
    biaya: 980_000,
  },
  {
    id: 'PD-0004',
    pemohon: 'Sinta',
    kota: 'Surabaya',
    tujuan: 'Audit',
    tgl: '2025-03-05',
    status: 'disetujui',
    biaya: 1_750_000,
  },
  {
    id: 'PD-0005',
    pemohon: 'Budi',
    kota: 'Bandung',
    tujuan: 'Meeting',
    tgl: '2025-03-18',
    status: 'terkirim',
    biaya: 1_150_000,
  },
  {
    id: 'PD-0006',
    pemohon: 'Nadia',
    kota: 'Jakarta',
    tujuan: 'Review',
    tgl: '2025-04-02',
    status: 'disetujui',
    biaya: 1_950_000,
  },
  {
    id: 'PD-0007',
    pemohon: 'Budi',
    kota: 'Surabaya',
    tujuan: 'Audit',
    tgl: '2025-04-16',
    status: 'disetujui',
    biaya: 1_600_000,
  },
  {
    id: 'PD-0008',
    pemohon: 'Rani',
    kota: 'Bandung',
    tujuan: 'Meeting',
    tgl: '2025-05-03',
    status: 'terkirim',
    biaya: 1_300_000,
  },
  {
    id: 'PD-0009',
    pemohon: 'Dimas',
    kota: 'Medan',
    tujuan: 'Training',
    tgl: '2025-06-11',
    status: 'draft',
    biaya: 900_000,
  },
  {
    id: 'PD-0010',
    pemohon: 'Nadia',
    kota: 'Jakarta',
    tujuan: 'Review',
    tgl: '2025-06-23',
    status: 'disetujui',
    biaya: 2_070_000,
  },
  {
    id: 'PD-0011',
    pemohon: 'Rani',
    kota: 'Bandung',
    tujuan: 'Meeting',
    tgl: '2025-07-09',
    status: 'disetujui',
    biaya: 1_480_000,
  },
  {
    id: 'PD-0012',
    pemohon: 'Budi',
    kota: 'Surabaya',
    tujuan: 'Audit',
    tgl: '2025-07-28',
    status: 'terkirim',
    biaya: 1_200_000,
  },
];

/* ===================== HELPERS ===================== */
const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;
const sum = (a: number[]) => a.reduce((t, n) => t + n, 0);
const mean = (a: number[]) => (a.length ? sum(a) / a.length : 0);
const median = (a: number[]) => {
  if (!a.length) return 0;
  const b = [...a].sort((x, y) => x - y);
  const m = Math.floor(b.length / 2);
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const variance = (a: number[]) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return mean(a.map((v) => (v - m) ** 2));
};

/* ===================== PAGE ===================== */
export default function RekapDinas() {
  const [year, setYear] = useState('2025');

  const rows = useMemo(() => ROWS.filter((r) => r.tgl.startsWith(year)), [year]);

  // KPI
  const totalTrip = rows.length;
  const totalCost = sum(rows.map((r) => r.biaya));
  const avgCost = mean(rows.map((r) => r.biaya));
  const medCost = median(rows.map((r) => r.biaya));

  // top kota & pemohon
  const countBy = (key: keyof Rec) =>
    Array.from(
      rows.reduce(
        (m, r) => m.set(r[key] as string, (m.get(r[key] as string) ?? 0) + 1),
        new Map<string, number>()
      )
    ).sort((a, b) => b[1] - a[1]);

  const topCities = countBy('kota').slice(0, 5);
  const topPemohon = countBy('pemohon').slice(0, 5);

  // status
  const statusCount = rows.reduce(
    (acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }),
    {} as Record<Rec['status'], number>
  );

  // Tren bulanan + logika kapan chart dipakai
  const trend = useMemo(() => {
    const base = Array.from({ length: 12 }, (_, i) => ({
      name: bulan[i],
      trip: 0,
      biaya: 0,
    }));
    rows.forEach((r) => {
      const m = Number(r.tgl.slice(5, 7)) - 1;
      base[m].trip += 1;
      base[m].biaya += r.biaya;
    });
    return base;
  }, [rows]);

  const tripSeries = trend.map((t) => t.trip).filter((v) => v > 0);
  // const biayaSeries = trend.map((t) => t.biaya).filter((v) => v > 0);

  // tampilkan chart hanya bila: data minimal 3 titik & ada variasi
  const showTripChart = tripSeries.length >= 3 && variance(tripSeries) > 0;
  // const showBiayaChart = biayaSeries.length >= 3 && variance(biayaSeries) > 0;

  return (
    <div className="space-y-4">
      {/* Header + filter tahun */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Rekap Dinas</h2>
        <div className="inline-flex items-center gap-2">
          <span className="text-xs text-gray-600">Tahun</span>
          <Select defaultValue={year} onValueChange={setYear}>
            <SelectTrigger className="h-8 w-[100px]">
              <SelectValue placeholder="Tahun" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2024">2024</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="shadow-sm">
          <CardHeader className="px-5 py-3 text-sm text-gray-600">Total Pengajuan</CardHeader>
          <CardContent className="px-5 pb-5 text-2xl font-bold">{totalTrip}</CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="px-5 py-3 text-sm text-gray-600">Total Biaya</CardHeader>
          <CardContent className="px-5 pb-5 text-2xl font-bold">{rp(totalCost)}</CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="px-5 py-3 text-sm text-gray-600">Rata-rata Biaya/Trip</CardHeader>
          <CardContent className="px-5 pb-5 text-2xl font-bold">
            {rp(Math.round(avgCost))}
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="px-5 py-3 text-sm text-gray-600">Median Biaya/Trip</CardHeader>
          <CardContent className="px-5 pb-5 text-2xl font-bold">
            {rp(Math.round(medCost))}
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Tren + Distribusi Kota */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="shadow-sm lg:col-span-2">
          <CardHeader className="px-5 py-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">Aktivitas Bulanan</p>
              <Badge size="small" variant="blue" className="rounded-full">
                {totalTrip} trip
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="px-2 pt-2 pb-5">
            {showTripChart ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ left: 6, right: 12 }}>
                    <defs>
                      <linearGradient id="gTrip" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="trip" stroke="#3b82f6" fill="url(#gTrip)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyInsight
                title="Tren tidak ditampilkan"
                desc="Data bulanan terlalu sedikit atau tidak bervariasi. Gunakan tabel ringkas di bawah."
              >
                <SimpleGrid
                  items={trend
                    .filter((t) => t.trip > 0)
                    .map((t) => ({
                      label: t.name,
                      value: `${t.trip} trip`,
                    }))}
                />
              </EmptyInsight>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="px-5 py-4">
            <p className="text-sm text-gray-600">Distribusi Kota</p>
          </CardHeader>
          <CardContent className="px-2 pt-2 pb-5">
            {topCities.length >= 3 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topCities.map(([name, value]) => ({
                      name,
                      value,
                    }))}
                    margin={{ left: 6, right: 12 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyInsight
                title="Grafik kota tidak diperlukan"
                desc="Jumlah kota unik sedikit. Ditampilkan sebagai daftar."
              >
                <SimpleGrid
                  items={topCities.map(([name, v]) => ({
                    label: name,
                    value: `${v} trip`,
                  }))}
                />
              </EmptyInsight>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: ringkasan status + top performer + biaya terbesar */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="px-5 py-4">
            <p className="text-sm text-gray-600">Ringkasan Status</p>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <SimpleGrid
              items={[
                {
                  label: 'Disetujui',
                  value: statusCount.disetujui || 0,
                },
                {
                  label: 'Terkirim',
                  value: statusCount.terkirim || 0,
                },
                {
                  label: 'Draft',
                  value: statusCount.draft || 0,
                },
              ]}
            />
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="px-5 py-4">
            <p className="text-sm text-gray-600">Top Pemohon</p>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <SimpleList
              items={topPemohon.map(([name, v]) => ({
                label: name,
                right: `${v} trip`,
              }))}
              empty="Belum ada data pemohon."
            />
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="px-5 py-4">
            <p className="text-sm text-gray-600">Biaya Terbesar</p>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <SimpleList
              items={[...rows]
                .sort((a, b) => b.biaya - a.biaya)
                .slice(0, 5)
                .map((r) => ({
                  label: `${r.id} • ${r.pemohon} • ${r.kota}`,
                  right: rp(r.biaya),
                }))}
              empty="Belum ada data biaya."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ===================== SMALL REUSABLES ===================== */
function SimpleGrid({ items }: { items: { label: string; value: string | number }[] }) {
  if (!items.length) return <p className="text-sm text-gray-600">Tidak ada data.</p>;
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((it) => (
        <div
          key={it.label}
          className="flex items-center justify-between rounded-lg border px-3 py-2"
        >
          <span className="text-sm text-gray-700">{it.label}</span>
          <span className="text-sm font-semibold text-black">{it.value}</span>
        </div>
      ))}
    </div>
  );
}

function SimpleList({
  items,
  empty,
}: {
  items: { label: string; right?: string }[];
  empty?: string;
}) {
  if (!items.length) return <p className="text-sm text-gray-600">{empty || 'Tidak ada data.'}</p>;
  return (
    <ul className="space-y-2">
      {items.map((it, i) => (
        <li
          key={i}
          className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
        >
          <span className="text-gray-800">{it.label}</span>
          {it.right ? <span className="font-semibold">{it.right}</span> : null}
        </li>
      ))}
    </ul>
  );
}

function EmptyInsight({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border p-4 text-sm">
      <p className="font-semibold text-black">{title}</p>
      <p className="mt-1 mb-3 text-gray-600">{desc}</p>
      {children}
    </div>
  );
}
