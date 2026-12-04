'use client';

import {
  Layers,
  Hash,
  ListOrdered,
  Calculator,
  DollarSign,
  FileText,
  CheckCircle2,
  XCircle,
  PlusCircle,
  MinusCircle,
  Receipt,
} from 'lucide-react';
import { IContractComponentType } from '@/types/contract';

export default function ContractComponentTypeDetailCard({
  data,
}: {
  data: IContractComponentType;
}) {
  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-black">{data.name}</h2>
          <p className="text-sm text-black/60">Kode: {data.group_code}</p>
        </div>

        <StatusBadge active={data.is_active} />
      </div>

      {/* CONTENT */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Item
          icon={<Layers className="h-4 w-4" />}
          label="Grup Tampilan"
          value={data.display_group}
        />

        <Item icon={<Hash className="h-4 w-4" />} label="Kode Grup" value={data.group_code} />

        <Item
          icon={<ListOrdered className="h-4 w-4" />}
          label="Urutan Tampilan"
          value={data.display_order}
        />

        <Item
          icon={<Calculator className="h-4 w-4" />}
          label="Dasar Perhitungan"
          value={mapCalcBasis(data.calc_basis)}
        />

        <Item
          icon={<DollarSign className="h-4 w-4" />}
          label="Nilai Default"
          value={`${formatCurrency(data.default_amount)} ${data.currency_code}`}
        />

        <Item
          icon={
            data.is_addition ? (
              <PlusCircle className="h-4 w-4" />
            ) : (
              <MinusCircle className="h-4 w-4" />
            )
          }
          label="Tipe Komponen"
          value={data.is_addition ? 'Penambah (Addition)' : 'Pengurang (Deduction)'}
        />

        <Item
          icon={<Receipt className="h-4 w-4" />}
          label="Perlakuan Pajak"
          value={data.taxable ? 'Dikenakan Pajak' : 'Tidak Dikenakan Pajak'}
        />

        <Item icon={<FileText className="h-4 w-4" />} label="Catatan" value={data.note} />
      </div>
    </div>
  );
}

/* =========================
   HELPERS
   ========================= */

function Item({
  icon,
  label,
  value,
  full = false,
}: {
  icon: React.ReactNode;
  label: string;
  value?: any;
  full?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-lg border bg-gray-50 p-3 ${
        full ? 'md:col-span-2' : ''
      }`}
    >
      <div className="text-gray-700">{icon}</div>
      <div>
        <div className="text-xs text-black">{label}</div>
        <div className="text-sm font-semibold">
          {value !== undefined && value !== '' ? value : '-'}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
      <CheckCircle2 className="h-3 w-3" />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-gray-200 px-3 py-1 text-xs font-semibold text-gray-600">
      <XCircle className="h-3 w-3" />
      Nonaktif
    </span>
  );
}

function mapCalcBasis(basis: string) {
  return (
    {
      fixed: 'Nilai Tetap',
      percentage: 'Persentase',
      formula: 'Formula',
      flat: 'Nilai Tetap',
    }[basis] ?? basis
  );
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('id-ID').format(amount);
}
