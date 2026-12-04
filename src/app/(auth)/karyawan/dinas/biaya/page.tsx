'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

type Biaya = {
  id: string;
  pengajuanId: string;
  pemohon: string;
  total: number;
  status: 'approved' | 'submitted' | 'draft';
};

const MOCK: Biaya[] = [
  {
    id: 'BD-0001',
    pengajuanId: 'PD-0001',
    pemohon: 'Budi Santoso',
    total: 1_850_000,
    status: 'approved',
  },
  {
    id: 'BD-0002',
    pengajuanId: 'PD-0002',
    pemohon: 'Rani Putri',
    total: 760_000,
    status: 'submitted',
  },
];

const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

function StatusBadge({ s }: { s: Biaya['status'] }) {
  const map: Record<Biaya['status'], { label: string; variant: any }> = {
    approved: { label: 'Disetujui', variant: 'green' },
    submitted: { label: 'Terkirim', variant: 'blue' },
    draft: { label: 'Draft', variant: 'gray' },
  };
  const v = map[s];
  return (
    <Badge size="small" variant={v.variant as any} className="rounded-full">
      {v.label}
    </Badge>
  );
}

export default function BiayaDinasList() {
  const [q, setQ] = useState('');

  const data = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return MOCK;
    return MOCK.filter((x) =>
      [x.id, x.pengajuanId, x.pemohon].some((f) => f.toLowerCase().includes(k))
    );
  }, [q]);

  return (
    <div className="space-y-4">
      {/* Heading + actions */}
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">Biaya Dinas</h2>
        <div className="relative ltr:ml-auto rtl:mr-auto">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari no / pengajuan / pemohon…"
            className="w-[280px] pl-9"
          />
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-gray-600" />
        </div>
        <Link href="/hc/dinas/biaya/add">
          <Button variant="black">
            <Plus /> Klaim Biaya
          </Button>
        </Link>
      </div>

      <Card className="p-0 shadow-sm">
        {/* Header kolom (desktop) */}
        <div className="hidden grid-cols-12 gap-3 border-b bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 sm:grid">
          <div className="col-span-2">No</div>
          <div className="col-span-2">Pengajuan</div>
          <div className="col-span-3">Pemohon</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2 text-right">Total</div>
          <div className="col-span-1 text-right">Aksi</div>
        </div>

        {/* Rows */}
        <ul className="divide-y">
          {data.map((x) => (
            <li key={x.id} className="px-3 py-3 sm:py-2.5">
              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-3">
                {/* No (ID) + status (mobile) */}
                <div className="col-span-2 flex items-center gap-2">
                  <span className="font-semibold text-black">{x.id}</span>
                  <span className="sm:hidden">
                    <StatusBadge s={x.status} />
                  </span>
                </div>

                {/* Pengajuan */}
                <div className="col-span-2 text-black">{x.pengajuanId}</div>

                {/* Pemohon */}
                <div className="col-span-3">
                  <p className="font-medium text-black">{x.pemohon}</p>
                </div>

                {/* Status (desktop) */}
                <div className="col-span-2 hidden sm:block">
                  <StatusBadge s={x.status} />
                </div>

                {/* Total */}
                <div className="col-span-2 text-right font-medium text-black">{rp(x.total)}</div>

                {/* Actions */}
                <div className="col-span-1 flex items-center justify-end gap-2">
                  <Link href={`/dinas/biaya/detail/${x.id}`}>
                    <Button variant="outline">Detail</Button>
                  </Link>
                </div>

                {/* Actions (mobile stacked) */}
                <div className="sm:hidden">
                  <div className="mt-2 flex gap-2">
                    <Link href={`/dinas/biaya/detail${x.id}`}>
                      <Button variant="outline">Detail</Button>
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          ))}

          {data.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-gray-700">
              Tidak ada klaim yang cocok dengan pencarian.
            </li>
          )}
        </ul>
      </Card>
    </div>
  );
}
