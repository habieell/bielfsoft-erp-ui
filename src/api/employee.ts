import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

// utils
import axios, { fetcher, endpoints } from '@/utils/axios';
import { uploadToPublicBucket } from './upload';
// types
import {
  EmployeeEditBasicForm,
  ICreateUserForm,
  IUser,
  ICreateAddress,
  IUpdateAddress,
  IContact,
  ICreateContact,
  IUpdateContact,
  IEducation,
  ICreateEducation,
  IUpdateEducation,
  IFamily,
  ICreateFamily,
  IUpdateFamily,
  IDocument,
  ICreateDocument,
  IUpdateDocument,
  IStatus,
  ICreateStatus,
  IUpdateStatus,
} from '@/types/employee';
import { IAddress } from '@/types/employee';
import { parseApiDateTime, fmtLocalDateLongID } from '@/utils/datetime';
import { differenceInCalendarDays } from 'date-fns';

// ----------------------------------------------------------------------
interface Meta {
  page: number;
  perPage: number;
  total: number;
  total_pages: number;
  sort?: string;
  dir?: string;
  search?: string;
  fromCache?: boolean;
  companyId?: string;
  officeId?: string;
}

interface UseGetAllUsersParams {
  page?: number;
  perPage?: number;
  search?: string;
  companyId?: string;
  officeId?: string;
  departmentId?: string;
  positionId?: string;
}

interface ApiResponse {
  data: IUser[];
  meta?: Meta;
  code?: number;
  status?: string;
  message?: string;
}
const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

const ME_OPTIONS = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  dedupingInterval: 60_000,
};

const URL_Users = endpoints.user.users;
const URL_Contacts = endpoints.user.contacts;
const URL_Address = endpoints.user.adresses;
const URL_Education = endpoints.user.educations;
const URL_Family = endpoints.user.family;
const URL_Document = endpoints.user.document;
const URL_Status = endpoints.user.status;

const URL_UsersMe = endpoints.user.me;
const URL_USERS_BY_EMPLOYEE = endpoints.user.byemployee;

const URL_Users_Auth = endpoints.auth.changeStatus;

//=====================================================================

// ----------------------------------------------------------------------

const qs = (obj: Record<string, string | number | boolean | undefined | null>) => {
  const u = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') u.set(k, String(v));
  });
  const s = u.toString();
  return s ? `?${s}` : '';
};

type ApiList<T> = {
  data: T[];
  meta?: any;
  code?: number;
  status?: string;
  message?: string;
};

const firstOrNull = <T>(x: any): T | null => {
  if (!x) return null;
  if (Array.isArray(x?.data)) return (x.data[0] ?? null) as T | null;
  if (Array.isArray(x?.items)) return (x.items[0] ?? null) as T | null;
  if (Array.isArray(x)) return (x[0] ?? null) as T | null;
  return (x?.data ?? x ?? null) as T | null;
};

const fetchRaw = <T = any>(url: string) => fetcher(url) as Promise<T>;
const fetchData = <T = any>(url: string) =>
  fetcher(url).then((b: any) => (b && typeof b === 'object' && 'data' in b ? b.data : b) as T);

function normalizeUser(u: any): IUser | null {
  if (!u || typeof u !== 'object') return u ?? null;

  // BE kirim contacts & status → FE pakai contact & statuses
  const contact = u.contact ?? u.contacts ?? null;
  const statuses = u.statuses ?? u.status ?? null;

  // Jaga-jaga: array nullable → jadi []
  const addresses = Array.isArray(u.addresses) ? u.addresses : [];
  const educations = Array.isArray(u.educations) ? u.educations : [];
  const documents = Array.isArray(u.documents) ? u.documents : [];
  const families = Array.isArray(u.families) ? u.families : [];
  const contracts = Array.isArray(u.contracts) ? u.contracts : [];

  // Convenience: sisipkan attendance_mode dari position bila ada
  const attendance_mode =
    u.attendance_mode ??
    u.attendanceMode ??
    u?.position?.attendance_mode ??
    u?.position?.attendanceMode ??
    undefined;

  const normalized: any = {
    ...u,
    contact,
    statuses,
    addresses,
    educations,
    documents,
    families,
    contracts,
  };

  if (attendance_mode && !normalized.attendance_mode) {
    normalized.attendance_mode = attendance_mode;
  }

  return normalized as IUser;
}

