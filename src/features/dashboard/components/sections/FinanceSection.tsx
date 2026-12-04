'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { Download, Clock, TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';

/* =========================
   DUMMY DATA – FINANCE (DINAS ONLY)
   ========================= */

// Komposisi pengeluaran (HANYA dari dinas)
const spendComposition = [
  {
    key: 'before_trip',
    name: 'Pengeluaran Sebelum Dinas',
    value: 18_200_000,
    color: '#2563EB', // biru
  },
  {
    key: 'after_trip',
    name: 'Pengeluaran Setelah Dinas (Reimbursement)',
    value: 9_400_000,
    color: '#F59E0B', // kuning
  },
  {
    key: 'other',
    name: 'Biaya Dinas Lainnya',
    value: 3_000_000,
    color: '#EF4444', // merah
  },
];

// Tren realisasi pengeluaran dinas
const monthlyTrend = [
  { month: 'Mar', total: 21_000_000 },
  { month: 'Apr', total: 23_500_000 },
  { month: 'Mei', total: 22_300_000 },
  { month: 'Jun', total: 24_800_000 },
  { month: 'Jul', total: 26_200_000 },
  { month: 'Agu', total: 30_600_000 },
];

// Pending approval
const pendingApproval = [
  { type: 'Dinas (Company Paid)', count: 4, amount: 12_500_000 },
  { type: 'Reimbursement', count: 7, amount: 6_300_000 },
];

/* =========================
   Utils
   ========================= */
const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

export default function FinanceDashboardDummy() {
  const totalSpend = useMemo(() => spendComposition.reduce((a, b) => a + b.value, 0), []);

  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1–12
  const [isAllTime, setIsAllTime] = useState(false);

  /* ===== Helpers ===== */
  const isFuture = (y: number, m: number) => {
    const selected = new Date(y, m - 1);
    const current = new Date(now.getFullYear(), now.getMonth());
    return selected > current;
  };

  const handlePrevMonth = () => {
    if (isAllTime) return;

    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isAllTime || isFuture(year, month + 1)) return;

    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const formatMonthLabel = (y: number, m: number) =>
    new Date(y, m - 1).toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
    });

  /* ========================= */

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Finance Dashboard</h1>
          <p className="text-gray-600">Ringkasan pengeluaran dinas & reimbursement</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Period Switcher */}
          <div className="flex items-center gap-2">
            <Button size="small" variant="black" onClick={handlePrevMonth} disabled={isAllTime}>
              <ChevronLeft size={16} />
            </Button>

            <span className="min-w-[180px] text-center font-medium">
              {isAllTime ? 'All Time' : formatMonthLabel(year, month)}
            </span>

            <Button
              size="small"
              variant="black"
              onClick={handleNextMonth}
              disabled={isAllTime || isFuture(year, month + 1)}
            >
              <ChevronRight size={16} />
            </Button>
          </div>

          {/* All Time Toggle */}
          <Button
            variant={isAllTime ? 'black' : 'outline-general'}
            onClick={() => setIsAllTime((v) => !v)}
          >
            All Time
          </Button>

          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-gray-600">
            Total Pengeluaran {isAllTime ? 'All Time' : 'Bulanan'}
          </p>
          <p className="mt-1 text-2xl font-semibold">{rp(totalSpend)}</p>
          <p className="mt-1 text-xs text-gray-500">
            {isAllTime ? 'akumulasi seluruh periode' : 'realisasi bulan berjalan'}
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs text-gray-600">Pending Approval</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-semibold">
            <Clock className="h-5 w-5" />
            {pendingApproval.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">dinas & reimbursement</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs text-gray-600">Total Reimbursement</p>
          <p className="mt-1 text-2xl font-semibold">{rp(spendComposition[1].value)}</p>
          <p className="mt-1 text-xs text-gray-500">klaim karyawan</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs text-gray-600">Cashflow Trend</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-semibold">
            <TrendingUp className="h-5 w-5" />
            Naik
          </p>
          <p className="mt-1 text-xs text-gray-500">6 bulan terakhir</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Pie */}
        <Card className="p-4">
          <h2 className="mb-1 text-lg font-semibold">Komposisi Pengeluaran</h2>
          <p className="mb-3 text-xs text-gray-500">
            Pengeluaran perusahaan berdasarkan waktu realisasi
          </p>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={spendComposition}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                >
                  {spendComposition.map((c) => (
                    <Cell key={c.key} fill={c.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => rp(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-[#2563EB]" />
              <span>Pengeluaran sebelum dinas</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-[#F59E0B]" />
              <span>Pengeluaran setelah dinas (reimbursement)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-[#EF4444]" />
              <span>Biaya dinas lainnya</span>
            </div>
          </div>
        </Card>

        {/* Line */}
        <Card className="p-4">
          <h2 className="mb-3 text-lg font-semibold">Tren Pengeluaran</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => (v / 1_000_000).toFixed(0) + 'jt'} />
                <Tooltip formatter={(v: number) => rp(v)} />
                <Line dataKey="total" stroke="#111827" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Pending Approval */}
      <Card className="p-4">
        <h2 className="mb-3 text-lg font-semibold">Pending Approval</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {pendingApproval.map((p) => (
            <div key={p.type} className="rounded-lg border p-3">
              <p className="text-sm font-medium">{p.type}</p>
              <p className="mt-1 text-xs text-gray-500">{p.count} pengajuan</p>
              <p className="mt-1 text-sm font-semibold">{rp(p.amount)}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
