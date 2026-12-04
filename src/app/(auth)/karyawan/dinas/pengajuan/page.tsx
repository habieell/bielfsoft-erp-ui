'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutList, LayoutGrid, Search, Calendar, User, MapPin } from 'lucide-react';

import PageHeading from '@/layout/page-heading';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

import TravelService, { type TRStatus } from '@/lib/dinas/travel-requests';

type View = 'table' | 'cards';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const StatusBadge = ({ s }: { s: TRStatus }) => {
  const map: Record<TRStatus, any> = {
    draft: 'gray',
    submitted: 'blue',
    approved: 'green',
    rejected: 'red',
  };
  return (
    <Badge size="small" variant={map[s] as any} className="rounded-full">
      {s}
    </Badge>
  );
};

export default function PengajuanDinasPage() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [st, setSt] = useState<TRStatus | 'ALL'>('ALL');
  const [view, setView] = useState<View>('table');

  const list = useMemo(() => TravelService.list({ q, status: st }), [q, st]);

  const STAGES: Array<TRStatus | 'ALL'> = ['ALL', 'draft', 'submitted', 'approved', 'rejected'];

  return (
    <div className="space-y-4">
      <PageHeading heading="Pengajuan Dinas" />

      <Card className="p-4 shadow-sm">
        {/* top control bar */}
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          {/* search (kiri) */}
          <div className="relative w-[260px] sm:w-[320px]">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari ID / nama / kota / tujuan…"
              className="pl-9"
            />
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-gray-600" />
          </div>

          {/* view toggle + add button (kanan) */}
          <div className="ml-auto flex items-center gap-2">
            <div className="inline-flex gap-1.5 rounded-lg border border-gray-300 bg-white p-0.5">
              <Button
                type="button"
                size="small"
                variant={view === 'table' ? 'black' : 'outline'}
                onClick={() => setView('table')}
                className={view === 'table' ? 'gap-1 rounded-md shadow-sm' : 'gap-1 rounded-md'}
                aria-pressed={view === 'table'}
              >
                <LayoutList className="h-4 w-4" /> Table
              </Button>
              <Button
                type="button"
                size="small"
                variant={view === 'cards' ? 'black' : 'outline'}
                onClick={() => setView('cards')}
                className={view === 'cards' ? 'gap-1 rounded-md shadow-sm' : 'gap-1 rounded-md'}
                aria-pressed={view === 'cards'}
              >
                <LayoutGrid className="h-4 w-4" /> Cards
              </Button>
            </div>

            <Link href="/karyawan/dinas/pengajuan/add">
              <Button variant="black">+ Pengajuan Baru</Button>
            </Link>
          </div>
        </div>

        {/* status chips */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {STAGES.map((k) => {
            const active = st === k;
            return (
              <button
                key={k}
                onClick={() => setSt(k)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                  active ? 'bg-black text-white' : 'bg-white'
                }`}
                title={k === 'ALL' ? 'Semua status' : k}
              >
                {k === 'ALL' ? 'Semua' : k}
              </button>
            );
          })}
          <div className="text-sm text-gray-600">v • {list.length} item</div>
        </div>

        {/* views */}
        {view === 'table' ? (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-gray-100 text-black">
                <tr className="text-left">
                  <th className="px-4 py-3 font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Pemohon</th>
                  <th className="px-4 py-3 font-semibold">Kota</th>
                  <th className="px-4 py-3 font-semibold">Tujuan</th>
                  <th className="px-4 py-3 font-semibold">Tanggal</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {list.map((x) => (
                  <tr
                    key={x.id}
                    className="cursor-pointer bg-white transition hover:bg-gray-50"
                    onClick={() =>
                      router.push(`/karyawan/dinas/pengajuan/${encodeURIComponent(x.id)}`)
                    }
                  >
                    <td className="px-4 py-4 font-semibold tracking-wide text-black">{x.id}</td>
                    <td className="px-4 py-4 text-black">{x.employeeName}</td>
                    <td className="px-4 py-4 text-black">{x.city}</td>
                    <td className="px-4 py-4 text-black">{x.purpose}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-black">
                      {fmtDate(x.departDate)} — {fmtDate(x.returnDate)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge s={x.status} />
                    </td>
                    <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/karyawan/dinas/pengajuan/${x.id}`}>
                          <Button size="small" variant="outline-general">
                            Detail
                          </Button>
                        </Link>
                        <Link href={`/karyawan/dinas/pengajuan/edit/${x.id}`}>
                          <Button size="small" variant="outline-general">
                            Edit
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
                {!list.length && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-700">
                      Tidak ada data.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((x) => (
              <Link key={x.id} href={`/karyawan/dinas/pengajuan/${x.id}`} className="block">
                <Card className="rounded-2xl border shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex h-full flex-col p-5">
                    <div className="mb-3 flex items-start justify-between">
                      <div>
                        <div className="text-muted-foreground text-xs">Pengajuan</div>
                        <div className="text-lg font-semibold">{x.id}</div>
                      </div>
                      <StatusBadge s={x.status} />
                    </div>

                    <div className="mb-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-[15px]">
                      <User className="mt-[2px] h-4 w-4 text-gray-500" />
                      <div className="truncate">{x.employeeName}</div>

                      <MapPin className="mt-[2px] h-4 w-4 text-gray-500" />
                      <div className="truncate">{x.city}</div>

                      <Calendar className="mt-[2px] h-4 w-4 text-gray-500" />
                      <div className="truncate">
                        {fmtDate(x.departDate)} — {fmtDate(x.returnDate)}
                      </div>
                    </div>

                    <div className="mt-auto flex justify-end gap-2">
                      <Link href={`/karyawan/dinas/pengajuan/edit/${x.id}`}>
                        <Button size="small" variant="outline">
                          Edit
                        </Button>
                      </Link>
                      <Button size="small" variant="outline" asChild>
                        <Link href={`/karyawan/dinas/pengajuan/${x.id}`}>Detail</Link>
                      </Button>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