const fetchMeNormalized = async (url: string): Promise<IUser | null> => {
  const raw = await fetchData<IUser | null>(url);
  return raw ? normalizeUser(raw) : null;
};

/* ───────────────────────── non-hook ───────────────────────── */

export async function getMe(): Promise<IUser | null> {
  try {
    const res = await axios.get(endpoints.user.me);
    const raw = (res.data?.data ?? res.data ?? null) as any;
    return normalizeUser(raw);
  } catch {
    return null;
  }
}

export async function getUserById(id: string): Promise<IUser | null> {
  try {
    const res = await axios.get(`${URL_Users}/${id}`);
    const raw = (res.data?.data ?? res.data ?? null) as any;
    return normalizeUser(raw);
  } catch {
    return null;
  }
}

export async function getUserByEmployeeId(employeeId: string): Promise<IUser | null> {
  try {
    const params = new URLSearchParams({
      employee_id: employeeId,
      per_page: '1',
    });

    const res = await axios.get(`${URL_USERS_BY_EMPLOYEE}?${params.toString()}`);
    const raw = (res.data?.data ?? res.data ?? null) as any;

    const first = Array.isArray(raw) ? raw[0] : Array.isArray(raw?.data) ? raw.data[0] : raw;

    return normalizeUser(first);
  } catch {
    return null;
  }
}

export function useGetUserByEmployeeId(employeeId?: string) {
  const url = employeeId
    ? `${URL_USERS_BY_EMPLOYEE}?employee_id=${encodeURIComponent(employeeId)}&per_page=1`
    : null;

  const { data, error, isLoading } = useSWR<IUser | null>(
    url,
    async (u: string) => {
      const raw = await fetchRaw<any>(u);
      const first = Array.isArray(raw?.data)
        ? raw.data[0]
        : Array.isArray(raw)
          ? raw[0]
          : (raw?.data ?? raw ?? null);

      return first ? normalizeUser(first) : null;
    },
    { revalidateOnFocus: false }
  );

  return {
    user: (data ?? null) as IUser | null,
    userLoading: !!employeeId && isLoading,
    userError: !!error && (error as any)?.status !== 404,
  };
}

export function useGetMe(enabled = true) {
  const url = enabled ? URL_UsersMe : null;
  const { data, error, isLoading } = useSWR<IUser | null>(url, fetchMeNormalized, ME_OPTIONS);

  return {
    me: (data ?? null) as IUser | null,
    meLoading: !!enabled && isLoading,
    meError: !!error && (error as any)?.status !== 404,
  };
}

export function useGetUserById(id?: string) {
  const url = id ? `${URL_Users}/${id}` : null;
  const { data, error, isLoading } = useSWR<IUser | null>(
    url,
    async (u: string) => {
      const raw = await fetchData<IUser | null>(u);
      return raw ? normalizeUser(raw) : null;
    },
    { revalidateOnFocus: false }
  );
  return {
    user: (data ?? null) as IUser | null,
    userLoading: !!id && isLoading,
    userError: !!error && (error as any)?.status !== 404,
  };
}

