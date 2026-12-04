// ui-hris/src/features/dinas/pengajuan/components/dynamic-sections/AdminDynamicSection.tsx
'use client';

import React, { useMemo, useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  FileArchive,
  Loader2,
  CheckCircle2,
  XCircle,
  Pencil,
  Download,
  ShieldCheck,
} from 'lucide-react';

import { encodeId } from '@/utils/encode';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAlert } from '@/components/providers/alert-dialog-global';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { toast, Toaster } from 'sonner';
import axiosInstance, { endpoints } from '@/utils/axios';

import VehicleUsageInfoCard from '../VehicleUsageInfoCard';
import EditOdometerDialog from '../EditOdometerDialog';
import MobileDetailCards from '../AdminDynamicSection.mobile';
import { usePengajuanDinasDetailAdmin } from '../../hooks/usePengajuanDinasDetailAdmin';
import { useUpdateBusinessTripDestination } from '../../hooks/useUpdateBusinessTripDestination';
import { useBusinessTripHrHydrate } from '../../hooks/useBusinessTripHrHydrate';
import {
  safeText,
  up,
  pickErrorMessage,
  keyById,
  toPublicUrlMaybe,
  guessMime,
  fmtDateTimeID,
  normalizeAdvanceItems,
  sumCol,
  fmtIDR,
  extractHHmm,
  mergeDateAndTimeToISO,
} from '../../utils/businessTrip.format';
import { fmtDateRangeIDLong } from '@/features/dinas/pengajuan/utils/businessTrip.format';

import { useGetOneBusinessTripHr } from '@/api/attendance';
import { PDFDownloadLink } from '@react-pdf/renderer';
import BusinessTripPdfFinal from '@/components/print-out/attendance/business-trip/BusinessTripFinal';
import BusinessTripPreview from '@/components/print-out/attendance/business-trip/BusinessTripPreview';

/* ===================== Responsive helper ===================== */

function useIsMobile(breakpointPx = 1024) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const apply = () => setIsMobile(mq.matches);

    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [breakpointPx]);

  return isMobile;
}

/* ===================== TripId helper ===================== */

function isUuid(v: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}

function tryDecodeBase64Url(s: string) {
  try {
    const str = s.replace(/-/g, '+').replace(/_/g, '/');
    const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
    const decoded = atob(str + pad);
    return decoded;
  } catch {
    return '';
  }
}

function normalizeTripId(paramRaw: string) {
  const p = decodeURIComponent(String(paramRaw || '')).trim();
  if (!p) return '';
  if (isUuid(p)) return p;

  const decoded = tryDecodeBase64Url(p);
  if (decoded && isUuid(decoded)) return decoded;

  return p;
}

/* ===================== Odometer helper ===================== */

const ODOMETER_MAX_LEN = 8;

function sanitizeOdometer(input: string, maxLen = ODOMETER_MAX_LEN) {
  let v = (input || '').replace(/,/g, '.');
  v = v.replace(/[^\d.]/g, '');

  const firstDot = v.indexOf('.');
  if (firstDot !== -1) {
    v = v.slice(0, firstDot + 1) + v.slice(firstDot + 1).replace(/\./g, '');
  }

  const [a, b] = v.split('.');
  const dec = b ? b.slice(0, 1) : '';
  v = dec ? `${a}.${dec}` : a;

  if (v.length > maxLen) v = v.slice(0, maxLen);
  if (v === '.') v = '0.';

  return v;
}

function appendDestination(oldDest: string, newDest: string) {
  const oldV = safeText(oldDest);
  const newV = safeText(newDest);

  if (!newV) return oldV;

  // kalau old kosong -> pakai new
  if (!oldV) return newV;

  // prevent duplicate (case-insensitive)
  const parts = oldV
    .split(',')
    .map((s) => safeText(s))
    .filter(Boolean);

  const exists = parts.some((p) => p.toLowerCase() === newV.toLowerCase());
  if (exists) return oldV;

  return `${oldV}, ${newV}`;
}

/* ===================== API actions ===================== */

async function approveBusinessTripHr(
  id: string,
  payload: { note?: string | null; driver_user_id?: string; vehicle_plate?: string }
) {
  return axiosInstance.post(endpoints.dinas.hr.approve(id), payload);
}

async function rejectBusinessTripHr(id: string, payload: { note: string }) {
  return axiosInstance.post(endpoints.dinas.hr.reject(id), payload);
}

/* ===================== Vehicles / Drivers ===================== */

type VehicleOpt = {
  id: string;
  label: string;
  plate_number: string;
  company_id?: string;
  office_id?: string;
};

function parseList(resData: any): any[] {
  const d = resData?.data ?? resData;
  const arr =
    (Array.isArray(d?.data?.data) && d.data.data) ||
    (Array.isArray(d?.data) && d.data) ||
    (Array.isArray(d) && d) ||
    [];
  return arr;
}

async function fetchVehicles(params?: {
  page?: number;
  per_page?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
  company_id?: string;
  office_id?: string;
}) {
  const res = await axiosInstance.get(endpoints.vehicle.list, { params });
  const list = parseList(res.data);

  return list
    .map((v: any) => {
      const plate = safeText(v?.plate_number);
      const brand = safeText(v?.brand);
      const model = safeText(v?.model);
      return {
        id: String(v?.id || ''),
        plate_number: plate,
        label: `${plate}${brand || model ? ` - ${brand} ${model}` : ''}`.trim(),
        company_id: String(v?.company?.id || ''),
        office_id: String(v?.office?.id || ''),
      } as VehicleOpt;
    })
    .filter((x: VehicleOpt) => x.id);
}

type VehicleAvailabilityRow = {
  vehicle_id: string;
  available: boolean;
  vehicle?: { id: string; plate_number: string; brand: string; model: string; kind: string };
  usages?: any[];
  period_from?: string;
  period_to?: string;
};

async function checkVehicleAvailability(params: {
  page?: number;
  per_page?: number;
  vehicle_id?: string;
  company_id?: string;
  office_id?: string;
  start_time: string;
  end_time: string;
}) {
  const res = await axiosInstance.get(endpoints.vehicleUsage.availability, { params });
  return res.data as {
    status: number;
    message: string;
    data: VehicleAvailabilityRow[];
    meta: any;
  };
}

type DriverOpt = { id: string; name: string };

async function fetchAvailableDrivers(params: {
  office_id?: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  page?: number;
  per_page?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}): Promise<DriverOpt[]> {
  const res = await axiosInstance.get(endpoints.vehicleUsage.driver, { params });
  const list = parseList(res.data);

  return list
    .map((u: any) => ({
      id: String(u?.id || ''),
      name:
        safeText([u?.first_name, u?.last_name].filter(Boolean).join(' ')) ||
        safeText(u?.full_name) ||
        safeText(u?.name) ||
        safeText(u?.email) ||
        safeText(u?.nip) ||
        String(u?.id || ''),
    }))
    .filter((x: any) => x.id);
}

