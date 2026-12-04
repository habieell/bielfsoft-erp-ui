import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

// utils
import axios, { fetcher, endpoints } from '@/utils/axios';
import {
  CreateContract,
  IContract,
  IContractComponentType,
  UseGetAllComponentTypeParams,
  IContractComponentTypeForm,
  UpdateContractInfo,
  ContractTransfer,
  ContractTerminate,
  IUserContractTable,
} from '@/types/contract';
import { IUser } from '@/types/employee';
import { differenceInDays, parseISO, differenceInCalendarDays } from 'date-fns';
import { ApiResponse, MetaComponentType } from '@/types/api';

const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};
//
const URL_Contract = endpoints.Contract.contract;
const URL_ContractMe = endpoints.Contract.me;
const URL_Employee = endpoints.user.users;
const URL_By_Employee = endpoints.user.byemployee;
const URL_ContractComponent = endpoints.Contract.contractComponent;
const URL_ComponentType = endpoints.Contract.componentType;

const URL_Users = endpoints.user.users;

//useGetAllContract
export function useGetAllContract(params?: string, options?: any) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IContract[] }>(
    URL_Contract + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const contracts = data?.data || [];
    const now = new Date();

    const withSisaKontrak = contracts
      .map((c) => ({
        ...c,
        sisa_kontrak: c.end_date ? Math.max(0, differenceInDays(new Date(c.end_date), now)) : null,
      }))
      .filter((c) => c.sisa_kontrak !== null && c.sisa_kontrak > 0)
      .sort((a, b) => (a.sisa_kontrak ?? Infinity) - (b.sisa_kontrak ?? Infinity))
      .slice(0, 10);

    const totalActive = contracts.filter((c) => c.status === 'ACTIVE').length;
    const totalInactive = contracts.filter((c) => c.status === 'INACTIVE').length;

    const addDays = (days: number) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    const in7Days = addDays(7);
    const in14Days = addDays(14);
    const in30Days = addDays(30);

    const activeContracts = contracts.filter((c) => c.status === 'ACTIVE');

    const expiringIn7Days = activeContracts.filter(
      (c) => c.end_date && new Date(c.end_date) <= in7Days && new Date(c.end_date) > now
    ).length;

    const expiringIn14Days = activeContracts.filter(
      (c) => c.end_date && new Date(c.end_date) <= in14Days && new Date(c.end_date) > in7Days
    ).length;

    const expiringIn30Days = activeContracts.filter(
      (c) => c.end_date && new Date(c.end_date) <= in30Days && new Date(c.end_date) > in14Days
    ).length;

    const totalContractPerUser = contracts.reduce<Record<string, number>>((acc, c) => {
      const userId = c.user?.id;
      if (!userId) return acc;
      if (!acc[userId]) acc[userId] = 0;
      acc[userId] += 1;
      return acc;
    }, {});

    return {
      contract: withSisaKontrak,
      contractLoading: isLoading,
      contractIsValidating: isValidating,
      contractError: error,
      totalActive,
      totalInactive,
      expiringIn7Days,
      expiringIn14Days,
      expiringIn30Days,
      totalContractPerUser,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

// contract by user
export function useGetAllContractByUser(userId?: string) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IContract[] }>(
    URL_Contract,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const filtered = userId && data?.data ? data.data.filter((c) => c.user?.id === userId) : [];

    const now = new Date();

    // ===== augment kontrak: sisa_kontrak & durasi_kontrak =====
    const augmentedContracts = filtered.map((c) => {
      let start: Date | null = null;
      let end: Date | null = null;

      try {
        start = c.start_date ? parseISO(String(c.start_date)) : null;
        end = c.end_date ? parseISO(String(c.end_date)) : null;
      } catch {}

      let sisa_kontrak: number | null = null;
      if (end && end >= now) {
        sisa_kontrak = differenceInCalendarDays(end, now);
      }

      const durasi_kontrak = start && end ? differenceInCalendarDays(end, start) : null;

      return {
        ...c,
        sisa_kontrak,
        durasi_kontrak,
      };
    });

    // ===== default values =====
    let lamaBekerjaHari: number | null = null;
    let lastContract: IContract | null = null;
    let contractType: 'PKWT' | 'KARTAP' | null = null;
    let mulaiBekerja: Date | null = null;

    if (augmentedContracts.length > 0) {
      // ===== sort kontrak berdasarkan start_date ASC =====
      const sorted = [...augmentedContracts].sort((a, b) => {
        const aStart = a.start_date ? new Date(a.start_date).getTime() : 0;
        const bStart = b.start_date ? new Date(b.start_date).getTime() : 0;
        return aStart - bStart;
      });

      const firstContract = sorted[0];

      // =========================
      // ✅ FIX: cari kontrak aktif berdasarkan NOW
      // =========================
      const activeContracts = sorted.filter((c) => {
        if (!c.start_date) return false;

        const start = parseISO(String(c.start_date));
        const end = c.end_date ? parseISO(String(c.end_date)) : null;

        return start <= now && (!end || end >= now);
      });

      // ambil yang paling baru dari yang aktif
      const activeContract =
        activeContracts.length > 0
          ? activeContracts.sort((a, b) => {
              const aStart = new Date(a.start_date!).getTime();
              const bStart = new Date(b.start_date!).getTime();
              return bStart - aStart;
            })[0]
          : null;

      lastContract = activeContract;

      // ===== mulai bekerja =====
      mulaiBekerja = firstContract.start_date ? parseISO(String(firstContract.start_date)) : null;

      // ===== contract type =====
      contractType = lastContract?.end_date ? 'PKWT' : 'KARTAP';

      // ===== lama bekerja =====
      let endKerja: Date | null = null;

      if (lastContract) {
        endKerja = now;
      }

      if (mulaiBekerja && endKerja) {
        lamaBekerjaHari = differenceInCalendarDays(endKerja, mulaiBekerja);
      }
    }

    return {
      contracts: augmentedContracts,
      lastContract,
      contractType,
      mulaiBekerja,
      lamaBekerjaHari,
      contractsLoading: isLoading,
      contractsIsValidating: isValidating,
      contractsError: error,
    };
  }, [data, userId, isLoading, isValidating, error]);

  return memoized;
}