export function useGetUserMine(authId?: string, email?: string) {
  const key = ['useGetUserMine.v3', authId ?? '', email ?? ''];

  const { data, error, isLoading } = useSWR<IUser | null>(
    key,
    async () => {
      // 1) /me
      try {
        const me = await fetchData<IUser>(endpoints.user.me);
        if (me) return normalizeUser(me);
      } catch {
        // ignore
      }

      // 2) auth_id
      if (authId) {
        try {
          const byAuth = await fetchRaw<ApiList<IUser>>(
            `${URL_Users}${qs({ auth_id: authId, per_page: 1 })}`
          );
          const hit = firstOrNull<IUser>(byAuth);
          if (hit) return normalizeUser(hit);
        } catch {}
      }

      // 3) email
      if (email) {
        try {
          const bySearchEmail = await fetchRaw<ApiList<IUser>>(
            `${URL_Users}${qs({ search: email, per_page: 1 })}`
          );
          const hit = firstOrNull<IUser>(bySearchEmail);
          if (hit) return normalizeUser(hit);
        } catch {}
        try {
          const byQEmail = await fetchRaw<ApiList<IUser>>(
            `${URL_Users}${qs({ q: email, per_page: 1 })}`
          );
          const hit = firstOrNull<IUser>(byQEmail);
          if (hit) return normalizeUser(hit);
        } catch {}
      }

      // 4) fallback id as search/q
      if (authId) {
        try {
          const bySearchId = await fetchRaw<ApiList<IUser>>(
            `${URL_Users}${qs({ search: authId, per_page: 1 })}`
          );
          const hit = firstOrNull<IUser>(bySearchId);
          if (hit) return normalizeUser(hit);
        } catch {}
        try {
          const byQId = await fetchRaw<ApiList<IUser>>(
            `${URL_Users}${qs({ q: authId, per_page: 1 })}`
          );
          const hit = firstOrNull<IUser>(byQId);
          if (hit) return normalizeUser(hit);
        } catch {}
      }

      return null;
    },
    { revalidateOnFocus: false, dedupingInterval: 10_000 }
  );

  return {
    user: (data ?? null) as IUser | null,
    userLoading: isLoading,
    userError: !!error && (error as any)?.status !== 404,
  };
}

/** Smart lookup serbaguna untuk UI admin/HR. */
export function useGetUserSmart() {
  // langsung panggil /me
  const { data, error, isLoading } = useSWR<IUser | null>(
    URL_UsersMe,
    fetchMeNormalized,
    ME_OPTIONS
  );

  return {
    user: data ?? null,
    userLoading: isLoading,
    userError: !!error && (error as any)?.status !== 404,
  };
}

/** Cadangan super-aman; coba /me dulu lalu trik attendance. */
export function useMyProfileFallback(authId?: string, email?: string) {
  const key = authId || email ? ['me-fallback.v2', authId ?? '', email ?? ''] : null;

  const { data, error, isLoading } = useSWR<IUser | null>(
    key,
    async () => {
      try {
        const me = await fetchData<IUser>(endpoints.user.me);
        if (me) return normalizeUser(me);
      } catch {}

      if (authId) {
        try {
          const byAuth = await fetchRaw<ApiList<IUser>>(
            `${URL_Users}${qs({ auth_id: authId, per_page: 1 })}`
          );
          const hit = firstOrNull<IUser>(byAuth);
          if (hit) return normalizeUser(hit);
        } catch {}
        // via attendance (ambil embedded user)
        try {
          const res: any = await fetchRaw<any>(
            `${endpoints.attendance.list}${qs({
              page: 1,
              per_page: 1,
              user_id: authId,
            })}`
          );
          const list = Array.isArray(res?.data) ? res.data : [];
          const u = list[0]?.user ?? null;
          return u ? normalizeUser(u) : null;
        } catch {}
      }
      return null;
    },
    { revalidateOnFocus: false, dedupingInterval: 15_000 }
  );

  return {
    me: (data ?? null) as IUser | null,
    meLoading: !!key && isLoading,
    meError: !!error && (error as any)?.status !== 404,
  };
}

/**
 * Fetches user list data with SWR.
 */
