// ui-hris/src/features/dinas/pengajuan/components/EditOdometerDialog.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';

import { Input } from '@/components/ui/input';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import { fmtDateTimeID, safeText, formatDriverName } from '../utils/businessTrip.format';
import { toast } from 'sonner';

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;

  usage?: any;
  tripDetail?: any; // source of truth for driver
  tripStartISO?: string;
  tripEndISO?: string;

  onSubmit: (odometerEnd: number) => Promise<void> | void;
};

export default function EditOdometerDialog({
  open,
  onOpenChange,
  usage,
  tripDetail,
  tripStartISO,
  tripEndISO,
  onSubmit,
}: Props) {
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const existing =
      usage?.odometer_end !== null && usage?.odometer_end !== undefined
        ? String(usage.odometer_end)
        : '';
    setValue(existing);
  }, [open, usage]);

  const plate = safeText(
    usage?.vehicle?.plate_number || usage?.vehicle_plate || tripDetail?.vehicle_plate || '-'
  );

  const driverFromTrip = tripDetail?.driver;
  const tripDriverId = safeText(tripDetail?.driver_user_id || '');
  const driverName = useMemo(
    () => formatDriverName(driverFromTrip, tripDriverId),
    [driverFromTrip, tripDriverId]
  );

  const startLabel = fmtDateTimeID(usage?.start_time || tripStartISO || '');
  const endLabel = fmtDateTimeID(usage?.end_time || tripEndISO || '');

  async function handleSave() {
    if (!usage?.id) {
      toast.error('Vehicle usage belum ada');
      return;
    }

    const endNum = Number(value);
    if (!Number.isFinite(endNum) || endNum <= 0) {
      toast.error('Odometer akhir wajib angka > 0');
      return;
    }

    const startNum =
      usage?.odometer_start !== null && usage?.odometer_start !== undefined
        ? Number(usage.odometer_start)
        : null;

    if (startNum !== null && Number.isFinite(startNum) && endNum < startNum) {
      toast.error('Odometer akhir tidak boleh lebih kecil dari odometer start');
      return;
    }

    try {
      setSaving(true);
      await onSubmit(endNum);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[560px]">
        <AlertDialogHeader>
          <AlertDialogTitle>Update Odometer Setelah Dinas</AlertDialogTitle>
          <AlertDialogDescription>
            Update <b>odometer_end</b> pada vehicle usage. (Khusus Admin/HR)
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-3">
          <div className="rounded-xl border bg-slate-50 p-3 text-xs text-slate-700">
            <div>
              Vehicle: <b>{plate}</b>
            </div>
            <div>
              Driver: <b>{driverName}</b>
            </div>
            <div>
              Window:{' '}
              <b>
                {startLabel} → {endLabel}
              </b>
            </div>
            <div>
              Odo start: <b>{safeText(usage?.odometer_start ?? '-')}</b>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-700">
              Odometer End <span className="text-rose-600">*</span>
            </div>
            <Input
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Contoh: 14150.75"
              className="h-11 rounded-xl"
            />
            <div className="text-[11px] text-slate-600">
              Tersimpan ke <b>vehicle_usage.odometer_end</b>.
            </div>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={saving}
            onClick={(e) => {
              e.preventDefault();
              handleSave();
            }}
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Simpan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