export function useGetOneContract(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: IContract }>(
    id ? `${URL_Contract}/${id}` : null,
    fetcher
  );

  return {
    contractOne: data?.data || null,
    contracOnetLoading: isLoading,
    contractOneError: !!error,
  };
}

//useListContract
export function useGetListContract() {
  const { data: usersData, isLoading: usersLoading } = useSWR(URL_Users, fetcher);
  const { data: contractsData, isLoading: contractsLoading } = useSWR(URL_Contract, fetcher);
  const memoized = useMemo(() => {
    const users = usersData?.data ?? [];
    const contracts = contractsData?.data ?? [];

    const now = new Date();
    const contractMap: Record<string, any[]> = {};
    contracts.forEach((c: any) => {
      const userId = c.user?.id;

      if (!userId) return;

      if (!contractMap[userId]) {
        contractMap[userId] = [];
      }

      contractMap[userId].push(c);
    });
    const result: IUserContractTable[] = users.map((user: any) => {
      const userContracts = contractMap[user.id] ?? [];
      const totalContracts = userContracts.length;
      const latestContract = userContracts.reduce((latest: any, current: any) => {
        const latestDate = latest?.start_date ? new Date(latest.start_date).getTime() : 0;

        const currentDate = current?.start_date ? new Date(current.start_date).getTime() : 0;

        return currentDate > latestDate ? current : latest;
      }, null);
      let sisaHari: number | null = null;
      let contractType: 'PKWT' | 'KARTAP' | null = null;
      let status: string | null = null;

      if (latestContract) {
        const end = latestContract.end_date ? parseISO(String(latestContract.end_date)) : null;
        contractType = end ? 'PKWT' : 'KARTAP';
        status = latestContract.status ?? null;
        if (end) {
          sisaHari = differenceInCalendarDays(end, now);
        }
      }
      return {
        ...user,
        totalContracts,
        contractType,
        sisaHariKontrak: sisaHari,
        status,
      };
    });
    result.sort((a, b) => {
      const aSisa = a.sisaHariKontrak ?? 99999;
      const bSisa = b.sisaHariKontrak ?? 99999;
      // kontrak habis ke bawah
      if (aSisa <= 0) return 1;
      if (bSisa <= 0) return -1;
      // urut kecil ke besar
      return aSisa - bSisa;
    });
    return {
      users: result,
      loading: usersLoading || contractsLoading,
    };
  }, [usersData, contractsData, usersLoading, contractsLoading]);
  return memoized;
}
// export function useGetContractWithComponents(contractId?: string) {
//   const { user, loading: authLoading } = useAuthContext();
//   const role = user?.role;
//   const ready = Boolean(contractId && role && !authLoading);