//employeeDataMaster
export function useGetAllUsersPrimary({
  page = 1,
  perPage = 10,
  search = '',
  companyId,
  officeId,
  departmentId,
  positionId,
}: UseGetAllUsersParams) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  });

  if (search) queryParams.append('search', search);
  if (companyId) queryParams.append('company_id', companyId);
  if (officeId) queryParams.append('office_id', officeId);
  if (departmentId) queryParams.append('department_id', departmentId);
  if (positionId) queryParams.append('position_id', positionId);

  const queryUrl = `${URL_Users}?${queryParams.toString()}`;
  const queryKey = [
    URL_Users,
    page,
    perPage,
    search,
    companyId,
    officeId,
    departmentId,
    positionId,
  ];

  const {
    data,
    error,
    isLoading,
    isValidating,
    mutate: mutateUsers,
  } = useSWR<ApiResponse>(queryKey, () => fetcher(queryUrl), {
    revalidateOnFocus: false,
    dedupingInterval: 10_000,
  });

  return useMemo(() => {
    return {
      users: (data?.data || []) as IUser[],
      meta: data?.meta as Meta,
      usersLoading: isLoading,
      usersIsValidating: isValidating,
      usersError: error,
      refreshUsers: mutateUsers,
    };
  }, [data, isLoading, isValidating, error, mutateUsers]);
}

export function useGetAllUsersMin(params?: string) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IUser[] }>(
    URL_Users + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const nonAdminUsers = (data?.data || []).filter((user) => user.auth.role !== 'ADMIN');

    return {
      user: nonAdminUsers as IUser[],
      userLoading: isLoading,
      userIsValidating: isValidating,
      userError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

export function useGetOneUser(userId?: string) {
  const endpoint = userId ? `${URL_Users}/${encodeURIComponent(userId)}` : null;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IUser }>(endpoint, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 10_000,
  });

  const user = useMemo(() => {
    return normalizeUser(data?.data ?? null);
  }, [data]);

  return {
    user,
    userLoading: !!userId && (isLoading || isValidating),
    userError: !!error,
  };
}

export function useGetAllUsers(page = 1, perPage = 10, search = '', enabled = true) {
  const key = enabled ? [URL_Users, page, perPage, search] : null;

  const { data, error, isLoading, isValidating } = useSWR<ApiList<IUser>>(
    key,
    () =>
      fetchRaw<ApiList<IUser>>(
        `${URL_Users}${qs({
          page,
          per_page: perPage,
          search: search || undefined,
          q: search || undefined,
        })}`
      ),
    { revalidateOnFocus: false, dedupingInterval: 10_000 }
  );

  return useMemo(
    () => ({
      users: ((data?.data ?? []) as any[]).map(normalizeUser).filter(Boolean) as IUser[],
      meta: data?.meta,
      usersLoading: !!enabled && isLoading,
      usersIsValidating: !!enabled && isValidating,
      usersError: !!enabled && error,
    }),
    [data, isLoading, isValidating, error, enabled]
  );
}

export function useGetUserOneByNip(nip?: string) {
  const shouldFetch = Boolean(nip);

  const { data, error, isLoading } = useSWR<{ data: IUser[] }>(
    shouldFetch ? URL_USERS_BY_EMPLOYEE : null,
    fetcher
  );

  const user = useMemo(() => {
    if (!data?.data || !nip) return null;
    return data.data.find((u) => u.nip === nip) || null;
  }, [data, nip]);

  return {
    user,
    userLoading: isLoading,
    userError: !!error,
  };
}

