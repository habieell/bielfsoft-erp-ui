import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

// utils
import axios, { fetcher, endpoints } from '@/utils/axios';
import { uploadToPublicBucket } from './upload';
// types
import {
  ICompany,
  CreateCompanyForm,
  IOffice,
  EditCompanyForm,
  CreateOfficeForm,
  EditOfficeForm,
  IDepartment,
  IOfficeAddress,
  CreateOfficeAddressForm,
  EditOfficeAddressForm,
  CreateDepartmentForm,
  EditDepartmentForm,
  IPosition,
  CreatePositionForm,
  EditPositionForm,
  IPositionLevel,
  CreatePositionLevelForm,
  EditPositionLevel,
  IJobdesk,
  CreateJobdeskForm,
  EditJobdesk,
  IWorkSchedule,
  CreateWorkSchedule,
  EditWorkSchedule,
  IWorkScheduleDay,
  CreateWorkScheduleDay,
  EditWorkScheduleDay,
  IHoliday,
  CreateHoliday,
  EditHoliday,
} from '@/types/company';
import { IUser } from '@/types/employee';
import { IContract } from '@/types/contract';
import { ApiResponse, BaseListParams } from '@/types/api';

// ----------------------------------------------------------------------

const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

const URL_Company = endpoints.Company.companies;
const URL_Offices = endpoints.Company.offices;
const URL_Department = endpoints.Company.departments;
const URL_Position = endpoints.Company.positions;
const URL_Position_Level = endpoints.Company.positionsLevel;
const URL_Office_Address = endpoints.Company.officeAddress;
const URL_Jobdesk = endpoints.Company.jobdesk;
const URL_Work_Schedule = endpoints.Company.workSchedule;
const URL_Work_Schedule_Day = endpoints.Company.workScheduleDay;
const URL_Holiday = endpoints.Company.holiday;
//
const URL_Users = endpoints.user.users;
const URL_Contract = endpoints.Contract.contract;

// ----------------------------------------------------------------------

/**
 * Fetches user list data with SWR.
 */

