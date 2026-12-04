// ui-hris/src/features/dinas/pengajuan/components/VehicleUsageInfoCard.tsx

'use client';

import React, { useMemo } from 'react';
import { CarFront, UserRound, CalendarClock, Gauge, Pencil } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { safeText, fmtDateTimeID } from '../utils/businessTrip.format';

type IconType = React.ComponentType<{ className?: string }>;

function fmtOdo(v: any) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '-';
  const isInt = Math.abs(n - Math.round(n)) < 1e-9;
  return isInt ? String(Math.round(n)) : n.toFixed(1);
}

function InfoTile({
  icon: Icon,
  label,
  value,
  subValue,
}: {
  icon: IconType;
  label: string;
  value: React.ReactNode;
  subValue?: React.ReactNode;
}) {
  return (
    <div className="w-full max-w-full overflow-hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
          <Icon className="h-5 w-5 text-black/60" />
        </div>

        {/* IMPORTANT: min-w-0 biar konten bisa wrap & gak overflow */}
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold text-black/45">{label}</div>

          {/* jangan truncate global, biar node (div) bisa wrap normal */}
          <div className="mt-1 max-w-full text-[14px] leading-snug font-semibold break-words text-black">
            {value}
          </div>

          {subValue ? (
            <div className="mt-1 max-w-full text-[12px] leading-snug font-semibold break-words text-black/55">
              {subValue}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function VehicleUsageInfoCard({
  show,
  usage,
  tripDetail,
  tripStartISO,
  tripEndISO,
  canEdit,
  onEdit,
}: {
  show: boolean;
  loading?: boolean;
  usage?: any;
  tripDetail?: any;
  tripStartISO?: string;
  tripEndISO?: string;
  onRefresh?: () => void;
  canEdit?: boolean;
  onEdit?: () => void;
}) {
  const requiresCompanyVehicle = !!(
    tripDetail?.requires_company_vehicle ?? tripDetail?.requiresCompanyVehicle
  );

  const computed = useMemo(() => {
    const u = usage || {};

    const vehiclePlate =
      safeText(u?.vehicle?.plate_number) ||
      safeText(u?.vehicle_plate) ||
      safeText(u?.vehicle_plate_number) ||
      safeText(u?.vehicle?.plate) ||
      '-';

    const vehicleName = [
      safeText(u?.vehicle?.brand),
      safeText(u?.vehicle?.model),
      safeText(u?.vehicle?.kind),
    ]
      .filter(Boolean)
      .join(' ')
      .trim();

    const driverName =
      safeText([u?.driver?.first_name, u?.driver?.last_name].filter(Boolean).join(' ')) ||
      safeText(u?.driver?.full_name) ||
      safeText(u?.driver?.name) ||
      safeText(u?.driver_name) ||
      '-';

    const driverNip =
      safeText(u?.driver?.nip) ||
      safeText(u?.driver_nip) ||
      safeText(u?.driver?.employee_id) ||
      '-';

    const startISO =
      safeText(u?.start_time) ||
      safeText(u?.period_from) ||
      safeText(u?.from) ||
      safeText(tripStartISO) ||
      '';

    const endISO =
      safeText(u?.end_time) ||
      safeText(u?.period_to) ||
      safeText(u?.to) ||
      safeText(tripEndISO) ||
      '';

    // buat mobile: jangan bikin satu string panjang yang rawan overflow
    const timeFrom = startISO ? fmtDateTimeID(startISO) : '';
    const timeTo = endISO ? fmtDateTimeID(endISO) : '';

    const odoStartRaw = u?.odometer_start ?? u?.odo_start ?? u?.odometerStart;
    const odoEndRaw = u?.odometer_end ?? u?.odo_end ?? u?.odometerEnd;

    const odoStart = Number(odoStartRaw);
    const odoEnd = Number(odoEndRaw);

    const hasStart = Number.isFinite(odoStart);
    const hasEnd = Number.isFinite(odoEnd);

    const distance = hasStart && hasEnd ? odoEnd - odoStart : null;
    const distanceText =
      distance === null ? '—' : Number.isFinite(distance) ? `${fmtOdo(distance)} km` : '—';

    const odoStatus =
      hasStart && hasEnd
        ? { label: 'Lengkap', variant: 'success' as any }
        : hasStart && !hasEnd
          ? { label: 'End belum diisi', variant: 'pending' as any }
          : { label: 'Belum ada odometer', variant: 'outline' as any };

    return {
      vehiclePlate,
      vehicleName: vehicleName || '-',
      driverName,
      driverNip,
      timeFrom,
      timeTo,
      odoStartText: hasStart ? fmtOdo(odoStart) : '-',
      odoEndText: hasEnd ? fmtOdo(odoEnd) : '-',
      distanceText,
      odoStatus,
    };
  }, [usage, tripStartISO, tripEndISO]);

  const actionsCols = canEdit && onEdit ? 'grid-cols-2' : 'grid-cols-1';

  if (!show) return null;

  return (
    <Card className="w-full max-w-full overflow-hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
              <CarFront className="h-5 w-5 text-black/70" />
            </div>

            <div className="min-w-0">
              <div className="text-sm font-semibold text-black">Vehicle Usage</div>
              <div className="mt-0.5 text-xs font-semibold text-black/55">
                Tampil jika dinas pakai kendaraan kantor & sudah approved HR.
              </div>
            </div>
          </div>

          {/* BADGES: kasih max-w + truncate internal biar gak nyodor keluar */}
          <div className="mt-3 flex max-w-full flex-wrap items-center gap-2">
            <Badge variant="outline" size="small" className="max-w-full">
              <span className="max-w-full truncate">
                {requiresCompanyVehicle ? 'Kendaraan Perusahaan' : 'Tanpa Kendaraan'}
              </span>
            </Badge>

            <Badge variant={computed.odoStatus.variant} size="small" className="max-w-full">
              <span className="max-w-full truncate">{computed.odoStatus.label}</span>
            </Badge>

            {usage?.id ? (
              <Badge variant="outline" size="small" className="max-w-full">
                <span className="mr-1 shrink-0">Usage ID:</span>
                <span className="min-w-0 truncate">{String(usage.id)}</span>
              </Badge>
            ) : (
              <Badge variant="outline" size="small" className="max-w-full">
                <span className="max-w-full truncate">Usage belum terbentuk</span>
              </Badge>
            )}
          </div>
        </div>

        {/* ACTIONS: di mobile jadi grid biar gak overflow */}
        <div className={`hidden sm:flex ${actionsCols} gap-2 sm:justify-end`}>
          {canEdit && onEdit ? (
            <Button
              type="button"
              variant="black"
              size="small"
              onClick={onEdit}
              className="h-10 w-full rounded-2xl sm:w-auto"
            >
              <Pencil className="mr-2 h-4 w-4" />
              Edit Odometer
            </Button>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid max-w-full gap-3 lg:grid-cols-2">
        <InfoTile
          icon={CarFront}
          label="Vehicle"
          value={computed.vehiclePlate}
          subValue={computed.vehicleName}
        />

        <InfoTile
          icon={UserRound}
          label="Driver"
          value={computed.driverName}
          subValue={computed.driverNip !== '-' ? `NIP: ${computed.driverNip}` : '-'}
        />

        {/* Time Window: dibikin 2 baris biar aman di mobile */}
        <InfoTile
          icon={CalendarClock}
          label="Time Window"
          value={
            computed.timeFrom && computed.timeTo ? (
              <div className="flex flex-col gap-1">
                <div className="break-words">{computed.timeFrom}</div>
                <div className="break-words text-black/60">→ {computed.timeTo}</div>
              </div>
            ) : (
              '-'
            )
          }
        />

        <InfoTile
          icon={Gauge}
          label="Odometer"
          value={
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold">Start:</span>
              <span className="tabular-nums">{computed.odoStartText}</span>
              <span className="text-black/30">•</span>
              <span className="font-semibold">End:</span>
              <span className="tabular-nums">{computed.odoEndText}</span>
            </div>
          }
          subValue={
            <span className="text-black/55">
              Distance (calc):{' '}
              <span className="font-semibold text-black tabular-nums">{computed.distanceText}</span>
            </span>
          }
        />
      </div>
    </Card>
  );
}
