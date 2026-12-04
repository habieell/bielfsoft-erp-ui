// src/features/dinas/pengajuan/hooks/fetchUserByEmployee.ts
import axiosInstance from '@/utils/axios';

const norm = (v: any) => String(v ?? '').trim();

export async function fetchUserByEmployeeOne(keyword: string) {
  const q = norm(keyword);
  if (!q) return null;

  const res = await axiosInstance.get('/v1/user/by-employee', {
    params: { search: q, page: 1, per_page: 1 },
  });

  const list = res.data?.data?.data ?? res.data?.data ?? [];
  return Array.isArray(list) ? (list[0] ?? null) : null;
}
