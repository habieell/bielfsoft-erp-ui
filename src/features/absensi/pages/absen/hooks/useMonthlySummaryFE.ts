// src/features/attendance/hooks/useMonthlySummaryFE.ts
import { useEffect, useState } from 'react';
import { getMonthlySummaryFE, MonthSummary } from '@/utils/summary-fe';

export function useMonthlySummaryFE(userId?: string, monthDate?: Date) {
  const [data, setData] = useState<MonthSummary>({
    hadir: 0,
    terlambat: 0,
    izin: 0,
    sakit: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId || !monthDate) return;
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const s = await getMonthlySummaryFE(userId, monthDate);
        if (mounted) setData(s);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [userId, monthDate]);

  return { data, loading };
}
