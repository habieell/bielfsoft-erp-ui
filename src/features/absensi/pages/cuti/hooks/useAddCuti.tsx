'use client';

import { FormEvent, useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSWRConfig } from 'swr';

import { paths } from '@/routes/paths';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { createLeave } from '@/api/leave';
import type { LeaveTypeCode } from '@/types/leave';

/* ===== helpers ===== */
function uniqSortISO(list: string[]) {
  return Array.from(new Set((list || []).filter(Boolean))).sort(); // ISO lexicographic = chronological
}

/* ===== hook ===== */
export function useAddCuti() {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const alert = useAlert();

  const [jenis, setJenis] = useState<LeaveTypeCode>('ANNUAL_LEAVE');

  // multi-date (YYYY-MM-DD)
  const [dates, setDatesState] = useState<string[]>([]);

  const [keterangan, setKeterangan] = useState<string>('');
  const [lampiran, setLampiran] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const setDates = useCallback((next: string[]) => {
    setDatesState(uniqSortISO(next));
  }, []);

  const totalHari = useMemo(() => uniqSortISO(dates).length, [dates]);

  const canSubmit = useMemo(() => {
    return !!jenis && totalHari > 0 && !submitting;
  }, [jenis, totalHari, submitting]);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!canSubmit) return;

      alert.confirm('Yakin ingin mengajukan cuti ini?', async () => {
        setSubmitting(true);
        try {
          const payload = {
            type_code: jenis as LeaveTypeCode,
            dates: uniqSortISO(dates),
            note: keterangan || undefined,
            attachments: lampiran.length ? lampiran : undefined,
          };

          await createLeave(payload as any);

          alert.success('Pengajuan cuti terkirim');

          // refresh semua cache leave
          await mutate(
            (key) =>
              (typeof key === 'string' && key.toLowerCase().includes('leave')) ||
              (Array.isArray(key) &&
                key.some((k) => typeof k === 'string' && k.toLowerCase().includes('leave'))),
            undefined,
            { revalidate: true }
          );

          router.push(`${paths.absensi.cuti.root}`);
        } catch (err: any) {
          alert.error(
            err?.response?.data?.message ||
              err?.message ||
              'Gagal mengajukan cuti. Coba lagi beberapa saat.'
          );
        } finally {
          setSubmitting(false);
        }
      });
    },
    [alert, canSubmit, dates, jenis, keterangan, lampiran, mutate, router]
  );

  return {
    // values
    jenis,
    dates,
    keterangan,
    lampiran,
    submitting,
    totalHari,
    canSubmit,

    // setters
    setJenis,
    setDates,
    setKeterangan,
    setLampiran,

    // actions
    onSubmit,
  };
}

export type UseAddCutiReturn = ReturnType<typeof useAddCuti>;