function extractUsageRanges(usages: any[] | undefined): Array<{ from: string; to: string }> {
  const arr = Array.isArray(usages) ? usages : [];
  return arr
    .map((u) => {
      const from =
        safeText(u?.start_time) ||
        safeText(u?.period_from) ||
        safeText(u?.from) ||
        safeText(u?.start) ||
        '';
      const to =
        safeText(u?.end_time) ||
        safeText(u?.period_to) ||
        safeText(u?.to) ||
        safeText(u?.end) ||
        '';
      return { from, to };
    })
    .filter((x) => x.from && x.to);
}

/* ===================== Vehicle usage ===================== */

async function getVehicleUsageByBusinessTripId(businessTripId: string) {
  const res = await axiosInstance.get(endpoints.vehicleUsage.list, {
    params: { business_trip_id: businessTripId, page: 1, per_page: 1 },
  });
  const list = parseList(res.data);
  return list?.[0] ?? null;
}

async function createVehicleUsage(payload: {
  vehicle_id: string;
  user_id: string;
  driver_id: string;
  business_trip_id?: string;
  purpose?: string | null;
  origin?: string | null;
  destination?: string | null;
  start_time: string;
  end_time: string;
  odometer_start?: number | null;
}) {
  return axiosInstance.post(endpoints.vehicleUsage.create, payload);
}

async function updateVehicleUsage(id: string, payload: { odometer_end?: number | null }) {
  return axiosInstance.patch(endpoints.vehicleUsage.detail(id), payload);
}

/* ===================== Files ===================== */

type ActionMode = 'approve' | 'reject';

type FileItem = {
  url: string;
  name: string;
  mime: string;
  createdAt?: string;
  visitDate?: string;
};

function mapFiles(list: any[] | undefined): FileItem[] {
  const arr = Array.isArray(list) ? list : [];
  return arr
    .map((x: any, idx: number) => {
      const rawUrl = String(x?.url ?? x?.file_url ?? x?.fileUrl ?? x?.path ?? x?.public_url ?? '');
      const url = toPublicUrlMaybe(rawUrl);
      const name = safeText(x?.filename ?? x?.name ?? x?.original_name) || `File ${idx + 1}`;
      const mime =
        safeText(x?.mime ?? x?.mime_type ?? x?.content_type ?? x?.mimetype) || guessMime(url);
      const createdAt = safeText(x?.created_at ?? x?.createdAt);
      return { url, name, mime, createdAt } as FileItem;
    })
    .filter((x) => !!x.url);
}

function mapProofs(list: any[] | undefined): FileItem[] {
  const arr = Array.isArray(list) ? list : [];
  return arr
    .map((x: any, idx: number) => {
      const rawUrl = String(x?.url ?? x?.file_url ?? x?.fileUrl ?? x?.path ?? x?.public_url ?? '');
      const url = toPublicUrlMaybe(rawUrl);
      const name = safeText(x?.filename ?? x?.name ?? x?.original_name) || `Proof ${idx + 1}`;
      const mime =
        safeText(x?.mime ?? x?.mime_type ?? x?.content_type ?? x?.mimetype) || guessMime(url);
      const createdAt = safeText(x?.created_at ?? x?.createdAt);
      const visitDate = safeText(x?.visit_date ?? x?.visitDate);
      return { url, name, mime, createdAt, visitDate } as FileItem;
    })
    .filter((x) => !!x.url);
}

