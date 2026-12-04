'use client';

import { useCallback, useState } from 'react';
import type { UpsertCompensationEventPayload } from '@/types/compensation';
import { editCompensationEvent } from '@/api/compensation';

export function useEditCompensation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const updateCompensation = useCallback(
    async (id: string, payload: Partial<UpsertCompensationEventPayload>) => {
      setError(null);
      setLoading(true);

      try {
        const res = await editCompensationEvent(id, payload);
        if (!res) {
          return { success: false, message: 'Gagal mengedit compensation event.' };
        }

        return { success: true, data: res };
      } catch (e: any) {
        const msg = e?.response?.data?.message || e?.message || 'Terjadi kesalahan saat mengedit.';
        setError(e);
        return { success: false, message: msg };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    updateCompensation,
    loading,
    error,
    resetError: () => setError(null),
  };
}
