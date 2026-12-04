'use client';

import { IVehicle } from '@/types/assets';
import {
  Building2,
  MapPin,
  Car,
  Bike,
  Truck,
  Bus,
  Palette,
  Calendar,
  Hash,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export default function VehicleDetailCard({ data }: { data: IVehicle }) {
  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-black">
            {data.brand} {data.model}
          </h2>
          <p className="text-sm">{data.plate_number}</p>
        </div>

        <StatusBadge active={data.active} />
      </div>

      {/* CONTENT */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Item icon={<Building2 />} label="Company" value={data.company?.name} />
        <Item icon={<MapPin />} label="Office" value={data.office?.name} />
        <Item icon={getVehicleIcon(data.kind)} label="Jenis Kendaraan" value={mapKind(data.kind)} />
        <Item icon={<Calendar />} label="Tahun Produksi" value={data.manufacture_year} />
        <Item icon={<Palette />} label="Warna" value={data.color} />
        <Item icon={<Hash />} label="Plat Nomor" value={data.plate_number} />
      </div>
    </div>
  );
}

/* ===== helpers ===== */

function Item({ icon, label, value }: any) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-gray-50 p-3">
      <div className="text-gray-700">{icon}</div>
      <div>
        <div className="text-xs text-gray-700">{label}</div>
        <div className="text-sm font-semibold">{value ?? '-'}</div>
      </div>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="bg-success inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-green-700">
      <CheckCircle2 className="h-3 w-3" />
      Active
    </span>
  ) : (
    <span className="bg-danger inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-red-700">
      <XCircle className="h-3 w-3" />
      Inactive
    </span>
  );
}

function mapKind(kind?: string) {
  return (
    {
      CAR: 'Mobil',
      MOTORCYCLE: 'Motor',
      TRUCK: 'Truck',
      BUS: 'Bis',
      OTHER: 'Lainnya',
    }[kind ?? ''] ?? '-'
  );
}

function getVehicleIcon(kind?: string) {
  switch (kind) {
    case 'CAR':
      return <Car className="h-4 w-4" />;
    case 'MOTORCYCLE':
      return <Bike className="h-4 w-4" />;
    case 'TRUCK':
      return <Truck className="h-4 w-4" />;
    case 'BUS':
      return <Bus className="h-4 w-4" />;
    default:
      return <Car className="h-4 w-4" />;
  }
}
