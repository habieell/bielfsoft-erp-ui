// ui-hris/src/features/dinas/pengajuan/hooks/useResolvedManager.ts

'use client';

import useSWR from 'swr';
import axiosInstance from '@/utils/axios';

function norm(v: any) {
  return String(v ?? '').trim();
}

function pickFirst(arr: any[]) {
  return Array.isArray(arr) ? (arr[0] ?? null) : null;
}

async function resolveByEmployee(search: string) {
  const q = norm(search);
  if (!q) return [];

  const res = await axiosInstance.get('/v1/user/by-employee', {
    params: { search: q, page: 1, per_page: 10 },
  });

  const list = res.data?.data?.data ?? res.data?.data ?? res.data ?? [];
  return Array.isArray(list) ? list : [];
}

/** Ambil contract terbaru dari /v1/contract/me */
async function getLatestContractMe() {
  const res = await axiosInstance.get('/v1/contract/me', {
    params: { page: 1, per_page: 10, sort: 'start_date', order: 'desc' },
  });

  // normalisasi (kadang data = [] / data.data = [])
  const list = res.data?.data?.data ?? res.data?.data ?? [];
  return Array.isArray(list) ? (list[0] ?? null) : null;
}

function mergeManagerWithFallback(manager: any, contract: any) {
  if (!manager && !contract) return null;

  // manager base (hasil resolve / raw)
  const base = manager ?? {};

  // fallback dari contract employee (karena manager by-employee bisa null fields)
  const department = base?.department?.id ? base.department : (contract?.department ?? null);
  const position = base?.position?.id ? base.position : (contract?.position ?? null);
  const company = base?.company?.id ? base.company : (contract?.company ?? null);
  const office = base?.office?.id ? base.office : (contract?.office ?? null);

  return {
    ...base,
    department,
    position,
    company,
    office,
  };
}

export function useResolvedManager(enabled = true) {
  const {
    data: contract,
    isLoading: contractLoading,
    error: contractError,
  } = useSWR(enabled ? ['contract-me-latest'] : null, getLatestContractMe, {
    revalidateOnFocus: false,
  });

  // manager minimal dari contract/me (biasanya cuma id/nip/nama)
  const managerRaw = contract?.manager ?? null;
  const managerId = norm(managerRaw?.id);
  const managerNip = norm(managerRaw?.nip);

  const {
    data: managerResolved,
    isLoading: managerLoading,
    error: managerError,
  } = useSWR(
    enabled && (managerId || managerNip) ? ['manager-resolve', managerId || managerNip] : null,
    async () => {
      // 1) coba cari by NIP dulu (lebih “human stable”)
      if (managerNip) {
        const list = await resolveByEmployee(managerNip);
        const found =
          list.find((u: any) => norm(u?.nip) === managerNip) ||
          list.find((u: any) => norm(u?.id) === managerId) ||
          pickFirst(list);

        if (found) return found;
      }

      // 2) fallback cari by ID
      if (managerId) {
        const list = await resolveByEmployee(managerId);
        const found =
          list.find((u: any) => norm(u?.id) === managerId) ||
          list.find((u: any) => norm(u?.nip) === managerNip) ||
          pickFirst(list);

        if (found) return found;
      }

      return null;
    },
    { revalidateOnFocus: false }
  );

  // final manager object (merge + fallback)
  const atasanUser = mergeManagerWithFallback(managerResolved ?? managerRaw, contract);

  const atasanDivision = atasanUser?.department?.name ?? null;
  const atasanPosition = atasanUser?.position?.name ?? null;
  const atasanBusinessUnit = atasanUser?.company?.name ?? null;

  const loading = contractLoading || managerLoading;

  return {
    contract,
    atasanUser,
    atasanDivision,
    atasanPosition,
    atasanBusinessUnit,
    loading,
    error: contractError || managerError || null,

    // debug: biar lu bisa liat mana yang null
    debug: {
      managerId,
      managerNip,
      raw: managerRaw,
      resolved: managerResolved,
      contractDepartment: contract?.department,
      contractPosition: contract?.position,
      contractCompany: contract?.company,
    },
  };
}