//   let contractUrl: string | null = null;

//   if (ready) {
//     if (role === 'ADMIN' || role === 'HR') {
//       contractUrl = `${URL_Contract}/${contractId}`;
//     } else if (role === 'EMPLOYEE') {
//       contractUrl = `${URL_ContractMe}`;
//     }
//   }

//   const {
//     data: contractRes,
//     error: contractError,
//     isLoading,
//   } = useSWR<{ data: IContract }>(
//     contractUrl,
//     fetcher
//   );

//   const contract = contractRes?.data ?? null;
//   const components = contract?.components ?? [];

//   const totalSalary = useMemo(
//     () =>
//       components.reduce(
//         (sum, c) => sum + (c.amount ?? 0),
//         0
//       ),
//     [components]
//   );

//   return {
//     contract,
//     components,
//     totalSalary,
//     contractLoading: authLoading || isLoading,
//     contractError,
//   };
// }
export function useGetContractWithComponentAdmin(contractId?: string) {
  // 1. Fetch contract
  const { data, error, isLoading } = useSWR<{ data: IContract }>(
    contractId ? `${URL_Contract}/${contractId}` : null,
    fetcher
  );

  const contract = data?.data ?? null;
  const userId = contract?.user?.id;

  // 2. Fetch employee dengan typing
  const {
    data: userData,
    error: userError,
    isLoading: userLoading,
  } = useSWR<{ data: IUser }>(userId ? `${URL_Users}/${userId}` : null, fetcher);

  // ✅ sekarang ke-detect sebagai IUser
  const employee: IUser | null = userData?.data ?? null;

  const components = useMemo(() => contract?.components ?? [], [contract]);

  const totalSalary = useMemo(
    () => components.reduce((s, c) => s + (c.amount ?? 0), 0),
    [components]
  );

  return {
    contract,
    employee,
    components,
    totalSalary,
    loading: isLoading || userLoading,
    error: error || userError,
  };
}
export function useGetContractWithComponentEmployee(contractId?: string) {
  const { data, error, isLoading } = useSWR<{ data: IContract }>(
    contractId ? `${URL_ContractMe}/${contractId}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );

  const contract = data?.data ?? null;

  const components = useMemo(() => contract?.components ?? [], [contract]);

  const totalSalary = useMemo(
    () => components.reduce((s, c) => s + (c.amount ?? 0), 0),
    [components]
  );

  return {
    contract,
    components,
    totalSalary,
    loading: isLoading,
    error,
  };
}

export function useGetContractMe() {
  const { data, error, isLoading } = useSWR<{ data: IContract[] }>(URL_ContractMe, fetcher);

  const list = data?.data ?? [];

  // Ambil kontrak terakhir
  const currentContract = list.length > 0 ? list[list.length - 1] : null;

  // Hitung tipe kontrak
  const currentType = currentContract ? (currentContract.end_date ? 'PKWT' : 'KARTAP') : '—';

  // Hitung sisa hari
  const daysLeft = (() => {
    if (!currentContract || !currentContract.end_date) return '—';

    const endDate = new Date(currentContract.end_date).getTime();
    const now = Date.now();
    const diff = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));

    return diff > 0 ? diff : 0;
  })();

  // Hitung total hari kontrak
  const totalHari = (() => {
    if (!currentContract || !currentContract.end_date) return '—'; // PKWTT

    const start = new Date(currentContract.start_date).getTime();
    const end = new Date(currentContract.end_date).getTime();

    const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  })();
  const { progressUsed, progressTotal, progressPct } = (() => {
    if (!currentContract || !currentContract.end_date) {
      // PKWTT → permanent, progress tidak ada
      return {
        progressUsed: 0,
        progressTotal: 1,
        progressPct: 0,
      };
    }

    const start = new Date(currentContract.start_date).getTime();
    const end = new Date(currentContract.end_date).getTime();
    const now = Date.now();

    const totalDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));

    const usedDays = Math.min(
      totalDays,
      Math.max(0, Math.ceil((now - start) / (1000 * 60 * 60 * 24)))
    );

    return {
      progressUsed: usedDays,
      progressTotal: totalDays,
      progressPct: usedDays / totalDays,
    };
  })();

  return {
    contracts: list,
    currentContract,
    currentType,
    daysLeft,
    totalHari,
    progressUsed,
    progressTotal,
    progressPct,
    contractsLoading: isLoading,
    contractsError: !!error,
  };
}

export function useGetContractMeSimply() {
  // 1️⃣ Ambil contract
  const {
    data: contractRes,
    error: contractError,
    isLoading: contractLoading,
  } = useSWR<{ data: IContract[] }>(URL_ContractMe, fetcher);

  const contractMe = contractRes?.data?.[0] ?? null;

  // 2️⃣ Ambil employee list (hanya kalau contract ada)
  const {
    data: employeeRes,
    error: employeeError,
    isLoading: employeeLoading,
  } = useSWR<{ data: IUser[] }>(contractMe?.manager?.id ? URL_By_Employee : null, fetcher);

  // 3️⃣ Match HR dari employee
  const manager =
    contractMe?.manager?.id && employeeRes?.data
      ? (employeeRes.data.find((e) => e.id === contractMe?.manager?.id) ?? null)
      : null;

  return {
    contractMe,
    manager,
    contractMeLoading: contractLoading,
    managerLoading: employeeLoading,
    contractMeError: !!contractError,
    managerError: !!employeeError,
  };
}

export function useGetContractMeById(id?: string, options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const url = enabled && id ? `${URL_ContractMe}/${id}` : null;

  const { data, error, isLoading } = useSWR<{ data: IContract }>(url, fetcher);

  return {
    contractMe: data?.data ?? null,
    contractMeLoading: enabled ? isLoading : false,
    contractMeError: enabled ? !!error : null,
  };
}

//create
export async function createContract(data: CreateContract) {
  try {
    const { components = [], ...contractPayload } = data;

    // 1️⃣ Create contract dulu
    const contractRes = await axios.post(URL_Contract, contractPayload);
    const contractId: string | undefined = contractRes.data?.data?.id;

    if (!contractId) {
      throw new Error('Contract ID not returned from API');
    }

    for (const c of components) {
      await axios.post(URL_ContractComponent, {
        contract_id: contractId,
        component_type_id: c.component_type_id,
        amount: c.amount,
        currency_code: c.currency_code,
        note: c.note ?? null,
      });
    }
    await mutate(URL_Contract);

    return contractRes.data;
  } catch (error: any) {
    throw error;
  }
}

export async function editContract(id: string, data: Partial<UpdateContractInfo>) {
  try {
    const res = await axios.patch(`${URL_Contract}/${id}`, data);

    await Promise.all([mutate(`${URL_Contract}/${id}`), mutate(URL_Contract), mutate(URL_Users)]);

    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit contract:', error.response?.data || error.message);
    throw error;
  }
}

export async function contractTransfer(id: string, data: Partial<ContractTransfer>) {
  try {
    const res = await axios.patch(`${URL_Contract}/${id}`, data);

    await Promise.all([mutate(`${URL_Contract}/${id}`), mutate(URL_Contract), mutate(URL_Users)]);

    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit contract:', error.response?.data || error.message);
    throw error;
  }
}

export async function contractTerminate(id: string, data: Partial<ContractTerminate>) {
  try {
    const res = await axios.patch(`${URL_Contract}/${id}`, data);

    await Promise.all([mutate(`${URL_Contract}/${id}`), mutate(URL_Contract), mutate(URL_Users)]);

    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit contract:', error.response?.data || error.message);
    throw error;
  }
}

export async function deleteContract(id: string) {
  try {
    const res = await axios.delete(`${URL_Contract}/${id}`);
    await Promise.all([
      mutate(`${URL_Contract}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Contract)),
    ]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//user