function ImagePreviewGrid({ title, items }: { title: string; items: FileItem[] }) {
  if (!items.length) return null;

  return (
    <div className="space-y-3">
      <div className="text-sm font-semibold text-black">{title}</div>
      <div className="space-y-4">
        {items.map((f, idx) => {
          const isImage = (f.mime || '').startsWith('image/');
          return (
            <div key={idx} className="overflow-hidden rounded-2xl border border-black/10 bg-white">
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <div className="min-w-0 truncate text-xs font-semibold text-black">
                  [{title}] {f.name}
                </div>
                <button
                  type="button"
                  onClick={() => window.open(f.url, '_blank')}
                  className="shrink-0 text-xs font-semibold text-black/70 hover:text-black"
                >
                  Buka
                </button>
              </div>

              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.url} alt={f.name} className="h-auto w-full object-contain" />
              ) : (
                <div className="px-3 pb-3 text-xs font-semibold text-black/55">
                  Preview tidak tersedia. Klik <b>Buka</b>.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =======================================================================================
   DIALOG DIPISAH (LOCAL STATE) -> FIX LAG INPUT
======================================================================================= */

const ApproveRejectDialog = React.memo(function ApproveRejectDialog(props: {
  open: boolean;
  onOpenChange: (v: boolean) => void;

  mode: ActionMode;
  acting: ActionMode | null;

  periodeLabel: string;
  startTime: string;
  endTime: string;

  requiresCompanyVehicle: boolean;
  companyId: string;
  officeId: string;

  startDateISO: string;
  endDateISO: string;
  tripStartISO: string;
  tripEndISO: string;

  onSubmit: (payload: {
    mode: ActionMode;
    note: string;
    vehicleId?: string;
    vehiclePlate?: string;
    driverId?: string;
    odoStart?: string;
  }) => void;
}) {
  const {
    open,
    onOpenChange,
    mode,
    acting,
    periodeLabel,
    startTime,
    endTime,
    requiresCompanyVehicle,
    companyId,
    officeId,
    startDateISO,
    endDateISO,
    tripStartISO,
    tripEndISO,
    onSubmit,
  } = props;

  const disabled = acting !== null;

  const [note, setNote] = useState('');

  const [vehicleId, setVehicleId] = useState('');
  const [vehicleLoading, setVehicleLoading] = useState(false);
  const [vehicleOptions, setVehicleOptions] = useState<VehicleOpt[]>([]);
  const [vehicleAvailRow, setVehicleAvailRow] = useState<VehicleAvailabilityRow | null>(null);
  const [vehicleAvailLoading, setVehicleAvailLoading] = useState(false);

  const [driverLoading, setDriverLoading] = useState(false);
  const [driverOptions, setDriverOptions] = useState<DriverOpt[]>([]);
  const [driverId, setDriverId] = useState('');

  const [odoStart, setOdoStart] = useState('');

  // reset each open / mode switch
  useEffect(() => {
    if (!open) return;

    setNote('');
    setVehicleId('');
    setVehicleOptions([]);
    setVehicleAvailRow(null);

    setDriverOptions([]);
    setDriverId('');

    setOdoStart('');
  }, [open, mode]);

  // fetch vehicles on approve
  useEffect(() => {
    if (!open) return;
    if (mode !== 'approve') return;
    if (!requiresCompanyVehicle) return;

    let alive = true;

    (async () => {
      try {
        setVehicleLoading(true);
        const vehicles = await fetchVehicles({
          page: 1,
          per_page: 50,
          sort: 'created_at',
          order: 'desc',
          ...(companyId ? { company_id: companyId } : {}),
          ...(officeId ? { office_id: officeId } : {}),
        });
        if (!alive) return;
        setVehicleOptions(vehicles);
      } catch {
        if (!alive) return;
        setVehicleOptions([]);
      } finally {
        if (!alive) return;
        setVehicleLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [open, mode, requiresCompanyVehicle, companyId, officeId]);

  // fetch drivers on approve
  useEffect(() => {
    if (!open) return;
    if (mode !== 'approve') return;
    if (!requiresCompanyVehicle) return;

    if (!startDateISO || !endDateISO || !startTime || !endTime) {
      setDriverOptions([]);
      setDriverId('');
      return;
    }

    let alive = true;

    (async () => {
      try {
        setDriverLoading(true);
        const drivers = await fetchAvailableDrivers({
          ...(officeId ? { office_id: officeId } : {}),
          start_date: startDateISO,
          end_date: endDateISO,
          start_time: startTime,
          end_time: endTime,
          page: 1,
          per_page: 50,
          sort: 'first_name',
          order: 'asc',
        });

        if (!alive) return;
        setDriverOptions(drivers);
        if (driverId && !drivers.some((d) => d.id === driverId)) setDriverId('');
      } catch {
        if (!alive) return;
        setDriverOptions([]);
        setDriverId('');
      } finally {
        if (!alive) return;
        setDriverLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, requiresCompanyVehicle, officeId, startDateISO, endDateISO, startTime, endTime]);

  // check availability debounced
  useEffect(() => {
    if (!open) return;
    if (mode !== 'approve') return;
    if (!requiresCompanyVehicle) return;

    if (!vehicleId) {
      setVehicleAvailRow(null);
      return;
    }
    if (!tripStartISO || !tripEndISO) {
      setVehicleAvailRow(null);
      return;
    }

    let alive = true;

    const t = setTimeout(async () => {
      try {
        setVehicleAvailLoading(true);
        const res = await checkVehicleAvailability({
          page: 1,
          per_page: 10,
          vehicle_id: vehicleId,
          ...(companyId ? { company_id: companyId } : {}),
          ...(officeId ? { office_id: officeId } : {}),
          start_time: tripStartISO,
          end_time: tripEndISO,
        });

        const row =
          res?.data?.find((x: any) => String(x?.vehicle_id) === String(vehicleId)) ?? null;

        if (alive) setVehicleAvailRow(row);
      } catch {
        if (alive) setVehicleAvailRow({ vehicle_id: vehicleId, available: false, usages: [] });
      } finally {
        if (alive) setVehicleAvailLoading(false);
      }
    }, 200);

    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [
    open,
    mode,
    requiresCompanyVehicle,
    vehicleId,
    tripStartISO,
    tripEndISO,
    companyId,
    officeId,
  ]);

  const selectedVehicle = useMemo(
    () => vehicleOptions.find((v) => String(v.id) === String(vehicleId)) || null,
    [vehicleOptions, vehicleId]
  );

  const vehicleStatusText = useMemo(() => {
    if (!requiresCompanyVehicle) return null;
    if (!vehicleId) return { title: 'Status: -', detail: '' };
    if (vehicleAvailLoading) return { title: 'Status: cek ketersediaan...', detail: '' };

    const row = vehicleAvailRow;
    if (!row) return { title: 'Status: -', detail: '' };

    const periodFrom = safeText(row.period_from || '');
    const periodTo = safeText(row.period_to || '');
    const periodLabel =
      periodFrom && periodTo
        ? `Periode: ${fmtDateTimeID(periodFrom)} → ${fmtDateTimeID(periodTo)}`
        : '';

    if (row.available) return { title: 'Status: available ✅', detail: periodLabel };

    const ranges = extractUsageRanges(row.usages);
    const busy =
      ranges.length > 0
        ? `Bentrok: ${ranges
            .slice(0, 3)
            .map((r) => `${fmtDateTimeID(r.from)}–${fmtDateTimeID(r.to)}`)
            .join(', ')}${ranges.length > 3 ? '…' : ''}`
        : 'Bentrok: ada penggunaan di periode itu';

    return {
      title: 'Status: not available ❌',
      detail: [periodLabel, busy].filter(Boolean).join(' • '),
    };
  }, [requiresCompanyVehicle, vehicleId, vehicleAvailLoading, vehicleAvailRow]);

  const vehicleNodes = useMemo(() => {
    if (!vehicleOptions.length) return null;
    return vehicleOptions.map((v) => (
      <SelectItem key={v.id} value={v.id}>
        <span className="block max-w-[calc(100vw-7rem)] truncate">{v.label}</span>
      </SelectItem>
    ));
  }, [vehicleOptions]);

  const driverNodes = useMemo(() => {
    if (!driverOptions.length) return null;
    return driverOptions.map((u) => (
      <SelectItem key={u.id} value={u.id}>
        <span className="block max-w-[calc(100vw-7rem)] truncate">{u.name}</span>
      </SelectItem>
    ));
  }, [driverOptions]);

  function validateApproveLocal(): string | null {
    if (!requiresCompanyVehicle) return null;

    if (!vehicleId || !driverId) return 'Kendaraan dan driver wajib dipilih.';
    if (!startDateISO || !endDateISO || !startTime || !endTime)
      return 'Tanggal/jam dinas belum lengkap.';

    if (vehicleAvailRow && vehicleAvailRow.available === false)
      return 'Kendaraan tidak available pada periode tersebut.';
    if (driverId && !driverOptions.some((d) => d.id === driverId))
      return 'Driver yang dipilih tidak available pada periode tersebut.';

    const odoNum = odoStart ? Number(odoStart) : null;
    if (odoStart && (!Number.isFinite(odoNum) || (odoNum as number) < 0))
      return 'Odometer start tidak valid.';
    if (odoNum !== null && odoNum > 9_999_999.9) return 'Odometer start terlalu besar.';

    return null;
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-h-[85vh] w-[calc(100vw-2rem)] max-w-[760px] overflow-y-auto rounded-3xl border border-black/10 bg-white shadow-[0_18px_55px_rgba(0,0,0,0.12)]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-black">
            {mode === 'approve' ? 'Approve Pengajuan Dinas' : 'Reject Pengajuan Dinas'}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-black/55">
            {mode === 'approve'
              ? 'Tambahkan catatan (opsional). Jika butuh kendaraan perusahaan, pilih kendaraan + driver.'
              : 'Alasan reject wajib diisi.'}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {mode === 'approve' ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-xs font-semibold text-black/70">
              Periode: <b className="text-black">{periodeLabel}</b> •{' '}
              <b className="text-black">
                {startTime || '-'} → {endTime || '-'}
              </b>
            </div>

            {requiresCompanyVehicle ? (
              <div className="space-y-3 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
                <div className="text-sm font-semibold text-black">
                  Kendaraan & Driver <span className="text-red-600">*</span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="min-w-0 space-y-2">
                    <div className="text-xs font-semibold text-black/70">
                      Vehicle <span className="text-red-600">*</span>
                    </div>

                    <Select
                      value={vehicleId || ''}
                      onValueChange={(v) => v !== '__empty' && setVehicleId(v)}
                    >
                      <SelectTrigger className="h-11 min-w-0 rounded-2xl border border-black/10 bg-white px-3 shadow-sm">
                        <SelectValue
                          placeholder={vehicleLoading ? 'Loading...' : 'Pilih kendaraan'}
                        />
                      </SelectTrigger>

                      <SelectContent className="max-w-[calc(100vw-2.5rem)]">
                        {vehicleNodes ? (
                          vehicleNodes
                        ) : (
                          <SelectItem value="__empty" disabled>
                            {vehicleLoading ? 'Loading...' : 'Tidak ada kendaraan'}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>

                    <div className="text-[11px] font-semibold text-black/60">
                      {vehicleStatusText?.title || 'Status: -'}
                    </div>
                    {vehicleStatusText?.detail ? (
                      <div className="text-[11px] font-semibold text-black/45">
                        {vehicleStatusText.detail}
                      </div>
                    ) : null}
                  </div>

                  <div className="min-w-0 space-y-2">
                    <div className="text-xs font-semibold text-black/70">
                      Driver <span className="text-red-600">*</span>
                    </div>

                    <Select
                      value={driverId || ''}
                      onValueChange={(v) => v !== '__empty' && setDriverId(v)}
                    >
                      <SelectTrigger className="h-11 min-w-0 rounded-2xl border border-black/10 bg-white px-3 shadow-sm">
                        <SelectValue
                          placeholder={driverLoading ? 'Loading...' : 'Pilih driver (available)'}
                        />
                      </SelectTrigger>

                      <SelectContent className="max-w-[calc(100vw-2.5rem)]">
                        {driverNodes ? (
                          driverNodes
                        ) : (
                          <SelectItem value="__empty" disabled>
                            {startDateISO && startTime
                              ? 'Tidak ada driver available'
                              : 'Periode belum lengkap'}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-2">
                  <div className="text-xs font-semibold text-black/70">
                    Odometer Start (opsional)
                  </div>
                  <Input
                    inputMode="decimal"
                    value={odoStart}
                    maxLength={ODOMETER_MAX_LEN}
                    onChange={(e) => setOdoStart(sanitizeOdometer(e.target.value))}
                    onPaste={(e) => {
                      e.preventDefault();
                      const text = e.clipboardData.getData('text');
                      setOdoStart(sanitizeOdometer(text));
                    }}
                    placeholder="Contoh: 12500.5"
                    className="h-11 rounded-2xl border border-black/10 bg-white shadow-sm"
                  />
                  <div className="text-[11px] font-semibold text-black/45">
                    Maks {ODOMETER_MAX_LEN} karakter.
                  </div>
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="text-xs font-semibold text-black/70">Catatan (opsional)</div>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Approved."
                className="min-h-[90px] rounded-2xl border border-black/10 bg-white shadow-sm"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-black/70">Alasan Reject (wajib)</div>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tulis alasan reject..."
              className="min-h-[110px] rounded-2xl border border-black/10 bg-white shadow-sm"
            />
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={disabled}
            className="rounded-2xl border border-black/10 bg-white font-semibold text-black hover:bg-black/[0.03]"
          >
            Batal
          </AlertDialogCancel>

          <AlertDialogAction
            disabled={disabled}
            className="rounded-2xl bg-black font-semibold text-white hover:bg-[#3C3C3D]"
            onClick={(e) => {
              e.preventDefault();

              const noteText = safeText(note);

              if (mode === 'reject' && !noteText) {
                toast.error('Alasan reject wajib diisi');
                return;
              }

              if (mode === 'approve') {
                const err = validateApproveLocal();
                if (err) {
                  toast.error(err);
                  return;
                }
              }

              onSubmit({
                mode,
                note: noteText,
                vehicleId: requiresCompanyVehicle ? vehicleId : undefined,
                vehiclePlate: requiresCompanyVehicle
                  ? safeText(selectedVehicle?.plate_number)
                  : undefined,
                driverId: requiresCompanyVehicle ? driverId : undefined,
                odoStart: requiresCompanyVehicle ? odoStart : undefined,
              });
            }}
          >
            {acting !== null ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {mode === 'approve' ? 'Kirim Approve' : 'Kirim Reject'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});

const UpdateDestinationDialog = React.memo(function UpdateDestinationDialog(props: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  acting: boolean;

  oldDestination: string;
  initialTripNote: string;

  onSubmit: (payload: { destination: string; trip_note?: string | null }) => void;
}) {
  const { open, onOpenChange, acting, oldDestination, initialTripNote, onSubmit } = props;

  const [newDestination, setNewDestination] = useState('');
  const [tripNote, setTripNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setNewDestination('');
    setTripNote(initialTripNote || '');
  }, [open, initialTripNote]);

  const preview = useMemo(() => {
    return appendDestination(oldDestination, newDestination);
  }, [oldDestination, newDestination]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-h-[85vh] w-[calc(100vw-2rem)] max-w-[640px] overflow-y-auto rounded-3xl border border-black/10 bg-white shadow-[0_18px_55px_rgba(0,0,0,0.12)]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-black">Update Destination (HC)</AlertDialogTitle>
          <AlertDialogDescription className="text-black/55">
            Tujuan lama tetap disimpan, tujuan baru akan ditambahkan.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-black/70">Tujuan Lama</div>
            <Input
              value={oldDestination || '-'}
              readOnly
              className="h-11 rounded-2xl border border-black/10 bg-black/[0.03] shadow-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-black/70">
              Tujuan Baru <span className="text-red-600">*</span>
            </div>
            <Input
              value={newDestination}
              onChange={(e) => setNewDestination(e.target.value)}
              placeholder="Contoh: Tangerang"
              className="h-11 rounded-2xl border border-black/10 bg-white shadow-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-black/70">Preview Hasil</div>
            <Input
              value={preview || '-'}
              readOnly
              className="h-11 rounded-2xl border border-black/10 bg-black/[0.03] shadow-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-black/70">Trip Note (opsional)</div>
            <Textarea
              value={tripNote}
              onChange={(e) => setTripNote(e.target.value)}
              placeholder="Contoh: Lokasi berubah ke kantor pusat"
              className="min-h-[110px] rounded-2xl border border-black/10 bg-white shadow-sm"
            />
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={acting}
            className="rounded-2xl border border-black/10 bg-white font-semibold text-black hover:bg-black/[0.03]"
          >
            Batal
          </AlertDialogCancel>

          <AlertDialogAction
            disabled={acting}
            className="rounded-2xl bg-black font-semibold text-white hover:bg-[#3C3C3D]"
            onClick={(e) => {
              e.preventDefault();

              const nd = safeText(newDestination);
              if (!nd) {
                toast.error('Tujuan baru wajib diisi');
                return;
              }

              const finalDest = appendDestination(oldDestination, nd);

              onSubmit({
                destination: finalDest,
                trip_note: safeText(tripNote) || null,
              });
            }}
          >
            {acting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Update
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});

/* =======================================================================================
   MAIN COMPONENT
======================================================================================= */

export default function AdminDynamicSection() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const id = useMemo(() => normalizeTripId(String(params?.id || '').trim()), [params]);
  const isValidId = !!id;

  const { businessTripOne, userByEmployee, businessTripOneError } = useGetOneBusinessTripHr(id);
  const isMobile = useIsMobile(1024);
  const alert = useAlert();

  const [acting, setActing] = useState<ActionMode | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [actionMode, setActionMode] = useState<ActionMode>('approve');

  // vehicle usage info + edit odometer end
  const [vehicleUsage, setVehicleUsage] = useState<any>(null);
  const [vehicleUsageLoading, setVehicleUsageLoading] = useState(false);
  const [editUsageOpen, setEditUsageOpen] = useState(false);

  const { data, loading, error, mutate } = usePengajuanDinasDetailAdmin(id);
  const hydrated = useBusinessTripHrHydrate((data as any) ?? null);

  const hydratedRequester = useMemo(() => (hydrated as any)?.requester ?? null, [hydrated]);
  const hydratedManager = useMemo(() => (hydrated as any)?.manager ?? null, [hydrated]);
  const hydratedPic = useMemo(() => (hydrated as any)?.pic ?? null, [hydrated]);
  const hydratedMembers = useMemo(
    () => (Array.isArray((hydrated as any)?.members) ? (hydrated as any).members : []),
    [hydrated]
  );
  const hydratedMemberMap = useMemo(() => keyById(hydratedMembers || []), [hydratedMembers]);

  const anyLoading = loading || !!(hydrated as any)?.loading;

  const enrichedData = useMemo(() => {
    if (!data) return null;

    const base: any = { ...(data as any) };

    if (hydratedRequester) base.requester = hydratedRequester;
    if (hydratedManager) base.manager = hydratedManager;

    // approvals: inject manager object if backend only sends ids
    if (Array.isArray(base.approvals)) {
      const managerUser = hydratedManager;
      base.approvals = base.approvals.map((a: any) => {
        const level = up(a?.approver_level);
        if (level === 'MANAGER' && managerUser) {
          return { ...a, approver: managerUser, approver_id: a?.approver_id || managerUser?.id };
        }
        return a;
      });
    }

    // members hydrate
    if (Array.isArray(base.members)) {
      base.members = base.members.map((m: any) => {
        const uid = m?.user?.id;
        const full = uid ? hydratedMemberMap.get(String(uid)) : null;
        return full ? { ...m, user: full } : m;
      });
    }

    // pic hydrate
    if (hydratedPic) {
      base.pic = hydratedPic;
      if (Array.isArray(base.members)) {
        base.members = base.members.map((m: any) => {
          const role = up(m?.role);
          if (role === 'PIC') return { ...m, user: hydratedPic };
          return m;
        });
      }
    }

    return base;
  }, [data, hydratedRequester, hydratedManager, hydratedPic, hydratedMemberMap]);

  const tripDetail = useMemo(() => (enrichedData as any)?.trip_detail ?? null, [enrichedData]);

  const requiresCompanyVehicle = useMemo(() => {
    return !!(tripDetail?.requires_company_vehicle ?? tripDetail?.requiresCompanyVehicle);
  }, [tripDetail]);

  const isApproved = useMemo(
    () => up((enrichedData as any)?.status) === 'APPROVED',
    [enrichedData]
  );

  const canShowVehicleUsage = useMemo(
    () => isApproved && requiresCompanyVehicle,
    [isApproved, requiresCompanyVehicle]
  );

  const startDateISO = useMemo(() => {
    const base: any = enrichedData as any;
    return safeText(base?.start_date || tripDetail?.start_date || '').slice(0, 10);
  }, [enrichedData, tripDetail]);

  const endDateISO = useMemo(() => {
    const base: any = enrichedData as any;
    return safeText(base?.end_date || tripDetail?.end_date || '').slice(0, 10);
  }, [enrichedData, tripDetail]);

  const startTime = useMemo(() => {
    const base: any = enrichedData as any;
    return extractHHmm(tripDetail?.start_time) || extractHHmm(base?.start_time) || '';
  }, [enrichedData, tripDetail]);

  const endTime = useMemo(() => {
    const base: any = enrichedData as any;
    return extractHHmm(tripDetail?.end_time) || extractHHmm(base?.end_time) || '';
  }, [enrichedData, tripDetail]);

  const tripStartISO = useMemo(() => {
    if (startDateISO && startTime) return mergeDateAndTimeToISO(startDateISO, startTime);
    return '';
  }, [startDateISO, startTime]);

  const tripEndISO = useMemo(() => {
    if (endDateISO && endTime) return mergeDateAndTimeToISO(endDateISO, endTime);
    return '';
  }, [endDateISO, endTime]);

  const companyId = safeText(
    (enrichedData as any)?.company?.id ||
      (enrichedData as any)?.requester?.company?.id ||
      tripDetail?.company?.id ||
      ''
  );

  const officeId = safeText(
    (enrichedData as any)?.office?.id ||
      (enrichedData as any)?.requester?.office?.id ||
      tripDetail?.office?.id ||
      ''
  );

  const periodeLabel = useMemo(() => {
    const base: any = enrichedData as any;
    const s = safeText(base?.start_date || tripDetail?.start_date || startDateISO);
    const e = safeText(base?.end_date || tripDetail?.end_date || endDateISO);
    if (!s && !e) return '-';
    return fmtDateRangeIDLong(s, e);
  }, [enrichedData, tripDetail, startDateISO, endDateISO]);

  /* ====== advance + totals ====== */
  const advance: any =
    (enrichedData as any)?.advance ??
    (Array.isArray((enrichedData as any)?.advances) ? (enrichedData as any).advances?.[0] : null) ??
    (Array.isArray((enrichedData as any)?.trip_advances)
      ? (enrichedData as any)?.trip_advances?.[0]
      : null) ??
    null;

  const rawAdvanceItems = useMemo<any[]>(() => {
    return (Array.isArray(advance?.items) && advance.items) || [];
  }, [advance]);

  const advanceItems = useMemo(() => normalizeAdvanceItems(rawAdvanceItems), [rawAdvanceItems]);

  const totals = useMemo(() => {
    return {
      requested: sumCol(advanceItems, 'amount'),
      approved: sumCol(advanceItems, 'approved_amount'),
      realized: sumCol(advanceItems, 'realization_amount'),
      paid: sumCol(advanceItems, 'paid_amount'),
    };
  }, [advanceItems]);

  const needsCashAdvance =
    !!tripDetail?.needs_cash_advance ||
    !!tripDetail?.needsCashAdvance ||
    advanceItems.length > 0 ||
    totals.requested > 0;

  const costRows = useMemo(
    () => [
      { label: 'Requested', value: fmtIDR(totals.requested) },
      { label: 'Approved', value: fmtIDR(totals.approved) },
      { label: 'Realized', value: fmtIDR(totals.realized) },
      { label: 'Paid', value: fmtIDR(totals.paid) },
    ],
    [totals]
  );

  /* ===== attachments vs proofs (pisah) ===== */
  const tripAttachments = useMemo<FileItem[]>(() => {
    const base: any = enrichedData as any;
    const td: any = base?.trip_detail ?? null;

    const list =
      (Array.isArray(base?.attachments) && base.attachments) ||
      (Array.isArray(base?.trip_attachments) && base.trip_attachments) ||
      (Array.isArray(td?.attachments) && td.attachments) ||
      (Array.isArray(td?.trip_attachments) && td.trip_attachments) ||
      [];

    return mapFiles(list);
  }, [enrichedData]);

  const tripProofs = useMemo<FileItem[]>(() => {
    const base: any = enrichedData as any;
    const td: any = base?.trip_detail ?? null;

    const list =
      (Array.isArray(base?.trip_proofs) && base.trip_proofs) ||
      (Array.isArray(td?.trip_proofs) && td.trip_proofs) ||
      (Array.isArray(base?.proofs) && base.proofs) ||
      (Array.isArray(td?.proofs) && td.proofs) ||
      [];

    return mapProofs(list);
  }, [enrichedData]);

  const report = useMemo(() => {
    const r = (enrichedData as any)?.trip_report ?? (enrichedData as any)?.report ?? null;
    if (!r) return undefined;
    return { summary: r?.summary ?? '', detail: r?.detail ?? r?.note ?? '' };
  }, [enrichedData]);

  const openAction = useCallback((mode: ActionMode) => {
    setActionMode(mode);
    setDialogOpen(true);
  }, []);

  // fetch vehicle usage if approved+requires
  useEffect(() => {
    if (!canShowVehicleUsage) {
      setVehicleUsage(null);
      return;
    }

    let alive = true;
    (async () => {
      try {
        setVehicleUsageLoading(true);
        const usage = await getVehicleUsageByBusinessTripId(id);
        if (alive) setVehicleUsage(usage);
      } catch {
        if (alive) setVehicleUsage(null);
      } finally {
        if (alive) setVehicleUsageLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [canShowVehicleUsage, id]);

  const { updateDestination, updating: updatingDestination } = useUpdateBusinessTripDestination();

  const [destOpen, setDestOpen] = useState(false);

  const currentDestination = useMemo(() => {
    // sumber paling bener dari response kamu: trip_detail.trip_destination
    return safeText(tripDetail?.trip_destination || (enrichedData as any)?.destination || '');
  }, [tripDetail, enrichedData]);

  const currentTripNote = useMemo(() => {
    // dari response: trip_detail.note
    return safeText(tripDetail?.note || (tripDetail as any)?.trip_note || '');
  }, [tripDetail]);

  const canUpdateDestination = useMemo(() => {
    // minimal gate UI by status (biar ga random)
    // role HC tetap divalidasi BE. Kalau mau FE gate by role, nanti aku tambahin baca /v1/user/me.
    return up((enrichedData as any)?.status) === 'APPROVED';
  }, [enrichedData]);

  const submitUpdateDestination = useCallback(
    async (payload: { destination: string; trip_note?: string | null }) => {
      if (!id) return;

      alert.confirm('Yakin ingin update destination dinas ini?', async () => {
        try {
          await updateDestination(id, payload);

          await mutate();
          await (hydrated as any)?.refresh?.();

          alert.success('Destination berhasil diperbarui');
          setDestOpen(false);

          // biar UI yang lain ikut update (kadang SWR lain nempel)
          router.refresh();
        } catch (e: any) {
          alert.error(pickErrorMessage(e));
        }
      });
    },
    [id, alert, updateDestination, mutate, hydrated, router]
  );

  const submitAction = useCallback(
    async (payload: {
      mode: ActionMode;
      note: string;
      vehicleId?: string;
      vehiclePlate?: string;
      driverId?: string;
      odoStart?: string;
    }) => {
      if (!id) return;

      const noteText = safeText(payload.note);

      // guard
      if (payload.mode === 'reject' && !noteText) {
        toast.error('Alasan reject wajib diisi');
        return;
      }
      if (payload.mode === 'approve' && requiresCompanyVehicle) {
        if (!payload.vehicleId || !payload.driverId) {
          toast.error('Kendaraan dan driver wajib dipilih.');
          return;
        }
        if (!tripStartISO || !tripEndISO) {
          toast.error('Periode dinas belum lengkap.');
          return;
        }
      }

      alert.confirm(
        payload.mode === 'approve'
          ? 'Yakin ingin APPROVE pengajuan dinas ini?'
          : 'Yakin ingin REJECT pengajuan dinas ini?',
        async () => {
          try {
            setActing(payload.mode);

            if (payload.mode === 'approve') {
              await approveBusinessTripHr(id, {
                note: noteText || null,
                ...(requiresCompanyVehicle
                  ? {
                      driver_user_id: safeText(payload.driverId),
                      vehicle_plate: safeText(payload.vehiclePlate),
                    }
                  : {}),
              });

              if (requiresCompanyVehicle) {
                const base: any = enrichedData as any;
                const requesterId = safeText(
                  base?.requester?.id || base?.user?.id || base?.created_by?.id
                );

                await createVehicleUsage({
                  vehicle_id: safeText(payload.vehicleId),
                  user_id: requesterId || safeText(payload.driverId),
                  driver_id: safeText(payload.driverId),
                  business_trip_id: id,
                  purpose: safeText(base?.note || tripDetail?.purpose || '') || null,
                  origin: safeText(tripDetail?.origin || '') || null,
                  destination:
                    safeText(tripDetail?.trip_destination || base?.destination || '') || null,
                  start_time: tripStartISO,
                  end_time: tripEndISO,
                  odometer_start: payload.odoStart ? Number(payload.odoStart) : null,
                });
              }
            } else {
              await rejectBusinessTripHr(id, { note: noteText });
            }

            await mutate();
            await (hydrated as any)?.refresh?.();

            alert.success(payload.mode === 'approve' ? 'Approve berhasil' : 'Reject berhasil');
            setDialogOpen(false);

            if (payload.mode === 'approve' && requiresCompanyVehicle) {
              try {
                setVehicleUsageLoading(true);
                const usage = await getVehicleUsageByBusinessTripId(id);
                setVehicleUsage(usage);
              } finally {
                setVehicleUsageLoading(false);
              }
            }

            router.push('/dinas/pengajuan');
          } catch (e: any) {
            alert.error(pickErrorMessage(e));
          } finally {
            setActing(null);
          }
        }
      );
    },
    [
      id,
      alert,
      mutate,
      hydrated,
      router,
      requiresCompanyVehicle,
      enrichedData,
      tripDetail,
      tripStartISO,
      tripEndISO,
    ]
  );

  async function submitUpdateOdometer(odometerEnd: number) {
    if (!vehicleUsage?.id) {
      toast.error('Vehicle usage belum ada');
      return;
    }

    await toast.promise(updateVehicleUsage(vehicleUsage.id, { odometer_end: odometerEnd }), {
      loading: 'Updating odometer...',
      success: 'Odometer updated',
      error: (e) => pickErrorMessage(e),
    });

    const usage = await getVehicleUsageByBusinessTripId(id);
    setVehicleUsage(usage);
  }

  const openBerkas = useCallback(() => {
    window.open(`/business-trip/hr/${encodeId(String(id))}`, '_blank');
  }, [id]);

  const rootPaddingBottom = isMobile ? 'pb-28' : '';

  // memoize pdf doc (avoid re-create)
  const pdfDoc = useMemo(() => {
    if (!userByEmployee || !businessTripOne) return null;
    return <BusinessTripPdfFinal user={userByEmployee} businessTrip={businessTripOne} />;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userByEmployee?.id, businessTripOne?.id]);

  if (businessTripOneError || !businessTripOne || !userByEmployee) {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Data Dinas tidak ditemukan.
        </div>
        <Button variant="outline-general" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <div className={`mx-auto w-full space-y-4 ${rootPaddingBottom}`}>
      {!isValidId ? (
        <div className="mx-auto w-full max-w-4xl p-6">
          <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
            Parameter ID tidak valid.
          </Card>
        </div>
      ) : (
        <>
          <div className="print:hidden">
            <Toaster richColors position="top-right" />
          </div>

          {/* Header */}
          <div
            className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            data-hide-on-print
          >
            <div className="space-y-1">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                Detail Pengajuan Dinas (HR)
              </h1>
              <p className="text-sm font-medium text-black/50">Preview + action approve/reject.</p>
            </div>

            {/* Desktop actions */}
            <div className="hidden flex-wrap gap-2 lg:flex">
              <Button
                type="button"
                variant="outline-general"
                size="small"
                onClick={() => router.back()}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Kembali
              </Button>

              <Button variant="outline-general" onClick={openBerkas}>
                <FileArchive className="mr-2 h-4 w-4" />
                Lihat Berkas
              </Button>

              {userByEmployee && pdfDoc ? (
                <PDFDownloadLink
                  document={pdfDoc}
                  fileName={`Dinas-${userByEmployee.nip}-${userByEmployee.first_name}${
                    userByEmployee.last_name ? '-' + userByEmployee.last_name : ''
                  }.pdf`}
                >
                  {({ loading: pdfLoading }) => (
                    <Button variant="black" disabled={pdfLoading} className="h-10 w-full sm:w-auto">
                      <Download className="mr-2 h-4 w-4" />
                      {pdfLoading ? 'Menyiapkan…' : 'Download PDF'}
                    </Button>
                  )}
                </PDFDownloadLink>
              ) : null}

              {canUpdateDestination ? (
                <Button
                  type="button"
                  variant="outline-general"
                  size="small"
                  onClick={() => setDestOpen(true)}
                  disabled={!enrichedData || updatingDestination || acting !== null}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Update Destination
                </Button>
              ) : null}

              {!isApproved ? (
                <>
                  <Button
                    type="button"
                    variant="black"
                    size="small"
                    onClick={() => openAction('approve')}
                    disabled={!data || acting !== null}
                  >
                    {acting === 'approve' ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    Approve
                  </Button>

                  <Button
                    type="button"
                    size="small"
                    variant="outline-general"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => openAction('reject')}
                    disabled={!data || acting !== null}
                  >
                    {acting === 'reject' ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="mr-2 h-4 w-4" />
                    )}
                    Reject
                  </Button>
                </>
              ) : canShowVehicleUsage ? (
                <Button
                  className="lg:hidden"
                  type="button"
                  variant="black"
                  size="small"
                  onClick={() => {
                    if (!vehicleUsage?.id) {
                      toast.error('Vehicle usage belum ada / belum terbentuk');
                      return;
                    }
                    setEditUsageOpen(true);
                  }}
                  disabled={vehicleUsageLoading || !vehicleUsage}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit (Odometer)
                </Button>
              ) : null}
            </div>

            {/* Mobile actions */}
            <div className="flex w-full items-center gap-2 lg:hidden">
              <Button
                type="button"
                variant="outline-general"
                size="small"
                onClick={() => router.back()}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Kembali
              </Button>

              <div className="ml-auto">
                {userByEmployee && pdfDoc ? (
                  <PDFDownloadLink
                    document={pdfDoc}
                    fileName={`Dinas-${userByEmployee.nip}-${userByEmployee.first_name}${
                      userByEmployee.last_name ? '-' + userByEmployee.last_name : ''
                    }.pdf`}
                  >
                    {({ loading: pdfLoading }) => (
                      <Button variant="black" size="small" disabled={pdfLoading}>
                        <Download className="mr-2 h-4 w-4" />
                        {pdfLoading ? 'Menyiapkan…' : 'Download'}
                      </Button>
                    )}
                  </PDFDownloadLink>
                ) : null}
              </div>
            </div>
          </div>

          {/* Status info */}
          <Card
            className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]"
            data-hide-on-print
          >
            {anyLoading ? (
              <div className="text-sm font-semibold text-black/55">Loading detail...</div>
            ) : error ? (
              <div className="text-sm font-semibold text-red-600">
                Gagal load detail: {pickErrorMessage(error)}
              </div>
            ) : (hydrated as any)?.error ? (
              <div className="text-sm font-semibold text-red-600">
                Detail kebaca, tapi gagal hydrate user (company/department/position). Cek
                /v1/user/:id.
              </div>
            ) : (
              <div className="text-sm font-semibold text-black/55">Data siap.</div>
            )}
          </Card>

          {isMobile ? (
            <MobileDetailCards
              enrichedData={enrichedData}
              tripDetail={tripDetail}
              periodeLabel={periodeLabel}
              startTime={startTime}
              endTime={endTime}
              needsCashAdvance={needsCashAdvance}
              costRows={costRows}
              tripAttachments={tripAttachments}
              tripProofs={tripProofs}
              report={report}
              requiresCompanyVehicle={requiresCompanyVehicle}
            />
          ) : null}

          {/* Vehicle usage info */}
          <VehicleUsageInfoCard
            show={canShowVehicleUsage}
            loading={vehicleUsageLoading}
            usage={vehicleUsage}
            tripDetail={tripDetail}
            tripStartISO={tripStartISO}
            tripEndISO={tripEndISO}
            onRefresh={async () => {
              try {
                setVehicleUsageLoading(true);
                const usage = await getVehicleUsageByBusinessTripId(id);
                setVehicleUsage(usage);
              } catch (e: any) {
                toast.error(pickErrorMessage(e));
              } finally {
                setVehicleUsageLoading(false);
              }
            }}
            canEdit={canShowVehicleUsage && !!vehicleUsage?.id}
            onEdit={() => {
              if (!vehicleUsage?.id) {
                toast.error('Vehicle usage belum ada / belum terbentuk');
                return;
              }
              setEditUsageOpen(true);
            }}
          />

          {/* Desktop preview */}
          {!isMobile ? (
            <Card className="border-slate-200 p-0">
              <div className="space-y-10 bg-white px-4 py-6 sm:px-10 sm:py-10">
                <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black">
                  <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
                    <ShieldCheck className="h-4 w-4 text-black/70" />
                  </span>
                  Pratinjau Formulir (untuk cetak)
                </div>
                <BusinessTripPreview user={userByEmployee} businessTrip={businessTripOne} />

                {/* Biaya Dinas (Desktop) */}
                {needsCashAdvance ? (
                  <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
                    <div className="text-sm font-semibold text-black">Ringkasan Biaya</div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {costRows.map((r, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between rounded-2xl border border-black/10 bg-white p-3 text-[12px] font-semibold"
                        >
                          <div className="text-black/60">{r.label}</div>
                          <div className="text-black tabular-nums">{r.value}</div>
                        </div>
                      ))}
                    </div>

                    {advanceItems?.length ? (
                      <div className="mt-4 overflow-hidden rounded-2xl border border-black/10">
                        <div className="grid grid-cols-12 bg-black/[0.03] px-4 py-2 text-[11px] font-semibold text-black/55">
                          <div className="col-span-4">Item</div>
                          <div className="col-span-2 text-right">Req</div>
                          <div className="col-span-2 text-right">App</div>
                          <div className="col-span-2 text-right">Real</div>
                          <div className="col-span-2 text-right">Paid</div>
                        </div>

                        <div className="divide-y divide-black/10">
                          {advanceItems.map((it: any, idx: number) => (
                            <div
                              key={idx}
                              className="grid grid-cols-12 px-4 py-2 text-[12px] font-semibold"
                            >
                              <div className="col-span-4 text-black/80">
                                {safeText(it?.name || it?.label) || '-'}
                              </div>
                              <div className="col-span-2 text-right tabular-nums">
                                {fmtIDR(it?.amount)}
                              </div>
                              <div className="col-span-2 text-right tabular-nums">
                                {fmtIDR(it?.approved_amount)}
                              </div>
                              <div className="col-span-2 text-right tabular-nums">
                                {fmtIDR(it?.realization_amount)}
                              </div>
                              <div className="col-span-2 text-right tabular-nums">
                                {fmtIDR(it?.paid_amount)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </Card>
                ) : null}

                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="text-base font-semibold text-black">Lampiran & Proof</div>
                    <div className="flex gap-2">
                      <Badge variant="outline" size="small">
                        Lampiran: {tripAttachments.length}
                      </Badge>
                      <Badge variant="outline" size="small">
                        Proof: {tripProofs.length}
                      </Badge>
                    </div>
                  </div>

                  <ImagePreviewGrid title="Lampiran Dinas" items={tripAttachments} />
                  <ImagePreviewGrid title="Proof After Dinas" items={tripProofs} />

                  {report?.summary || report?.detail ? (
                    <div className="space-y-3">
                      <div className="text-sm font-semibold text-black">Laporan After Dinas</div>

                      {report?.summary ? (
                        <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-4">
                          <div className="text-xs font-semibold text-black/50">Summary</div>
                          <div className="mt-2 text-sm font-semibold whitespace-pre-wrap text-black/80">
                            {report.summary}
                          </div>
                        </div>
                      ) : null}

                      {report?.detail ? (
                        <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-4">
                          <div className="text-xs font-semibold text-black/50">Detail</div>
                          <div className="mt-2 text-sm font-semibold whitespace-pre-wrap text-black/80">
                            {report.detail}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>
          ) : null}

          {/* ✅ NEW dialog (local state, no lag typing) */}
          <ApproveRejectDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            mode={actionMode}
            acting={acting}
            periodeLabel={periodeLabel}
            startTime={startTime}
            endTime={endTime}
            requiresCompanyVehicle={requiresCompanyVehicle}
            companyId={companyId}
            officeId={officeId}
            startDateISO={startDateISO}
            endDateISO={endDateISO}
            tripStartISO={tripStartISO}
            tripEndISO={tripEndISO}
            onSubmit={submitAction}
          />

          <UpdateDestinationDialog
            open={destOpen}
            onOpenChange={setDestOpen}
            acting={updatingDestination}
            oldDestination={currentDestination}
            initialTripNote={currentTripNote}
            onSubmit={submitUpdateDestination}
          />

          <EditOdometerDialog
            open={editUsageOpen}
            onOpenChange={setEditUsageOpen}
            usage={vehicleUsage}
            tripDetail={tripDetail}
            tripStartISO={tripStartISO}
            tripEndISO={tripEndISO}
            onSubmit={submitUpdateOdometer}
          />

          {/* Mobile sticky approval bar */}
          {isMobile ? (
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 lg:hidden">
              <div className="mx-auto w-full max-w-6xl px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
                {!isApproved ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="large"
                      variant="outline-general"
                      className="h-12 rounded-2xl text-red-600 hover:bg-red-50"
                      onClick={() => openAction('reject')}
                      disabled={!data || acting !== null}
                    >
                      {acting === 'reject' ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="mr-2 h-4 w-4" />
                      )}
                      Reject
                    </Button>

                    <Button
                      type="button"
                      size="large"
                      variant="black"
                      className="h-12 rounded-2xl"
                      onClick={() => openAction('approve')}
                      disabled={!data || acting !== null}
                    >
                      {acting === 'approve' ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      )}
                      Approve
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {canUpdateDestination ? (
                      <Button
                        type="button"
                        size="large"
                        variant="outline-general"
                        className="h-12 rounded-2xl"
                        onClick={() => setDestOpen(true)}
                        disabled={!enrichedData || updatingDestination || acting !== null}
                      >
                        {updatingDestination ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Pencil className="mr-2 h-4 w-4" />
                        )}
                        Update Tujuan
                      </Button>
                    ) : (
                      <div />
                    )}

                    {canShowVehicleUsage ? (
                      <Button
                        type="button"
                        size="large"
                        variant="black"
                        className="h-12 rounded-2xl"
                        onClick={() => {
                          if (!vehicleUsage?.id) {
                            toast.error('Vehicle usage belum ada / belum terbentuk');
                            return;
                          }
                          setEditUsageOpen(true);
                        }}
                        disabled={vehicleUsageLoading || !vehicleUsage}
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit Odometer
                      </Button>
                    ) : (
                      <div />
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
