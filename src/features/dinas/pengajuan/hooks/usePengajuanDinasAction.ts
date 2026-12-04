// ui-hris/src/features/dinas/pengajuan/hooks/usePengajuanDinasAction.ts

'use client';

import { useCallback, useMemo, useState } from 'react';
import Swal from 'sweetalert2';

import {
  approveBusinessTripAsHR,
  rejectBusinessTripAsHR,
  payBusinessTripAdvance,
  submitBusinessTripRealization,
  payBusinessTripRealization,
} from '@/api/dinas';

import axiosInstance, { endpoints } from '@/utils/axios';

import type {
  BusinessTripApprovalActionPayload,
  BusinessTripFinancePayPayload,
} from '@/types/dinas';

export type PengajuanVariant = 'employee' | 'admin' | 'finance';

type ActionKind =
  | 'APPROVE'
  | 'APPROVE_COMPANY_VEHICLE'
  | 'REJECT'
  | 'CANCEL'
  | 'PAY_ADVANCE'
  | 'REALIZATION'
  | 'PAY_REALIZATION';

type Args = {
  variant: PengajuanVariant;
  onSuccess?: () => void;
};

const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 2500,
  timerProgressBar: true,
  didOpen: (t) => {
    (t as any).style.zIndex = '99999';
    t.addEventListener('mouseenter', Swal.stopTimer);
    t.addEventListener('mouseleave', Swal.resumeTimer);
  },
});

function errMsg(e: any, fallback: string) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || fallback;
}

/** modal input note yang dipake buat approve/reject */
async function askNote(opts?: { title?: string; confirmText?: string; placeholder?: string }) {
  const res = await Swal.fire({
    title: opts?.title || 'Masukkan catatan (opsional)',
    input: 'textarea',
    inputPlaceholder: opts?.placeholder || 'Tulis catatan...',
    inputAttributes: { 'aria-label': 'Catatan' },
    showCancelButton: true,
    confirmButtonText: opts?.confirmText || 'Submit',
    cancelButtonText: 'Batal',
    reverseButtons: true,
    customClass: { popup: 'swal2-z99999' } as any,
  });

  if (res.isDismissed) return { cancelled: true as const, note: null as string | null };
  const note = typeof res.value === 'string' ? res.value.trim() : '';
  return { cancelled: false as const, note: note || null };
}

/** confirm dialog ringan */
async function confirmAction(title: string, text?: string) {
  const res = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Ya',
    cancelButtonText: 'Batal',
    reverseButtons: true,
    customClass: { popup: 'swal2-z99999' } as any,
  });
  return res.isConfirmed;
}

/**
 * NOTE:
 * - Kamu kena error karena "@/api/dinas" BELUM export:
 *   - approveBusinessTripCompanyVehicle
 *   - approveBusinessTripAsFinance
 *
 * Biar file ini tetap jalan TANPA nunggu API siap,
 * kita bikin fallback ke axios langsung (kalau endpoint ada),
 * dan kalau endpoint belum ada -> kasih error yang jelas.
 */