export function useGetAllCandidateEmployee(params?: string, options?: any) {
  // Ambil semua employee
  const {
    data: empData,
    error: empError,
    isLoading: empLoading,
    isValidating: empValidating,
  } = useSWR<{ data: IUser[] }>(URL_Employee + (params ?? ''), fetcher, options);

  // Ambil semua contract
  const {
    data: contractData,
    error: contractError,
    isLoading: contractLoading,
  } = useSWR<{ data: IContract[] }>(URL_Contract, fetcher);

  const memoized = useMemo(() => {
    const employees = empData?.data ?? [];
    const contracts = contractData?.data ?? [];

    const filtered = employees.filter((emp) => {
      // ===== ambil role dari auth / user =====
      const role = emp.auth?.role ?? emp.role;

      const normalizedRole = String(role ?? '').toUpperCase();

      // bukan EMPLOYEE → skip
      if (normalizedRole !== 'EMPLOYEE') return false;

      // sudah punya contract → skip
      const hasContract = contracts.some((c) => c.user.id === emp.id);
      if (hasContract) return false;

      return true;
    });
    return {
      candidateEmployee: filtered,
      candidateEmployeeLoading: empLoading || contractLoading,
      candidateEmployeeIsValidating: empValidating,
      candidateEmployeeError: empError || contractError,
    };
  }, [empData, contractData, empLoading, empValidating, empError, contractError, contractLoading]);

  return memoized;
}

