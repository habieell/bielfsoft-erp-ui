// src/features/absensi/pages/izin/hooks/useAddIzin.tsx
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { paths } from '@/routes/paths';

import { createIzin } from '@/api/izin';
import type { CreateIzinBody } from '@/types/izin';

import { getRequestTypeList } from '@/api/request-type';
import type { RequestType } from '@/types/request-type';

import type { AddIzinFormValues } from '../components/add/AddIzinForm';

export function useAddIzin() {
  const router = useRouter();
  const alert = useAlert();

  const [submitting, setSubmitting] = useState(false);

  const [permitTypesLoading, setPermitTypesLoading] = useState(true);
  const [permitTypes, setPermitTypes] = useState<RequestType[]>([]);

  // draft state (buat preview)
  const [draft, setDraft] = useState<AddIzinFormValues>({
    type_id: '',
    type_code: '',
    tanggal: new Date().toISOString().slice(0, 10),
    start_time: '',
    end_time: '',
    keterangan: '',
    lampiran: null,
  });

  /* ============ Load master PERMIT ============ */
  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setPermitTypesLoading(true);
        const res = await getRequestTypeList({
          category: 'PERMIT',
          status: 'ACTIVE',
          per_page: 50,
        });
        if (!alive) return;

        const list = (res.data || []) as RequestType[];
        setPermitTypes(list);

        // set default draft type kalau belum ada
        if (!draft.type_id && list.length > 0) {
          const preferred =
            list.find((t) => String(t.code).toUpperCase() === 'ABSENT_LEAVE') ?? list[0];

          setDraft((prev) => ({
            ...prev,
            type_id: String(preferred.id),
            type_code: String(preferred.code),
          }));
        }
      } catch (e) {
        console.error('Failed to load PERMIT request types', e);
      } finally {
        if (alive) setPermitTypesLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ============ Preview ============ */
  const selectedType = useMemo(() => {
    if (!permitTypes || permitTypes.length === 0) return null;
    return (
      permitTypes.find((t) => String(t.id) === String(draft.type_id)) ??
      permitTypes.find((t) => String(t.code) === String(draft.type_code)) ??
      null
    );
  }, [permitTypes, draft.type_id, draft.type_code]);

  const preview = useMemo(
    () => ({
      date: draft.tanggal,
      reason: draft.keterangan || '',
      type_id: draft.type_id,
      type_code: draft.type_code,
      type_label: selectedType?.name || selectedType?.code || draft.type_code || '—',
      start_time: draft.start_time || '',
      end_time: draft.end_time || '',
    }),
    [draft, selectedType]
  );

  const onDraftChange = useCallback((v: AddIzinFormValues) => setDraft(v), []);

  /* ============ Core submit (tanpa toast/redirect) ============ */
  const submitQuietly = useCallback(
    async (values?: AddIzinFormValues) => {
      const v = values ?? draft;

      const matched =
        permitTypes.find((t) => String(t.id) === String(v.type_id)) ??
        permitTypes.find((t) => String(t.code) === String(v.type_code)) ??
        null;

      if (!matched) {
        throw new Error('Tipe izin tidak valid');
      }

      const payload: CreateIzinBody = {
        type_id: String(matched.id),
        type_code: String(matched.code),

        start_date: v.tanggal,
        end_date: v.tanggal,

        start_time: v.start_time ? v.start_time : undefined,
        end_time: v.end_time ? v.end_time : undefined,

        note: v.keterangan || undefined,
        attachments: v.lampiran ? [v.lampiran] : undefined,
      };

      setSubmitting(true);
      try {
        await createIzin(payload);
      } finally {
        setSubmitting(false);
      }
    },
    [draft, permitTypes]
  );

  /* ============ Submit + toast + redirect ============ */
  const handleSubmit = useCallback(
    async (values?: AddIzinFormValues) => {
      alert.confirm('Yakin ingin mengajukan izin ini?', async () => {
        try {
          await submitQuietly(values);

          alert.success('Pengajuan izin terkirim');
          router.push(paths.absensi.izin.root);
        } catch (e: any) {
          const msg =
            e?.response?.data?.message ||
            e?.message ||
            'Gagal mengajukan izin. Coba lagi beberapa saat.';

          alert.error(msg);
        }
      });
    },
    [router, submitQuietly, alert]
  );

  const reset = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);

    const preferred =
      permitTypes.find((t) => String(t.code).toUpperCase() === 'ABSENT_LEAVE') ?? permitTypes[0];

    setDraft({
      type_id: preferred ? String(preferred.id) : '',
      type_code: preferred ? String(preferred.code) : '',
      tanggal: today,
      start_time: '',
      end_time: '',
      keterangan: '',
      lampiran: null,
    });
  }, [permitTypes]);

  return {
    draft,
    submitting,

    permitTypes,
    permitTypesLoading,

    preview,
    onDraftChange,

    handleSubmit,
    submitQuietly,
    reset,
  };
}

export type UseAddIzinReturn = ReturnType<typeof useAddIzin>;