export async function createUsers(data: Partial<ICreateUserForm> & { photoFile?: File | null }) {
  try {
    let photoUrl: string | undefined;

    if (data.photoFile) {
      photoUrl = await uploadToPublicBucket(data.photoFile, 'users/photo');
    }

    const payload = {
      ...data,
      photo_url: photoUrl,
    };

    const res = await axios.post(URL_Users, payload);

    await mutate(URL_Users);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

export async function UpdateUser(
  id: string,
  data: Partial<EmployeeEditBasicForm> & { photoFile?: File | null }
) {
  try {
    let photoUrl: string | undefined;

    if (data.photoFile) {
      photoUrl = await uploadToPublicBucket(data.photoFile, 'users/photo');
    }

    const payload = {
      ...data,
      ...(photoUrl && { photo_url: photoUrl }),
    };

    delete (payload as any).photoFile;

    const res = await axios.patch(`${URL_Users}/${id}`, payload);

    await Promise.all([mutate(URL_Users), mutate(`${URL_Users}/${id}`), mutate(URL_UsersMe)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

export async function UpdateMe(
  id: string,
  data: Partial<EmployeeEditBasicForm> & { photoFile?: File | null }
) {
  try {
    let photoUrl: string | undefined;

    if (data.photoFile) {
      photoUrl = await uploadToPublicBucket(data.photoFile, 'users/photo');
    }

    const payload = {
      ...data,
      ...(photoUrl && { photo_url: photoUrl }),
    };

    delete (payload as any).photoFile;

    if (photoUrl) {
      await mutate<IUser | null>(
        URL_UsersMe,
        (currentData?: IUser | null) => {
          if (!currentData) return currentData ?? null;

          return {
            ...currentData,
            photo_url: photoUrl,
          };
        },
        false
      );
    }

    const res = await axios.patch(`${URL_Users}/me`, payload);

    await Promise.all([mutate(URL_UsersMe), mutate(`${URL_Users}/${id}`), mutate(URL_Users)]);

    return res.data;
  } catch (error: any) {
    await Promise.all([mutate(URL_UsersMe), mutate(`${URL_Users}/${id}`), mutate(URL_Users)]);
    throw error;
  }
}

export async function deleteUser(id: string) {
  try {
    const res = await axios.delete(`${URL_Users}/${id}`);
    await Promise.all([
      mutate(`${URL_Users}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Users)),
    ]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

export function useEmployeeCountByOffice(officeId?: string) {
  const endpoint = officeId ? `${URL_Users}?office_id=${officeId}` : null;

  const { data, error, isLoading, isValidating } = useSWR<{ data: any[] }>(endpoint, fetcher, {
    ...options,
    revalidateOnFocus: false,
    dedupingInterval: 10000,
  });

  return useMemo(
    () => ({
      employeeCount: data?.data?.length ?? 0,
      employeeLoading: isLoading || isValidating,
      employeeError: error,
    }),
    [data, isLoading, isValidating, error]
  );
}

export function useGetUserMe() {
  const { data, error, isLoading } = useSWR<IUser | null>(
    URL_UsersMe,
    fetchMeNormalized,
    ME_OPTIONS
  );

  return {
    user: data ?? null,
    userLoading: isLoading,
    userError: !!error && (error as any)?.status !== 404,
  };
}

//-----------------------------------------Address----------------------------------
export function useGetOneAddress(userId?: string) {
  const endpoint = userId ? `${URL_Address}?user_id=${userId}` : URL_Address;

  const { data, error, isLoading } = useSWR<{ data: IAddress[] }>(endpoint, fetcher);

  const address = useMemo(() => {
    return data?.data?.[0] || null;
  }, [data]);

  return {
    address,
    addressLoading: isLoading,
    addressError: !!error,
  };
}

//createOfficeAddress
export async function createAddress(data: Partial<ICreateAddress>) {
  if (!data.user_id) return false;
  try {
    const res = await axios.post(URL_Address, data);
    const key = `${URL_Address}?user_id=${data.user_id}`;

    await Promise.all([mutate(key), await mutate(`${URL_Address}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//editOfficeAddress
export async function editAddress(id: string, data: Partial<IUpdateAddress>, userId?: string) {
  try {
    const res = await axios.patch(`${URL_Address}/${id}`, data);
    const key = userId ? `${URL_Address}?user_id=${userId}` : URL_Address;
    await Promise.all([mutate(key), await mutate(`${URL_Address}/${id}`)]);
    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//-----------------------------------------Contact----------------------------------
export function useGetOneContact(userId?: string) {
  const endpoint = userId ? `${URL_Contacts}?user_id=${userId}` : URL_Contacts;

  const { data, error, isLoading } = useSWR<{ data: IContact[] }>(endpoint, fetcher);

  const contact = useMemo(() => {
    return data?.data?.[0] || null;
  }, [data]);

  return {
    contact,
    contactLoading: isLoading,
    contactError: !!error,
  };
}

//createContact
export async function createContact(data: Partial<ICreateContact>) {
  if (!data.user_id) return false;
  try {
    const res = await axios.post(URL_Contacts, data);
    const key = `${URL_Contacts}?user_id=${data.user_id}`;

    await Promise.all([mutate(key), await mutate(`${URL_Contacts}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//editContact
export async function editContact(id: string, data: Partial<IUpdateContact>, userId?: string) {
  try {
    const res = await axios.patch(`${URL_Contacts}/${id}`, data);
    const key = userId ? `${URL_Address}?user_id=${userId}` : URL_Contacts;
    await Promise.all([mutate(key), await mutate(`${URL_Contacts}/${id}`)]);
    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//-----------------------------------------Education----------------------------------
export function useGetAllEducation(userId?: string) {
  const endpoint = userId ? `${URL_Education}?user_id=${userId}` : URL_Education;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IEducation[] }>(
    endpoint,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const educationList = (data?.data || []) as IEducation[];
    return {
      education: educationList,
      educationLoading: isLoading,
      educationIsValidating: isValidating,
      educationError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//createEducation
export async function createEducation(data: Partial<ICreateEducation>) {
  if (!data.user_id) return false;
  try {
    const res = await axios.post(URL_Education, data);
    const key = `${URL_Education}?user_id=${data.user_id}`;

    await Promise.all([mutate(key), await mutate(`${URL_Education}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//editEducation
export async function editEducation(id: string, data: Partial<IUpdateEducation>, userId?: string) {
  try {
    const res = await axios.patch(`${URL_Education}/${id}`, data);
    const key = userId ? `${URL_Education}?user_id=${userId}` : URL_Education;
    await Promise.all([mutate(key), await mutate(`${URL_Education}/${id}`)]);
    return res.data;
  } catch (error: any) {
    throw error;
  }
}
//deleteEducation
export async function deleteEducation(id: string) {
  try {
    const res = await axios.delete(`${URL_Education}/${id}`);
    await Promise.all([
      mutate(`${URL_Education}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Education)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus pendidikan:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus pendidikan.',
    };
  }
}

//-----------------------------------------Family----------------------------------
export function useGetAllFamily(userId?: string) {
  const endpoint = userId ? `${URL_Family}?user_id=${userId}` : URL_Family;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IFamily[] }>(
    endpoint,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const educationList = (data?.data || []) as IFamily[];
    return {
      family: educationList,
      familyLoading: isLoading,
      familyIsValidating: isValidating,
      familyError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//createEducation
export async function createFamily(data: Partial<ICreateFamily>) {
  if (!data.user_id) return false;
  try {
    const res = await axios.post(URL_Family, data);
    const key = `${URL_Family}?user_id=${data.user_id}`;

    await Promise.all([mutate(key), await mutate(`${URL_Family}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//editEducation
export async function editFamily(id: string, data: Partial<IUpdateFamily>, userId?: string) {
  try {
    const res = await axios.patch(`${URL_Family}/${id}`, data);
    const key = userId ? `${URL_Family}?user_id=${userId}` : URL_Family;
    await Promise.all([mutate(key), await mutate(`${URL_Family}/${id}`)]);
    return res.data;
  } catch (error: any) {
    throw error;
  }
}
//deleteEducation
export async function deleteFamily(id: string) {
  try {
    const res = await axios.delete(`${URL_Family}/${id}`);
    await Promise.all([
      mutate(`${URL_Family}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Family)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus keluarga:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus keluarga.',
    };
  }
}

//-----------------------------------------Document----------------------------------
export function useGetAllDocument(userId?: string) {
  const endpoint = userId ? `${URL_Document}?user_id=${userId}` : URL_Document;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IDocument[] }>(
    endpoint,
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const educationList = (data?.data || []) as IDocument[];
    return {
      document: educationList,
      documentLoading: isLoading,
      documentIsValidating: isValidating,
      documentError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//createDocumen
export async function createDocument(data: Partial<ICreateDocument> & { file?: File | null }) {
  if (!data.user_id) return false;

  try {
    let fileUrl: string | undefined;

    if (data.file) {
      fileUrl = await uploadToPublicBucket(data.file, 'users/document');
    }
    const payload = {
      ...data,
      file_url: fileUrl,
    };

    const res = await axios.post(URL_Document, payload);
    await mutate(`${URL_Document}?user_id=${data.user_id}`);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//editDocument
export async function editDocument(
  id: string,
  data: Partial<IUpdateDocument> & { file?: File | null },
  userId?: string
) {
  try {
    let fileUrl: string | undefined;
    if (data.file) {
      fileUrl = await uploadToPublicBucket(data.file, 'users/document');
    }

    const payload = {
      ...data,
      ...(fileUrl && { file_url: fileUrl }),
    };
    delete (payload as any).file;
    const res = await axios.patch(`${URL_Document}/${id}`, payload);
    const key = userId ? `${URL_Document}?user_id=${userId}` : URL_Document;

    await Promise.all([mutate(key), mutate(`${URL_Document}/${id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//deleteDocuemnt
export async function deleteDocument(id: string) {
  try {
    const res = await axios.delete(`${URL_Document}/${id}`);
    await Promise.all([
      mutate(`${URL_Document}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Document)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus dokumen:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus dokumen.',
    };
  }
}

//-----------------------------------------Status----------------------------------
export function useGetOneStatus(userId?: string) {
  const endpoint = userId ? `${URL_Status}?user_id=${userId}` : URL_Status;

  const { data, error, isLoading } = useSWR<{ data: IStatus[] }>(endpoint, fetcher);

  const status = useMemo(() => {
    return data?.data?.[0] || null;
  }, [data]);

  return {
    status,
    statusLoading: isLoading,
    statusError: !!error,
  };
}

//createEducation
export async function createStatus(data: Partial<ICreateStatus>) {
  if (!data.user_id) return false;
  try {
    const res = await axios.post(URL_Status, data);
    const key = `${URL_Status}?user_id=${data.user_id}`;

    await Promise.all([mutate(key), await mutate(`${URL_Status}/${res.data.id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//editEducation
export async function editStatus(id: string, data: Partial<IUpdateStatus>, userId?: string) {
  try {
    const res = await axios.patch(`${URL_Status}/${id}`, data);
    const key = userId ? `${URL_Status}?user_id=${userId}` : URL_Status;
    await Promise.all([mutate(key), await mutate(`${URL_Status}/${id}`)]);
    return res.data;
  } catch (error: any) {
    throw error;
  }
}
//deleteEducation
export async function deleteStatus(id: string) {
  try {
    const res = await axios.delete(`${URL_Status}/${id}`);
    await Promise.all([
      mutate(`${URL_Status}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Status)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus status:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus status.',
    };
  }
}

//-----------------------------------------Excel----------------------------------
export type CreateUserByExcelPayload = {
  user: ICreateUserForm;
  status?: Omit<ICreateStatus, 'user_id'>;
  contact?: Omit<ICreateContact, 'user_id'>;
  address?: Omit<ICreateAddress, 'user_id'>;
};

export async function createUserByExcel(payload: CreateUserByExcelPayload) {
  try {
    /* ================= CREATE USER ================= */
    const userRes = await axios.post(URL_Users, payload.user);
    const userId = userRes?.data?.data?.id;

    if (!userId) {
      throw new Error('User ID tidak ditemukan dari response create user');
    }

    // /* ================= CREATE STATUS ================= */
    // if (payload.status) {
    //   await axios.post(URL_Status, {
    //     ...payload.status,
    //     user_id: userId,
    //   });
    // }

    /* ================= CREATE CONTACT ================= */
    if (payload.contact) {
      await axios.post(URL_Contacts, {
        ...payload.contact,
        user_id: userId,
      });
    }

    /* ================= CREATE ADDRESS ================= */
    if (payload.address) {
      await axios.post(URL_Address, {
        ...payload.address,
        user_id: userId,
      });
    }

    return {
      success: true,
      user_id: userId,
      user: userRes.data,
    };
  } catch (error: any) {
    console.error('Import Excel: gagal create user', error.response?.data || error.message);

    throw error;
  }
}

//-----------------------------------------Drivers----------------------------------

export function useGetDriversForBusinessTrip(enabled = true) {
  const key = enabled ? ['business-trip-drivers', 'Operations', 'Driver'] : null;

  const { data, error, isLoading, isValidating } = useSWR<ApiList<IUser>>(
    key,
    () =>
      fetchRaw<ApiList<IUser>>(
        `${URL_Users}${qs({
          department_name: 'Operations',
          position_name: 'Driver',
          per_page: 50,
        })}`
      ),
    {
      revalidateOnFocus: false,
      dedupingInterval: 10_000,
    }
  );

  const drivers = useMemo(
    () => ((data?.data ?? []) as any[]).map(normalizeUser).filter(Boolean) as IUser[],
    [data]
  );

  return {
    drivers,
    driversLoading: !!enabled && isLoading,
    driversIsValidating: !!enabled && isValidating,
    driversError: !!enabled && error,
  };
}

export async function changeStatus(authId: string, isActive: boolean) {
  try {
    // 1. Optimistic update: langsung ubah cache list user
    mutate(
      URL_Users,
      (currentData: any) => {
        if (!currentData) return currentData;
        return {
          ...currentData,
          data: currentData.data.map((u: any) =>
            u.auth.id === authId ? { ...u, auth: { ...u.auth, is_active: isActive } } : u
          ),
        };
      },
      false
    ); // false = jangan refetch dari server

    // 2. Patch ke backend
    const res = await axios.patch(`${URL_Users_Auth}/${authId}/active`, {
      is_active: isActive,
    });

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

// //====================================================================================
export function useGetUpcomingBirthdays(params?: string, options?: any) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IUser[] }>(
    URL_Users + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const now = new Date();

    // Filter non-admin dan non-HR & non-FINANCE, dan harus punya birth_date
    const validUsers = (data?.data || []).filter(
      (u) => !['ADMIN', 'HR', 'FINANCE'].includes(u.auth.role) && u.birth_date
    );

    const upcoming = validUsers
      .map((u) => {
        const bDate = parseApiDateTime(u.birth_date!);
        if (!bDate) return null;

        // bikin tanggal ulang tahun tahun ini
        let nextBday = new Date(now.getFullYear(), bDate.getMonth(), bDate.getDate());
        if (nextBday < now) {
          nextBday = new Date(now.getFullYear() + 1, bDate.getMonth(), bDate.getDate());
        }

        return {
          ...u,
          nextBirthday: nextBday,
          daysLeft: differenceInCalendarDays(nextBday, now),
          nextBirthdayStr: fmtLocalDateLongID(nextBday.toISOString()),
        };
      })
      .filter((u) => u !== null && (u as any).daysLeft <= 30) // ambil yang 30 hari ke depan
      .sort((a, b) => a!.daysLeft - b!.daysLeft)
      .slice(0, 10) as Array<
      IUser & { nextBirthday: Date; daysLeft: number; nextBirthdayStr: string }
    >;

    return {
      upcomingBirthdays: upcoming,
      upcomingBirthdaysLoading: isLoading,
      upcomingBirthdaysError: error,
      isValidating: isValidating,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}