export function useLastContract(userId?: string) {
  const { data, error, isLoading } = useSWR<{ data: IContract[] }>(
    userId ? `${URL_Contract}?user_id=${userId}` : null,
    fetcher
  );

  const contracts = data?.data || [];

  // tentukan contract paling baru berdasarkan created_at
  const lastContract =
    [...contracts].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0] || null;

  return {
    lastContract,
    loading: isLoading,
    error,
  };
}

export function useGetAllEmployeeByContractFlow(params?: string, options?: any) {
  const {
    data: empData,
    error: empError,
    isLoading: empLoading,
    isValidating: empValidating,
  } = useSWR<{ data: IUser[] }>(URL_Employee + (params ?? ''), fetcher, options);

  const memoized = useMemo(() => {
    const employees = empData?.data || [];

    // CORE LOGIC:
    // hanya user yang punya contract
    const filteredEmployees = employees.filter((emp) => {
      return emp.contract !== null;
    });

    return {
      employees: filteredEmployees,
      employeesLoading: empLoading,
      employeesIsValidating: empValidating,
      employeesError: empError,
    };
  }, [empData, empLoading, empValidating, empError]);

  return memoized;
}

export function useGetEmployeesWithActiveContract(options?: any) {
  const {
    data: empData,
    error: empError,
    isLoading: empLoading,
    isValidating: empValidating,
  } = useSWR<{ data: IUser[] }>(URL_Users, fetcher, options);

  const {
    data: contractData,
    error: contractError,
    isLoading: contractLoading,
  } = useSWR<{ data: IContract[] }>(URL_Contract, fetcher);

  const memoized = useMemo(() => {
    const employees = empData?.data ?? [];
    const contracts = contractData?.data ?? [];

    /** Map kontrak terakhir per employee */
    const lastContractMap = new Map<string, IContract>();

    contracts.forEach((contract) => {
      const empId = contract.user.id;
      const existing = lastContractMap.get(empId);

      if (!existing) {
        lastContractMap.set(empId, contract);
        return;
      }

      if (new Date(contract.created_at) > new Date(existing.created_at)) {
        lastContractMap.set(empId, contract);
      }
    });

    /**
     * 🔴 FILTER UTAMA:
     * - hanya employee yang LAST CONTRACT-nya ACTIVE
     * - kartap & PKWT ikut
     */
    const employeesWithActiveContract = employees
      .map((emp) => {
        const lastContract = lastContractMap.get(emp.id);
        if (!lastContract) return null;

        if (lastContract.status !== 'ACTIVE') return null;

        return {
          ...emp,
          active_contract: lastContract,
          contract_type: lastContract.end_date === null ? 'KARTAP' : 'PKWT',
        };
      })
      .filter(Boolean) as Array<
      IUser & {
        active_contract: IContract;
        contract_type: 'KARTAP' | 'PKWT';
      }
    >;

    return {
      employees: employeesWithActiveContract,
      employeesLoading: empLoading || contractLoading,
      employeesIsValidating: empValidating,
      employeesError: empError || contractError,
    };
  }, [empData, contractData, empLoading, empValidating, empError, contractError, contractLoading]);

  return memoized;
}