// ------------------------------------Company------------------------------------------
//getAll
export function useGetAllCompany(params?: string) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: ICompany[] }>(
    URL_Company + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    return {
      company: (data?.data || []) as ICompany[],
      companyLoading: isLoading,
      companyIsValidating: isValidating,
      companyError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//getOne
export function useGetOneCompany(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: ICompany }>(
    id ? `${URL_Company}/${id}` : null,
    fetcher
  );

  return {
    company: data?.data || null,
    companyLoading: isLoading,
    companyError: !!error,
  };
}

//Create

export async function createCompany(
  data: Partial<CreateCompanyForm> & { photoFile?: File | null }
) {
  try {
    let logoUrl: string | undefined;

    if (data.photoFile) {
      logoUrl = await uploadToPublicBucket(data.photoFile, 'company/logo');
    }

    const payload = {
      ...data,
      logo_url: logoUrl,
    };

    const res = await axios.post(URL_Company, payload);

    await mutate(URL_Company);

    return res.data;
  } catch (error: any) {
    console.error('Gagal membuat company:', error);
    return false;
  }
}

//UpdateCompany
export async function editCompany(
  id: string,
  data: Partial<EditCompanyForm> & { logoFile?: File | null }
) {
  try {
    let logoUrl: string | undefined;

    if (data.logoFile) {
      logoUrl = await uploadToPublicBucket(data.logoFile, 'company/logo');
    }
    const payload: any = {
      ...data,
      ...(logoUrl && { logo_url: logoUrl }),
    };

    delete payload.logoFile;
    const res = await axios.patch(`${URL_Company}/${id}`, payload);

    await mutate(`${URL_Company}/${id}`);
    await mutate(URL_Company);

    return res.data;
  } catch (error: any) {
    console.error('Gagal mengedit company:', error.response?.data || error);
    return false;
  }
}

export async function deleteCompany(id: string) {
  try {
    const res = await axios.delete(`${URL_Company}/${id}`);
    await Promise.all([
      mutate(`${URL_Company}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Company)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus perusahaan:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus office.',
    };
  }
}

//employeeCountByCompany
export function useEmployeeCountByCompany(companyId?: string) {
  const endpoint = companyId ? `${URL_Users}?company_id=${companyId}` : null;

  const { data, error, isLoading, isValidating } = useSWR<{ data: any[] }>(endpoint, fetcher, {
    ...options,
    revalidateOnFocus: false,
    dedupingInterval: 10000,
  });

  const memoized = useMemo(() => {
    return {
      employeeCount: data?.data?.length ?? 0,
      employeeLoading: isLoading || isValidating,
      employeeError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//-------------------------------------Office----------------------------------------------
//getAll
export function useGetAllOffice(companyId?: string, userId?: string, role?: string) {
  const endpoint = companyId ? `${URL_Offices}?company_id=${companyId}` : URL_Offices;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IOffice[] }>(
    endpoint,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const allOffice = (data?.data || []) as IOffice[];

    // === 1) Hitung total dari data asli (tidak difilter)
    const totalOffice = allOffice.length;

    // === 2) Admin → tampilkan semua
    if (role === 'ADMIN') {
      return {
        office: allOffice,
        totalOffice,
        officeLoading: isLoading,
        officeIsValidating: isValidating,
        officeError: error,
      };
    }

    // === 3) Non-admin → filter berdasarkan userId
    let filtered = allOffice;

    if (userId) {
      filtered = allOffice.filter(
        (o) => String(o.hr?.id) === String(userId) || String(o.finance?.id) === String(userId)
      );
    }

    return {
      office: filtered,
      totalOffice,
      officeLoading: isLoading,
      officeIsValidating: isValidating,
      officeError: error,
    };
  }, [data, isLoading, isValidating, error, userId, role]);

  return memoized;
}

//getOneOffice
export function useGetOneOffice(officeId?: string) {
  const { data, error, isLoading } = useSWR<{ data: IOffice }>(
    officeId ? `${URL_Offices}/${officeId}` : null,
    fetcher
  );

  return {
    office: data?.data || null,
    officeLoading: isLoading,
    officeError: !!error,
  };
}

//createOffice
export async function createOffice(data: Partial<CreateOfficeForm>) {
  if (!data.company_id) return false;
  try {
    const res = await axios.post(URL_Offices, data);
    const key = `${URL_Offices}?company_id=${data.company_id}`;

    await Promise.all([mutate(key), mutate(`${URL_Offices}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat office:', error.response?.data || error.message);
    return false;
  }
}

//editOffice
export async function editOffice(id: string, data: Partial<EditOfficeForm>, companyId?: string) {
  try {
    const res = await axios.patch(`${URL_Offices}/${id}`, data);
    const key = companyId ? `${URL_Offices}?company_id=${companyId}` : URL_Offices;
    await Promise.all([mutate(key), mutate(`${URL_Offices}/${id}`)]);
    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit office:', error.response?.data || error.message);
    return false;
  }
}

//deleteOfffice
export async function deleteOffice(id: string) {
  try {
    const res = await axios.delete(`${URL_Offices}/${id}`);
    await Promise.all([
      mutate(`${URL_Offices}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Offices)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus office:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus office.',
    };
  }
}

//useGetHc
export function useGetAllCandidateHR() {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IUser[] }>(
    URL_Users,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const users = data?.data || [];

    const candidateHR = users.filter((u) => u.auth?.role === 'HR');

    return {
      candidateHR,
      candidateHRLoading: isLoading,
      candidateHRIsValidating: isValidating,
      candidateHRError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

export function useGetAllCandidateFinance() {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IUser[] }>(
    URL_Users,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const users = data?.data || [];

    const candidateFinance = users.filter((u) => u.auth.role === 'FINANCE');

    return {
      candidateFinance,
      candidateFinanceLoading: isLoading,
      candidateFinanceIsValidating: isValidating,
      candidateFinanceError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

async function fetchAllUsers() {
  let page = 1;
  const perPage = 10;
  let all: IUser[] = [];
  let hasMore = true;

  while (hasMore) {
    const url = `${URL_Users}?page=${page}&per_page=${perPage}`;
    const res = await axios.get(url);
    const json = res.data;

    const items: IUser[] = json.data || [];
    all = [...all, ...items];

    if (items.length < perPage) hasMore = false;
    else page++;
  }

  return all;
}

export function useAllCandidatesHRFinance() {
  const { data, error, isLoading, isValidating } = useSWR<IUser[]>(
    'all-users-auto',
    fetchAllUsers,
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    }
  );

  const users = data || [];

  return {
    hr: users.filter((u) => u.auth?.role === 'HR'),
    finance: users.filter((u) => u.auth?.role === 'FINANCE'),
    loading: isLoading,
    validating: isValidating,
    error,
  };
}

//-----------------------------------------Departments-----------------------------------
//countDepartmentByOffice
export function useDepartmentCountByOffice(officeId?: string) {
  const endpoint = officeId ? `${URL_Department}?office_id=${officeId}` : null;

  const { data, error, isLoading, isValidating } = useSWR<{ data: any[] }>(endpoint, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 10000,
  });

  return useMemo(
    () => ({
      departmentCount: data?.data?.length ?? 0,
      departmentLoading: isLoading || isValidating,
      departmentError: error,
    }),
    [data, isLoading, isValidating, error]
  );
}

//getAll
export function useGetAllDepartments(officeId?: string) {
  const endpoint = officeId ? `${URL_Department}?office_id=${officeId}` : URL_Department;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IDepartment[] }>(
    endpoint,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const departmentList = (data?.data || []) as IDepartment[];
    return {
      departments: departmentList,
      totalDepartment: departmentList.length,
      departmentLoading: isLoading,
      departmentIsValidating: isValidating,
      departmentError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//getOneDepartment
export function useGetOneDepartment(departmentId?: string) {
  const endpoint = departmentId ? `${URL_Department}/${departmentId}` : null;

  const { data, error, isLoading } = useSWR<{
    data: IDepartment;
  }>(endpoint, fetcher);

  const department = data?.data ?? null;

  return {
    department,
    departmentLoading: isLoading,
    departmentError: !!error,
  };
}

//CreateDepartment
export async function createDepartment(data: Partial<CreateDepartmentForm>) {
  if (!data.office_id) return false;
  try {
    const res = await axios.post(URL_Department, data);
    const key = `${URL_Department}?office_id=${data.office_id}`;

    await Promise.all([mutate(key), mutate(`${URL_Department}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//editDepartment
export async function editDepartment(
  id: string,
  data: Partial<EditDepartmentForm>,
  officeId?: string
) {
  try {
    const res = await axios.patch(`${URL_Department}/${id}`, data);
    const key = officeId ? `${URL_Department}?office_id=${officeId}` : URL_Department;
    await Promise.all([mutate(key), mutate(`${URL_Department}/${id}`)]);
    return res.data;
  } catch (error: any) {
    throw error;
  }
}
//deleteDepartment
export async function deleteDepartment(id: string) {
  try {
    const res = await axios.delete(`${URL_Department}/${id}`);
    await Promise.all([
      mutate(`${URL_Department}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Department)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus department:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus department.',
    };
  }
}

export function useActiveUsersByOffice(officeId?: string, options?: any) {
  /* =========================
     USERS
  ========================= */
  const {
    data: users,
    error: usersError,
    isLoading: usersLoading,
    isValidating: usersValidating,
  } = useSWR<IUser[]>(officeId ? 'all-users-auto' : null, fetchAllUsers, {
    revalidateOnFocus: false,
    dedupingInterval: 10_000,
    ...options,
  });

  /* =========================
     CONTRACTS
  ========================= */
  const {
    data: contractResponse,
    error: contractError,
    isLoading: contractLoading,
  } = useSWR<{ data: IContract[] }>(officeId ? URL_Contract : null, fetcher);

  /* =========================
     DEPARTMENTS (BY OFFICE)
  ========================= */
  const {
    data: departmentResponse,
    error: departmentError,
    isLoading: departmentLoading,
  } = useSWR<{ data: IDepartment[] }>(
    officeId ? `${URL_Department}?office_id=${officeId}` : null,
    fetcher
  );

  /* =========================
     FILTER LOGIC
  ========================= */
  const memoized = useMemo(() => {
    const today = new Date();

    const allUsers = users ?? [];
    const contracts = contractResponse?.data ?? [];
    const departments = departmentResponse?.data ?? [];

    /* 1️⃣ FILTER USER BY OFFICE */
    const officeUsers = officeId ? allUsers.filter((u) => u.office?.id === officeId) : [];

    /* 2️⃣ LAST CONTRACT PER USER */
    const lastContractMap = new Map<string, IContract>();

    contracts.forEach((c) => {
      const userId = c.user.id;
      const existing = lastContractMap.get(userId);

      const currentDate = new Date(c.start_date || c.created_at);
      const existingDate = existing ? new Date(existing.start_date || existing.created_at) : null;

      if (!existing || (existingDate && currentDate > existingDate)) {
        lastContractMap.set(userId, c);
      }
    });

    /* 3️⃣ ACTIVE USERS ONLY */
    const activeUsers = officeUsers.filter((user) => {
      const contract = lastContractMap.get(user.id);
      if (!contract) return false;
      if (contract.status !== 'ACTIVE') return false;
      if (contract.end_date && new Date(contract.end_date) < today) return false;
      return true;
    });

    /* 4️⃣ USER YANG SUDAH PUNYA JABATAN */
    const usedUserIds = new Set<string>();

    departments.forEach((d) => {
      if (d.supervisor?.id) usedUserIds.add(d.supervisor.id);
      if (d.manager?.id) usedUserIds.add(d.manager.id);
      if (d.director?.id) usedUserIds.add(d.director.id);
    });

    /* 5️⃣ ELIGIBLE (UNTUK ADD) */
    const eligibleUsers = activeUsers.filter((u) => !usedUserIds.has(u.id));

    return {
      /** 🔒 ADD → pakai ini */
      users: eligibleUsers,

      /** 🔑 EDIT → pakai ini (termasuk user lama) */
      allActiveUsers: activeUsers,

      totalUsers: eligibleUsers.length,

      usersLoading: usersLoading || contractLoading || departmentLoading,

      usersValidating,

      usersError: usersError || contractError || departmentError,
    };
  }, [
    users,
    contractResponse,
    departmentResponse,
    officeId,
    usersLoading,
    usersValidating,
    usersError,
    contractLoading,
    contractError,
    departmentLoading,
    departmentError,
  ]);

  return memoized;
}

//useGetCandidate
export function useGetCandidatePosition(officeId?: string, departmentId?: string) {
  const {
    data: userRes,
    error: userError,
    isLoading: userLoading,
  } = useSWR<{ data: IUser[] }>(URL_Users, fetcher);

  const {
    data: deptRes,
    error: deptError,
    isLoading: deptLoading,
  } = useSWR<{ data: IDepartment[] }>(
    officeId ? `${URL_Department}?officeId=${officeId}` : null,
    fetcher
  );

  const {
    data: contractRes,
    error: contractError,
    isLoading: contractLoading,
  } = useSWR<{ data: IContract[] }>(
    officeId ? `${URL_Contract}?officeId=${officeId}` : null,
    fetcher
  );

  const memoized = useMemo(() => {
    if (!userRes?.data || !deptRes?.data || !contractRes?.data || !officeId) {
      return {
        candidate: [],
        candidateLoading: userLoading || deptLoading || contractLoading,
        candidateError: userError || deptError || contractError,
      };
    }

    const users = userRes.data;
    const departments = deptRes.data;
    const contracts = contractRes.data;

    const usedHcIds = new Set<string>();
    departments.forEach((dep) => {
      if (dep.id !== departmentId) {
        if (dep.director?.id) usedHcIds.add(String(dep.director.id));
        if (dep.manager?.id) usedHcIds.add(String(dep.manager.id));
        if (dep.supervisor?.id) usedHcIds.add(String(dep.supervisor.id));
      }
    });

    // Ambil user yang punya kontrak aktif di office ini
    const activeContracts = contracts.filter(
      (c) => c.office.id === officeId && c.status === 'ACTIVE'
    );
    const activeUserIds = new Set(activeContracts.map((c) => String(c.user.id)));

    // Filter user yang eligible
    const availableUsers = users.filter(
      (u) => activeUserIds.has(String(u.id)) && !usedHcIds.has(String(u.id))
    );

    return {
      candidate: availableUsers,
      candidateLoading: userLoading || deptLoading || contractLoading,
      candidateError: userError || deptError || contractError,
    };
  }, [
    userRes,
    deptRes,
    contractRes,
    officeId,
    departmentId,
    userLoading,
    deptLoading,
    contractLoading,
    userError,
    deptError,
    contractError,
  ]);

  return memoized;
}

//-----------------------------------------OfficeAddress-----------------------------------
export function useGetOneOfficeAddress(officeId?: string) {
  const endpoint = officeId ? `${URL_Office_Address}?office_id=${officeId}` : URL_Office_Address;

  const { data, error, isLoading } = useSWR<{ data: IOfficeAddress[] }>(endpoint, fetcher);

  const officeAddress = useMemo(() => {
    // ambil alamat pertama atau null kalau kosong
    return data?.data?.[0] || null;
  }, [data]);

  return {
    officeAddress,
    officeAddressLoading: isLoading,
    officeAddressError: !!error,
  };
}

//createOfficeAddress
export async function createOfficeAddress(data: Partial<CreateOfficeAddressForm>) {
  if (!data.office_id) return false;
  try {
    const res = await axios.post(URL_Office_Address, data);
    const key = `${URL_Office_Address}?office_id=${data.office_id}`;

    await Promise.all([mutate(key), mutate(`${URL_Office_Address}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat office address:', error.response?.data || error.message);
    return false;
  }
}

//editOfficeAddress
export async function editOfficeAddress(
  id: string,
  data: Partial<EditOfficeAddressForm>,
  officeId?: string
) {
  try {
    const res = await axios.patch(`${URL_Office_Address}/${id}`, data);
    const key = officeId ? `${URL_Office_Address}?office_id=${officeId}` : URL_Office_Address;
    await Promise.all([mutate(key), mutate(`${URL_Office_Address}/${id}`)]);
    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit office: address', error.response?.data || error.message);
    return false;
  }
}

//-----------------------------Position------------------------------------------------------
export function useGetAllPosition(departmentId?: string) {
  const endpoint = departmentId ? `${URL_Position}?department_id=${departmentId}` : URL_Position;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IPosition[] }>(
    endpoint,
    fetcher,
    options
  );
  const memoized = useMemo(() => {
    return {
      position: (data?.data || []) as IPosition[],
      positionLoading: isLoading,
      positionIsValidating: isValidating,
      positionError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//useGetOnePosition
export function useGetOnePosition(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: IPosition }>(
    id ? `${URL_Position}/${id}` : null,
    fetcher
  );

  return {
    position: data?.data || null,
    positionLoading: isLoading,
    positionError: !!error,
  };
}

//countPositionByDepartment
export function usePositionCountByDepartment(departmentId?: string) {
  const endpoint = URL_Position;

  const { data, error, isLoading, isValidating } = useSWR<{
    data: {
      id: string;
      department?: {
        id: string;
      } | null;
    }[];
  }>(endpoint, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 10_000,
  });

  const positionCount = useMemo(() => {
    if (!departmentId || !data?.data) return 0;

    return data.data.filter((p) => p.department?.id === departmentId).length;
  }, [data, departmentId]);

  return {
    positionCount,
    positionLoading: isLoading || isValidating,
    positionError: !!error,
  };
}

//createPosition
export async function createPosition(data: Partial<CreatePositionForm>) {
  if (!data.department_id) return false;
  try {
    const res = await axios.post(URL_Position, data);
    const key = `${URL_Position}?department_id=${data.department_id}`;

    await Promise.all([mutate(key), mutate(`${URL_Position}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat Posisi: ', error.response?.data || error.message);
    return false;
  }
}

//editPosition
export async function editPosition(
  id: string,
  data: Partial<EditPositionForm>,
  departmentId?: string
) {
  try {
    const res = await axios.patch(`${URL_Position}/${id}`, data);

    const key = departmentId ? `${URL_Position}?department_id=${departmentId}` : URL_Position;
    await Promise.all([mutate(key), mutate(`${URL_Position}/${id}`)]);

    return { success: true, data: res.data };
  } catch (error: any) {
    const status = error?.response?.status;
    const message = error?.response?.data?.message;

    console.warn('editPosition error:', status, message);

    if (status === 409) {
      return {
        success: false,
        message: 'Gagal mengedit posisi: nama posisi sudah digunakan di departemen ini.',
      };
    }

    return {
      success: false,
      message: message || 'Terjadi kesalahan saat mengedit posisi.',
    };
  }
}

export async function deletePosition(id: string) {
  try {
    const res = await axios.delete(`${URL_Position}/${id}`);
    await Promise.all([
      mutate(`${URL_Position}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Position)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus posisi :', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus posisi.',
    };
  }
}

//-----------------------------PositionLevel------------------------------------------------------
//useGetAll
export type UseGetAllPositionLevelParams = BaseListParams;
export function useGetAllPositionLevels({
  page = 1,
  perPage = 10,
  search = '',
}: UseGetAllPositionLevelParams) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  });
  if (search) queryParams.append('search', search);

  const queryUrl = `${URL_Position_Level}?${queryParams.toString()}`;
  const { data, error, isLoading, mutate } = useSWR<ApiResponse<IPositionLevel[]>>(queryUrl, () =>
    fetcher(queryUrl)
  );

  return {
    positionLevel: data?.data || [],
    meta: data?.meta,
    positionLevelLoading: isLoading,
    positionLevelError: error,
    refreshPositionLevel: mutate,
  };
}
//
export function useGetAllPositionLevel(params?: string) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IPositionLevel[] }>(
    URL_Position_Level + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    return {
      positionLevel: (data?.data || []) as IPositionLevel[],
      positionLevelLoading: isLoading,
      positionLevelIsValidating: isValidating,
      positionLevelError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//createPosition
export async function CreatePositionLevel(data: Partial<CreatePositionLevelForm>) {
  try {
    const res = await axios.post(URL_Position_Level, data);
    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Position_Level));
    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat posisi:', error.response?.data || error.message);
    return false;
  }
}

//editPosition
export async function editPositionLevel(id: string, data: Partial<EditPositionLevel>) {
  try {
    const res = await axios.patch(`${URL_Position_Level}/${id}`, data);
    mutate(
      URL_Position_Level,
      (existing: any) => {
        if (!existing?.data) return { data: [res.data] };
        return {
          ...existing,
          data: existing.data.map((item: any) => (item.id === id ? { ...item, ...data } : item)),
        };
      },
      false
    );

    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Position_Level));
    return res.data;
  } catch (error) {
    console.error(error);
    return false;
  }
}

//deletePositionLevel
export async function deletePositionLevel(id: string) {
  try {
    const res = await axios.delete(`${URL_Position_Level}/${id}`);
    await Promise.all([
      mutate(`${URL_Position_Level}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Position_Level)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus posisi level:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus jadwal kerja.',
    };
  }
}

//-----------------------------Jobdesk------------------------------------------------------
export function useGetAllJobdesk(positionId?: string) {
  const endpoint = positionId ? `${URL_Jobdesk}?position_id=${positionId}` : URL_Jobdesk;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IJobdesk[] }>(
    endpoint,
    fetcher,
    options
  );
  const memoized = useMemo(() => {
    return {
      jobdesk: (data?.data || []) as IJobdesk[],
      jobdeskLoading: isLoading,
      jobdeskIsValidating: isValidating,
      jobdeskError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//createJobdesk
export async function createJobdesk(data: Partial<CreateJobdeskForm>) {
  try {
    const res = await axios.post(URL_Jobdesk, data);
    if (data.position_id) {
      await mutate(`${URL_Jobdesk}?position_id=${data.position_id}`);
    }

    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat jobdesk:', error.response?.data || error.message);
    return false;
  }
}

//editJobdesk
export async function editJobdesk(id: string, data: Partial<EditJobdesk>, positionId?: string) {
  try {
    const res = await axios.patch(`${URL_Jobdesk}/${id}`, data);

    const key = positionId ? `${URL_Jobdesk}?position_id=${positionId}` : URL_Jobdesk;

    // Refresh data detail dan list
    await Promise.all([mutate(key), mutate(`${URL_Jobdesk}/${id}`)]);

    return { success: true, data: res.data };
  } catch (error: any) {
    const status = error?.response?.status;
    const message = error?.response?.data?.message;

    console.warn('editJobdesk error:', status, message);

    return {
      success: false,
      message: message || 'Terjadi kesalahan saat mengedit jobdesk.',
    };
  }
}

//delete jobdesk
export async function deleteJobdesk(id: string) {
  try {
    const res = await axios.delete(`${URL_Jobdesk}/${id}`);
    await Promise.all([
      mutate(`${URL_Jobdesk}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Jobdesk)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus job deskripsi :', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus job deskripsi.',
    };
  }
}

//-----------------------------Work Schedule------------------------------------------------------
//useGetAllWorkScheduleNonParam
export function useGetAllWorkScheduleNonParam(params?: string) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IWorkSchedule[] }>(
    URL_Work_Schedule + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    return {
      workSchedule: (data?.data || []) as IWorkSchedule[],
      workScheduleLoading: isLoading,
      workScheduleIsValidating: isValidating,
      workScheduleError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}
//useGetAllParams
export type UseGetAllWorkScheduleParams = BaseListParams;
export function useGetAllWorkSchedule({
  page = 1,
  perPage = 10,
  search = '',
}: UseGetAllWorkScheduleParams) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  });
  if (search) queryParams.append('search', search);

  const queryUrl = `${URL_Work_Schedule}?${queryParams.toString()}`;
  const { data, error, isLoading, mutate } = useSWR<ApiResponse<IWorkSchedule[]>>(queryUrl, () =>
    fetcher(queryUrl)
  );

  return {
    workSchedules: data?.data || [],
    meta: data?.meta,
    workScheduleLoading: isLoading,
    workScheduleError: error,
    refreshWorkSchedules: mutate,
  };
}

//useGetOneWorkSchedule
export function useGetOneWorkSchedule(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: IWorkSchedule }>(
    id ? `${URL_Work_Schedule}/${id}` : null,
    fetcher
  );

  return {
    workSchedule: data?.data || null,
    workScheduleLoading: isLoading,
    workScheduleError: !!error,
  };
}
//createWorkSchedule
export async function createWorkSchedule(data: Partial<CreateWorkSchedule>) {
  try {
    const res = await axios.post(URL_Work_Schedule, data);

    // Refresh semua cache yang key-nya diawali URL_Work_Schedule
    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Work_Schedule));

    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat jadwal kerja:', error.response?.data || error.message);
    return false;
  }
}

//editWorkSchedule
export async function editWorkSchedule(id: string, data: Partial<EditWorkSchedule>) {
  try {
    const res = await axios.patch(`${URL_Work_Schedule}/${id}`, data);

    mutate(
      URL_Work_Schedule,
      (existing: any) => {
        if (!existing?.data) return { data: [res.data] };
        return {
          ...existing,
          data: existing.data.map((item: any) => (item.id === id ? { ...item, ...data } : item)),
        };
      },
      false
    );

    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Work_Schedule));

    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit jadwal kerja:', error.response?.data || error.message);
    return false;
  }
}
//deleteWorkSchedule
export async function deleteWorkSchedule(id: string) {
  try {
    const res = await axios.delete(`${URL_Work_Schedule}/${id}`);
    await Promise.all([
      mutate(`${URL_Work_Schedule}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Work_Schedule)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus jadwal kerja:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus jadwal kerja.',
    };
  }
}

//-----------------------------Work Schedule Day------------------------------------------------------
// export function useGetOneWorkScheduleDay(workScheduleId?: string) {
//   const endpoint = workScheduleId
//     ? `${URL_Work_Schedule_Day}?work_schedule_id=${workScheduleId}`
//     : URL_Work_Schedule_Day;

//   const { data, error, isLoading } = useSWR<{ data: IWorkScheduleDay[] }>(
//     endpoint,
//     fetcher
//   );

//   const workScheduleDay = useMemo(() => {
//     return data?.data?.[0] || null;
//   }, [data]);

//   return {
//     workScheduleDay,
//     workScheduleDayLoading: isLoading,
//     workScheduleDayError: !!error,
//   };
// }

//all
export function useGetAllWorkScheduleDay(workScheduleId?: string) {
  const endpoint = workScheduleId
    ? `${URL_Work_Schedule_Day}?work_schedule_id=${workScheduleId}`
    : URL_Work_Schedule_Day;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IWorkScheduleDay[] }>(
    endpoint,
    fetcher,
    options
  );
  const memoized = useMemo(() => {
    const filteredData = workScheduleId
      ? (data?.data || []).filter((day) => day.work_schedule?.id === workScheduleId)
      : data?.data || [];

    return {
      workScheduleDay: filteredData as IWorkScheduleDay[],
      workScheduleDayLoading: isLoading,
      workScheduleDayIsValidating: isValidating,
      workScheduleDayError: error,
    };
  }, [data, isLoading, isValidating, error, workScheduleId]);

  return memoized;
}

//createWorkScheduleDay
export async function createWorkScheduleDay(data: Partial<CreateWorkScheduleDay>) {
  try {
    const res = await axios.post(URL_Work_Schedule_Day, data);

    if (data.work_schedules_id) {
      const endpoint = `${URL_Work_Schedule_Day}?work_schedule_id=${data.work_schedules_id}`;
      mutate(
        endpoint,
        (currentData: { data: CreateWorkScheduleDay[] } | undefined) => ({
          data: [...(currentData?.data || []), res.data],
        }),
        false
      );
    }

    return { success: true, data: res.data };
  } catch (error: any) {
    const message =
      typeof error.response?.data === 'string'
        ? error.response.data
        : error.response?.data?.message || error.message;

    return { success: false, message };
  }
}

//editWorkScheduleDay
export async function editWorkScheduleDay(
  id: string,
  data: Partial<EditWorkScheduleDay>,
  workScheduleId?: string
) {
  try {
    // PATCH ke server
    const res = await axios.patch(`${URL_Work_Schedule_Day}/${id}`, data);

    // Tentukan key SWR untuk list
    const key = workScheduleId
      ? `${URL_Work_Schedule_Day}?work_schedule_id=${workScheduleId}`
      : URL_Work_Schedule_Day;

    await Promise.all([
      mutate(key), // refresh list
      mutate(`${URL_Work_Schedule_Day}/${id}`), // refresh detail item
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat edit jam kerja:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat mengedit jam kerja',
    };
  }
}

//deleteScheduleDay
export async function deleteWorkScheduleDay(id: string, workScheduleId?: string) {
  try {
    await axios.delete(`${URL_Work_Schedule_Day}/${id}`);
    const key = workScheduleId
      ? `${URL_Work_Schedule_Day}?work_schedule_id=${workScheduleId}`
      : URL_Work_Schedule_Day;
    mutate(
      key,
      (currentData: { data: IWorkScheduleDay[] } | undefined) => {
        if (!currentData?.data) return { data: [] };
        return {
          data: currentData.data.filter((item) => item.id !== id),
        };
      },
      false
    );
    mutate(`${URL_Work_Schedule_Day}/${id}`, null, false);
    await mutate(key);

    return { success: true };
  } catch (error: any) {
    console.error('Error saat menghapus WorkScheduleDay:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Gagal menghapus jadwal kerja',
    };
  }
}

//-----------------------------Holiday------------------------------------------------------
//useGetAllHoliday
export type UseGetAllHolidayParams = BaseListParams;
export function useGetAllHoliday({ page = 1, perPage = 10, search = '' }: UseGetAllHolidayParams) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  });
  if (search) queryParams.append('search', search);

  const queryUrl = `${URL_Holiday}?${queryParams.toString()}`;
  const { data, error, isLoading, mutate } = useSWR<ApiResponse<IHoliday[]>>(queryUrl, () =>
    fetcher(queryUrl)
  );

  return {
    holiday: data?.data || [],
    meta: data?.meta,
    holidayLoading: isLoading,
    holidayError: error,
    refreshWorkSchedules: mutate,
  };
}

//useGetOneHoliday
export function useGetOneHoliday(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: IHoliday }>(
    id ? `${URL_Holiday}/${id}` : null,
    fetcher
  );

  return {
    holiday: data?.data || null,
    holidayLoading: isLoading,
    holidayError: !!error,
  };
}
//createHoliday
export async function createHoliday(data: Partial<CreateHoliday>) {
  try {
    const res = await axios.post(URL_Holiday, data);
    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Holiday));

    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat hari libur:', error.response?.data || error.message);
    return false;
  }
}

//editWorkSchedule
export async function editHoliday(id: string, data: Partial<EditHoliday>) {
  try {
    const res = await axios.patch(`${URL_Holiday}/${id}`, data);

    mutate(
      URL_Work_Schedule,
      (existing: any) => {
        if (!existing?.data) return { data: [res.data] };
        return {
          ...existing,
          data: existing.data.map((item: any) => (item.id === id ? { ...item, ...data } : item)),
        };
      },
      false
    );

    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Holiday));

    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit hari libur:', error.response?.data || error.message);
    return false;
  }
}
//deleteWorkSchedule
export async function deleteHoliday(id: string) {
  try {
    const res = await axios.delete(`${URL_Holiday}/${id}`);
    await Promise.all([
      mutate(`${URL_Holiday}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Holiday)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus hari libur:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus hari libur .',
    };
  }
}
