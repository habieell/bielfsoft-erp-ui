// ui-hris\src\features\dinas\pengajuan\hooks\useAddPengajuanDinas.ts

'use client';

import { useCallback, useMemo, useState } from 'react';
import axiosInstance, { endpoints } from '@/utils/axios';

export type TripTypeCode = string;

export type TransportCode =
  | 'COMPANY_VEHICLE'
  | 'PRIVATE_VEHICLE'
  | 'PUBLIC_TRANSPORT'
  | 'OTHER'
  | string;

export type AdvanceItem = {
  id: string;
  label: string;
  amount: number;
};

export type AddPengajuanDinasFormValues = {
  typeId?: string;
  typeCode?: TripTypeCode;

  picUserId?: string;
  memberUserIds?: string[];

  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm

  destination: string;
  note: string;

  distanceKm?: number;
  transport?: TransportCode;
  tripNote?: string;

  needsVehicle?: boolean;
  needsCashAdvance?: boolean;

  advanceItems?: AdvanceItem[];
  attachments?: File[];
};

export type PengajuanDinasDraft = {
  tripId?: string;
  printedDate: string;

  typeName?: string;
  typeCode?: TripTypeCode;

  pengajuName?: string;
  pengajuDivision?: string;
  pengajuPosition?: string;
  pengajuBusinessUnit?: string;

  atasanName?: string;
  atasanDivision?: string;
  atasanPosition?: string;
  atasanBusinessUnit?: string;

  picUserId?: string;
  picName?: string;
  picDivision?: string;
  picPosition?: string;
  picBusinessUnit?: string;

  memberNames?: string[];
  assigneeNames?: string;

  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;

  destination: string;
  note: string;

  tripNote?: string;
  distanceKm?: number;
  transport?: TransportCode;

  needsVehicle: boolean;
  needsCashAdvance: boolean;

  advanceItems: AdvanceItem[];
  grandTotal: number;

  approvedManager?: boolean;
  approvedHC?: boolean;
  approvedFinance?: boolean;
};

export type BusinessTripAttachment = {
  id: string;
  url: string;
  filename: string;
  created_at: string;
};

export function sumAdvance(items: AdvanceItem[]) {
  return (items || []).reduce((acc, it) => acc + (Number(it?.amount) || 0), 0);
}

function formatPrintedDate(date: Date): string {
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

function safeTrim(v: any) {
  return String(v ?? '').trim();
}

function toNumberSafe(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function isCompanyVehicle(transport?: TransportCode) {
  return safeTrim(transport).toUpperCase() === 'COMPANY_VEHICLE';
}

function normalizeAdvanceItems(values: AddPengajuanDinasFormValues) {
  const raw = values.advanceItems || [];
  return raw
    .map((it) => ({
      label: safeTrim(it?.label),
      amount: toNumberSafe(it?.amount),
    }))
    .filter((x) => x.label && x.amount > 0);
}

function mapValuesToFormData(values: AddPengajuanDinasFormValues) {
  const fd = new FormData();

  if (values.typeId) fd.append('type_id', safeTrim(values.typeId));
  if (values.typeCode) fd.append('type_code', safeTrim(values.typeCode));

  fd.append('start_date', safeTrim(values.startDate));
  fd.append('end_date', safeTrim(values.endDate));
  if (values.startTime) fd.append('start_time', safeTrim(values.startTime));
  if (values.endTime) fd.append('end_time', safeTrim(values.endTime));

  fd.append('destination', safeTrim(values.destination));
  fd.append('note', safeTrim(values.note));

  if (values.tripNote) fd.append('trip_note', safeTrim(values.tripNote));
  fd.append('distance_km', String(toNumberSafe(values.distanceKm)));

  const transport = values.transport || 'OTHER';
  fd.append('transport', safeTrim(transport));
  fd.append('requires_company_vehicle', String(isCompanyVehicle(transport)));

  fd.append('needs_cash_advance', String(!!values.needsCashAdvance));

  if (values.picUserId) fd.append('pic_user_id', safeTrim(values.picUserId));

  const memberIds = (values.memberUserIds || []).map(String).filter(Boolean);
  memberIds.forEach((id) => fd.append('member_ids', id));

  if (values.needsCashAdvance) {
    const items = normalizeAdvanceItems(values);

    items.forEach((it, idx) => {
      fd.append(`advance_items[${idx}].label`, it.label);
      fd.append(`advance_items[${idx}].amount`, String(it.amount));
    });

    fd.append(
      'grand_total',
      String(sumAdvance(items.map((x, i) => ({ id: String(i), label: x.label, amount: x.amount }))))
    );
  }

  (values.attachments || []).forEach((file) => {
    fd.append('attachments', file);
  });

  return fd;
}

type Phase = 'idle' | 'submitting' | 'success' | 'error';

export function useAddPengajuanDinas() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [draft, setDraft] = useState<PengajuanDinasDraft | null>(null);

  const submitting = phase === 'submitting';

  const handlePreviewChange = useCallback((next: PengajuanDinasDraft | null) => {
    setDraft(next);
  }, []);

  const handleSubmit = useCallback(async (values: AddPengajuanDinasFormValues) => {
    setPhase('submitting');
    setError(null);
    setMessage(null);

    try {
      const res = await axiosInstance.post(
        endpoints.dinas.employee.create,
        mapValuesToFormData(values)
      );

      const body = res?.data ?? res;
      const createdId =
        body?.data?.id || body?.data?.trip_id || body?.data?.uuid || body?.id || undefined;

      setDraft((prev) => (prev ? { ...prev, tripId: createdId } : prev));

      setPhase('success');
      setMessage(body?.message || 'Pengajuan dinas berhasil dibuat');
      return body;
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        e?.message ||
        'Gagal submit pengajuan dinas';

      setPhase('error');
      setError(msg);
      throw e;
    }
  }, []);

  const createPrintedDraft = useCallback((base: Omit<PengajuanDinasDraft, 'printedDate'>) => {
    return { ...base, printedDate: formatPrintedDate(new Date()) };
  }, []);

  return useMemo(
    () => ({
      phase,
      submitting,
      error,
      message,
      draft,
      handleSubmit,
      handlePreviewChange,
      createPrintedDraft,
    }),
    [
      phase,
      submitting,
      error,
      message,
      draft,
      handleSubmit,
      handlePreviewChange,
      createPrintedDraft,
    ]
  );
}