export function useGetUserContract(options?: any) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IContract[] }>(
    URL_Contract,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const contracts = data?.data ?? [];

    /**
     * 🔹 Ambil hanya kontrak ACTIVE
     * Asumsi: 1 user = max 1 ACTIVE contract
     */
    const activeContracts = contracts.filter((contract) => contract.status === 'ACTIVE');

    /**
     * 🔹 Map ke user + attach active contract
     */
    const users = activeContracts.map((contract) => ({
      ...contract.user,
      active_contract: contract,
      contract_type: contract.end_date === null ? 'KARTAP' : 'PKWT',
    }));

    return {
      users,
      usersLoading: isLoading,
      usersIsValidating: isValidating,
      usersError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//contract component
// export function useSalaryOverview() {
//   const usersRes = useSWR<ApiResponse<IUser[]>>(
//     URL_Users,
//     fetcher,
//     { revalidateOnFocus: false }
//   );

//   const contractsRes = useSWR<ApiResponse<IContract[]>>(
//     URL_Contract,
//     fetcher,
//     { revalidateOnFocus: false }
//   );

//   const componentsRes = useSWR<ApiResponse<IContractComponent[]>>(
//     URL_ContractComponent,
//     fetcher,
//     { revalidateOnFocus: false }
//   );

//   const memoized = useMemo(() => {
//     const users = usersRes.data?.data ?? [];
//     const contracts = contractsRes.data?.data ?? [];
//     const components = componentsRes.data?.data ?? [];

//     const activeContracts = contracts.filter(
//       (c) => c.status === 'ACTIVE'
//     );

//     const userWithContracts = users
//       .map((user) => {
//         const userContracts = activeContracts.filter(
//           (c) => c.user.id === user.id
//         );

//         if (userContracts.length === 0) return null;

//         const userComponents = components.filter((comp) =>
//           comp.contract?.some((ct) =>
//             userContracts.some((uc) => uc.id === ct.id)
//           )
//         );

//         const totalSalary = userComponents.reduce(
//           (acc, c) => acc + c.amount,
//           0
//         );

//         return {
//           user,
//           activeContracts: userContracts,
//           totalSalary,
//         };
//       })
//       .filter(
//         (row): row is {
//           user: IUser;
//           activeContracts: IContract[];
//           totalSalary: number;
//         } => row !== null
//       );

//     return {
//       salaryOverview: userWithContracts,
//       loading:
//         usersRes.isLoading ||
//         contractsRes.isLoading ||
//         componentsRes.isLoading,
//       error:
//         usersRes.error ||
//         contractsRes.error ||
//         componentsRes.error,
//       refresh: () => {
//         usersRes.mutate();
//         contractsRes.mutate();
//         componentsRes.mutate();
//       },
//     };
//   }, [
//     usersRes.data,
//     contractsRes.data,
//     componentsRes.data,
//     usersRes.isLoading,
//     contractsRes.isLoading,
//     componentsRes.isLoading,
//     usersRes.error,
//     contractsRes.error,
//     componentsRes.error,
//   ]);

//   return memoized;
// }

// export function useSalaryDetailByUser(userId?: string) {
//   const componentsRes = useSWR<ApiResponse<IContractComponent[]>>(
//     URL_ContractComponent,
//     fetcher,
//     { revalidateOnFocus: false }
//   );

//   const memoized = useMemo(() => {
//     const allComponents = componentsRes.data?.data ?? [];

//     // 1️⃣ filter component milik user
//     const components = userId
//       ? allComponents.filter((c) =>
//         c.contract?.some((ct) => ct.user.id === userId)
//       )
//       : [];

//     // 2️⃣ ambil contract ACTIVE yang nyangkut ke component
//     const allContracts = components.flatMap((c) => c.contract ?? []);

//     const activeContract =
//       allContracts
//         .filter((c) => c.status === 'ACTIVE')
//         .sort(
//           (a, b) =>
//             new Date(b.start_date).getTime() -
//             new Date(a.start_date).getTime()
//         )[0] ?? null;

//     // 3️⃣ user diturunkan dari contract
//     const user = activeContract?.user ?? null;

//     // 4️⃣ hitung total salary
//     const totalSalary = components.reduce(
//       (acc, c) => acc + c.amount,
//       0
//     );

//     return {
//       user,
//       contract: activeContract,
//       components,
//       totalSalary,
//       loading: componentsRes.isLoading,
//       error: componentsRes.error,
//       refresh: componentsRes.mutate,
//     };
//   }, [componentsRes.data, componentsRes.isLoading, componentsRes.error, userId]);

//   return memoized;
// }

//COMPONENT TYPE
export function useGetAllComponentTypes({
  page = 1,
  perPage = 10,
  search = '',
  displayGroup,
  code,
}: UseGetAllComponentTypeParams) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  });

  if (search) queryParams.append('search', search);
  if (displayGroup) queryParams.append('display_group', displayGroup);
  if (code) queryParams.append('code', code);

  const queryUrl = `${URL_ComponentType}?${queryParams.toString()}`;
  const queryKey = [URL_ComponentType, page, perPage, search, displayGroup, code];

  const { data, error, isLoading, isValidating, mutate } = useSWR<
    ApiResponse<IContractComponentType[]>
  >(queryKey, () => fetcher(queryUrl), {
    revalidateOnFocus: false,
    dedupingInterval: 10000,
  });
  const meta: MetaComponentType | null = data?.meta
    ? {
        page: data.meta.page,
        perPage: data.meta.per_page,
        total: data.meta.total,
        totalPages: data.meta.total_pages,
        sort: data.meta.sort,
        dir: data.meta.dir,
        search: data.meta.search,
        displayGroup,
        code,
      }
    : null;

  return {
    componentTypes: data?.data ?? [],
    meta,
    componentTypesLoading: isLoading,
    componentTypesIsValidating: isValidating,
    componentTypesError: error,
    refreshComponentTypes: mutate,
  };
}

