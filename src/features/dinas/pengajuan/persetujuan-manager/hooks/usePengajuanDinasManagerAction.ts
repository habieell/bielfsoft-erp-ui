'use client';

import { useState } from 'react';
import axiosInstance, { endpoints } from '@/utils/axios';

export function usePengajuanDinasManagerAction() {
  const [loading, setLoading] = useState(false);

  async function approve(id: string, note: string) {
    setLoading(true);
    try {
      // sesuai postman: POST /v1/business-trip/employee/:id/approve { note }
      const url =
        (endpoints as any)?.dinas?.employee?.approve?.(id) ??
        `/v1/business-trip/employee/${encodeURIComponent(id)}/approve`;

      const { data } = await axiosInstance.post(url, { note });
      return data;
    } finally {
      setLoading(false);
    }
  }

  async function reject(id: string, note: string) {
    setLoading(true);
    try {
      const url =
        (endpoints as any)?.dinas?.employee?.reject?.(id) ??
        `/v1/business-trip/employee/${encodeURIComponent(id)}/reject`;

      const { data } = await axiosInstance.post(url, { note });
      return data;
    } finally {
      setLoading(false);
    }
  }

  return { approve, reject, loading };
}