export function usePengajuanDinasAction({ variant, onSuccess }: Args) {
  const [submitting, setSubmitting] = useState<ActionKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const canAdmin = variant === 'admin';
  const canFinance = variant === 'finance';
  const canEmployee = variant === 'employee';

  const resetState = useCallback(() => {
    setError(null);
    setMessage(null);
  }, []);

  const done = useCallback(
    async (okMsg: string) => {
      setMessage(okMsg);
      await Toast.fire({ icon: 'success', title: okMsg });
      onSuccess?.();
    },
    [onSuccess]
  );

  const fail = useCallback(async (e: any, fallback: string) => {
    const msg = errMsg(e, fallback);
    setError(msg);
    await Toast.fire({ icon: 'error', title: msg });
  }, []);

  /* ========================= HR / ADMIN ========================= */

  const approveAsHR = useCallback(
    async (id: string, payload?: BusinessTripApprovalActionPayload) => {
      if (!canAdmin) return;
      resetState();
      setSubmitting('APPROVE');

      try {
        let finalPayload = payload;
        if (!finalPayload) {
          const { cancelled, note } = await askNote({
            title: 'Approve Pengajuan Dinas',
            confirmText: 'Approve',
          });
          if (cancelled) return;
          finalPayload = { note };
        }

        await approveBusinessTripAsHR(id, finalPayload);
        await done('Pengajuan dinas berhasil disetujui (HR).');
      } catch (e) {
        await fail(e, 'Gagal menyetujui pengajuan dinas (HR).');
      } finally {
        setSubmitting(null);
      }
    },
    [canAdmin, resetState, done, fail]
  );

  /**
   * APPROVE company vehicle (fallback axios)
   * - kalau endpoints.dinas.admin.approveCompanyVehicle(id) tersedia, pakai itu.
   * - kalau tidak ada, kasih error supaya kamu langsung tau yang harus ditambah.
   */
  const approveCompanyVehicle = useCallback(
    async (id: string, payload?: BusinessTripApprovalActionPayload) => {
      if (!canAdmin) return;
      resetState();
      setSubmitting('APPROVE_COMPANY_VEHICLE');

      try {
        let finalPayload = payload;
        if (!finalPayload) {
          const { cancelled, note } = await askNote({
            title: 'Approve Kendaraan Perusahaan',
            confirmText: 'Approve',
          });
          if (cancelled) return;
          finalPayload = { note };
        }

        const url =
          (endpoints as any)?.dinas?.admin?.approveCompanyVehicle?.(id) ||
          (endpoints as any)?.dinas?.approveCompanyVehicle?.(id);

        if (!url) {
          throw new Error(
            'Missing endpoint: endpoints.dinas.admin.approveCompanyVehicle(id). Tambahin di src/utils/axios.ts (endpoints).'
          );
        }

        await axiosInstance.post(url, finalPayload);
        await done('Penggunaan kendaraan perusahaan berhasil disetujui.');
      } catch (e) {
        await fail(e, 'Gagal menyetujui kendaraan perusahaan.');
      } finally {
        setSubmitting(null);
      }
    },
    [canAdmin, resetState, done, fail]
  );

  const rejectAsHR = useCallback(
    async (id: string, payload?: BusinessTripApprovalActionPayload) => {
      if (!canAdmin) return;
      resetState();
      setSubmitting('REJECT');

      try {
        let finalPayload = payload;
        if (!finalPayload) {
          const { cancelled, note } = await askNote({
            title: 'Reject Pengajuan Dinas',
            confirmText: 'Reject',
            placeholder: 'Wajib isi alasan penolakan...',
          });
          if (cancelled) return;
          finalPayload = { note };
        }

        await rejectBusinessTripAsHR(id, finalPayload);
        await done('Pengajuan dinas berhasil ditolak.');
      } catch (e) {
        await fail(e, 'Gagal menolak pengajuan dinas.');
      } finally {
        setSubmitting(null);
      }
    },
    [canAdmin, resetState, done, fail]
  );

  /* ========================= EMPLOYEE (optional) ========================= */

  const cancelAsEmployee = useCallback(
    async (id: string, reason?: string | null) => {
      if (!canEmployee) return;
      resetState();
      setSubmitting('CANCEL');

      try {
        const ok = await confirmAction(
          'Batalkan pengajuan dinas?',
          'Pengajuan yang dibatalkan tidak bisa diproses lagi.'
        );
        if (!ok) return;

        const url =
          (endpoints as any)?.dinas?.employee?.cancel?.(id) ||
          (endpoints as any)?.dinas?.cancel?.(id);

        if (!url) {
          throw new Error(
            'Missing endpoint: endpoints.dinas.employee.cancel(id). Tambahin di src/utils/axios.ts (endpoints).'
          );
        }

        await axiosInstance.post(url, { reason: reason ?? null });
        await done('Pengajuan dinas berhasil dibatalkan.');
      } catch (e) {
        await fail(e, 'Gagal membatalkan pengajuan dinas.');
      } finally {
        setSubmitting(null);
      }
    },
    [canEmployee, resetState, done, fail]
  );

  /* ========================= FINANCE ========================= */

  /**
   * APPROVE as finance (fallback axios)
   * - kalau endpoint belum ada -> error jelas.
   */
  const approveAsFinance = useCallback(
    async (id: string, payload?: BusinessTripApprovalActionPayload) => {
      if (!canFinance) return;
      resetState();
      setSubmitting('APPROVE');

      try {
        let finalPayload = payload;
        if (!finalPayload) {
          const { cancelled, note } = await askNote({
            title: 'Approve (Finance)',
            confirmText: 'Approve',
          });
          if (cancelled) return;
          finalPayload = { note };
        }

        const url =
          (endpoints as any)?.dinas?.finance?.approve?.(id) ||
          (endpoints as any)?.dinas?.approveAsFinance?.(id);

        if (!url) {
          throw new Error(
            'Missing endpoint: endpoints.dinas.finance.approve(id). Tambahin di src/utils/axios.ts (endpoints) atau export function di api/dinas.ts.'
          );
        }

        await axiosInstance.post(url, finalPayload);
        await done('Pengajuan dinas berhasil di-approve Finance.');
      } catch (e) {
        await fail(e, 'Gagal approve pengajuan dinas oleh Finance.');
      } finally {
        setSubmitting(null);
      }
    },
    [canFinance, resetState, done, fail]
  );

  const payAdvance = useCallback(
    async (id: string, payload: BusinessTripFinancePayPayload) => {
      if (!canFinance) return;
      resetState();
      setSubmitting('PAY_ADVANCE');

      try {
        await payBusinessTripAdvance(id, payload);
        await done('Advance biaya dinas berhasil dibayarkan.');
      } catch (e) {
        await fail(e, 'Gagal membayar advance dinas.');
      } finally {
        setSubmitting(null);
      }
    },
    [canFinance, resetState, done, fail]
  );

  const submitRealization = useCallback(
    async (id: string, form: FormData) => {
      if (!canFinance) return;
      resetState();
      setSubmitting('REALIZATION');

      try {
        await submitBusinessTripRealization(id, form);
        await done('Realisasi biaya dinas berhasil dikirim.');
      } catch (e) {
        await fail(e, 'Gagal mengirim realisasi biaya dinas.');
      } finally {
        setSubmitting(null);
      }
    },
    [canFinance, resetState, done, fail]
  );

  const payRealization = useCallback(
    async (id: string, payload: BusinessTripFinancePayPayload) => {
      if (!canFinance) return;
      resetState();
      setSubmitting('PAY_REALIZATION');

      try {
        await payBusinessTripRealization(id, payload);
        await done('Pembayaran realisasi biaya dinas berhasil diproses.');
      } catch (e) {
        await fail(e, 'Gagal membayar realisasi biaya dinas.');
      } finally {
        setSubmitting(null);
      }
    },
    [canFinance, resetState, done, fail]
  );

  return useMemo(
    () => ({
      submitting,
      error,
      message,

      // HR/Admin
      approveAsHR,
      approveCompanyVehicle,
      rejectAsHR,

      // Employee
      cancelAsEmployee,

      // Finance
      approveAsFinance,
      payAdvance,
      submitRealization,
      payRealization,

      resetState,
    }),
    [
      submitting,
      error,
      message,
      approveAsHR,
      approveCompanyVehicle,
      rejectAsHR,
      cancelAsEmployee,
      approveAsFinance,
      payAdvance,
      submitRealization,
      payRealization,
      resetState,
    ]
  );
}

export default usePengajuanDinasAction;