async function fetchAllComponentSallary() {
  let page = 1;
  const perPage = 10; // samakan dengan backend
  let all: IContractComponentType[] = [];
  let hasMore = true;

  while (hasMore) {
    const url = `${URL_ComponentType}?page=${page}&per_page=${perPage}`;
    const res = await axios.get(url);
    const json = res.data;

    const items: IContractComponentType[] = json.data || [];
    all = [...all, ...items];

    if (items.length < perPage) {
      hasMore = false;
    } else {
      page++;
    }
  }

  return all;
}

export function useGetAllComponentSallary() {
  const { data, error, isLoading, isValidating } = useSWR<IContractComponentType[]>(
    'all-component-sallary-auto',
    fetchAllComponentSallary,
    {
      revalidateOnFocus: false,
      dedupingInterval: 10_000,
    }
  );

  const componentSallary = data || [];

  return {
    componentSallary,
    componentSallaryLoading: isLoading,
    componentSallaryIsValidating: isValidating,
    componentSallaryError: error,
  };
}

export async function createComponentType(data: Partial<IContractComponentTypeForm>) {
  try {
    const res = await axios.post(URL_ComponentType, data);

    await Promise.all([mutate(`${URL_ComponentType}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat component:', error.response?.data || error.message);
    return false;
  }
}

export async function editComponentType(id?: string, data?: Partial<IContractComponentTypeForm>) {
  try {
    const res = await axios.patch(`${URL_ComponentType}/${id}`, data);
    await Promise.all([mutate(`${URL_ComponentType}/${id}`), mutate(URL_ComponentType)]);
    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit component:', error.response?.data || error.message);
    return false;
  }
}
//deleteComponent
export async function deleteComponentType(id: string) {
  try {
    const res = await axios.delete(`${URL_ComponentType}/${id}`);
    await Promise.all([
      mutate(`${URL_ComponentType}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_ComponentType)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus component:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus department.',
    };
  }
}

export function useGetAllContractComponentTypePrimary(params?: string) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IContractComponentType[] }>(
    URL_ComponentType + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    return {
      contractComponentType: (data?.data || []) as IContractComponentType[],
      contractComponentTypeLoading: isLoading,
      contractComponentTypeIsValidating: isValidating,
      contractComponentTypeError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}
