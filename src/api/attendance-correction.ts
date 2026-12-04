import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

import axios, { fetcher, endpoints } from '@/utils/axios';

import {
  AttedanceCorrectionType,
  AttendanceCorrectionCreatePayload,
  AttendanceCorrectionListResponse,
  AttendanceCorrectionSingleResponse,
} from '@/types/attendance-correction';
import { GlobalPageMeta, GlobalSort, GlobalSortOrder } from '@/types/global';

// ----------------------------------------------------------------------

const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

const URL = endpoints.attendance.attendanceCorrection;

// ----------------------------------------------------------------------

export type AttendanceCorrectionQueryParams = {
  page?: number;
  per_page?: number;
  sort?: GlobalSort | string;
  order?: GlobalSortOrder | string;
  search?: string;
  status?: string;
  type?: string;
  user_id?: string;
  from?: string;
  to?: string;
  only_pending?: boolean;
};

export type AttendanceCorrectionDecisionPayload = {
  note: string;
};

// ----------------------------------------------------------------------

function buildQueryString(params?: AttendanceCorrectionQueryParams | string) {
  if (!params) return '';

  if (typeof params === 'string') {
    return params.startsWith('?') ? params : `?${params}`;
  }

  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;

    if (typeof value === 'boolean') {
      searchParams.set(key, String(value));
      return;
    }

    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

export function extractApiErrorMessage(error: any) {
  const responseData = error?.response?.data;

  if (typeof responseData === 'string' && responseData.trim()) {
    return responseData;
  }

  if (responseData?.message && typeof responseData.message === 'string') {
    return responseData.message;
  }

  if (responseData?.error && typeof responseData.error === 'string') {
    return responseData.error;
  }

  if (Array.isArray(responseData?.errors) && responseData.errors.length > 0) {
    const firstError = responseData.errors[0];

    if (typeof firstError === 'string') {
      return firstError;
    }

    if (firstError?.message && typeof firstError.message === 'string') {
      return firstError.message;
    }
  }

  if (responseData?.errors && typeof responseData.errors === 'object') {
    const firstKey = Object.keys(responseData.errors)[0];
    const firstValue = responseData.errors[firstKey];

    if (Array.isArray(firstValue) && firstValue.length > 0) {
      return String(firstValue[0]);
    }

    if (typeof firstValue === 'string') {
      return firstValue;
    }
  }

  if (error?.message && typeof error.message === 'string') {
    return error.message;
  }

  return 'Terjadi kesalahan saat memproses permintaan.';
}

function buildEnhancedError(error: any) {
  const message = extractApiErrorMessage(error);
  const enhancedError = new Error(message) as Error & {
    response?: any;
    originalError?: any;
  };

  enhancedError.response = error?.response;
  enhancedError.originalError = error;

  return enhancedError;
}

// ----------------------------------------------------------------------

export function useGetAllAttendanceCorrection(params?: AttendanceCorrectionQueryParams | string) {
  const queryString = buildQueryString(params);
  const { data, isLoading, isValidating, error } = useSWR<AttendanceCorrectionListResponse>(
    `${URL}${queryString}`,
    fetcher,
    options
  );

  const memoizedValue = useMemo(
    () => ({
      attendanceCorrectionItems: (data?.data || []) as AttedanceCorrectionType[],
      attendanceCorrectionMeta: (data?.meta || {
        total: 0,
        page: 1,
        perPage: 10,
        totalPages: 1,
        sort: null,
        order: null,
        has_next: false,
        has_prev: false,
      }) as GlobalPageMeta & {
        has_next?: boolean;
        has_prev?: boolean;
      },
      attendanceCorrectionLoading: isLoading,
      attendanceCorrectionIsValidating: isValidating,
      attendanceCorrectionError: error,
    }),
    [data?.data, data?.meta, isLoading, isValidating, error]
  );

  return memoizedValue;
}

// ----------------------------------------------------------------------

export function useGetAttendanceCorrection(
  id: string,
  params?: AttendanceCorrectionQueryParams | string
) {
  const queryString = buildQueryString(params);
  const { data, isLoading, isValidating, error } = useSWR<AttendanceCorrectionSingleResponse>(
    `${URL}/${id}${queryString}`,
    fetcher,
    options
  );

  const memoizedValue = useMemo(
    () => ({
      attendanceCorrectionItem: (data?.data || null) as AttedanceCorrectionType | null,
      isLoadingAttendanceCorrection: isLoading,
      isValidatingAttendanceCorrection: isValidating,
      isErrorAttendanceCorrection: error,
    }),
    [data?.data, isLoading, isValidating, error]
  );

  return memoizedValue;
}

// ----------------------------------------------------------------------

export function useGetAttendanceCorrectionMe(params?: AttendanceCorrectionQueryParams | string) {
  const queryString = buildQueryString(params);
  const { data, isLoading, isValidating, error } = useSWR<AttendanceCorrectionListResponse>(
    `${URL}/me${queryString}`,
    fetcher,
    options
  );

  const memoizedValue = useMemo(
    () => ({
      attendanceCorrectionItems: (data?.data || []) as AttedanceCorrectionType[],
      attendanceCorrectionMeta: (data?.meta || {
        total: 0,
        page: 1,
        perPage: 10,
        totalPages: 1,
        sort: null,
        order: null,
        has_next: false,
        has_prev: false,
      }) as GlobalPageMeta & {
        has_next?: boolean;
        has_prev?: boolean;
      },
      isLoadingAttendanceCorrection: isLoading,
      isValidatingAttendanceCorrection: isValidating,
      isErrorAttendanceCorrection: error,
    }),
    [data?.data, data?.meta, isLoading, isValidating, error]
  );

  return memoizedValue;
}

// ----------------------------------------------------------------------

export async function addAttendanceCorrection(data: AttendanceCorrectionCreatePayload) {
  try {
    const formData = new FormData();
    formData.append('correction_type', data.correction_type);
    formData.append('correction_date', data.correction_date);
    formData.append('note', data.note);

    if (data.attachment) {
      formData.append('attachments', data.attachment);
    }

    const res = await axios.post(URL, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    await mutate((key) => typeof key === 'string' && key.startsWith(`${URL}/me`));
    await mutate((key) => typeof key === 'string' && key.startsWith(URL));

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}

// ----------------------------------------------------------------------

export async function approveAttendanceCorrection(
  id: string,
  data: AttendanceCorrectionDecisionPayload
) {
  try {
    const res = await axios.post(`${URL}/${id}/approve`, {
      note: data.note,
    });

    await mutate((key) => typeof key === 'string' && key.startsWith(URL));
    await mutate(`${URL}/${id}`);

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}

// ----------------------------------------------------------------------

export async function rejectAttendanceCorrection(
  id: string,
  data: AttendanceCorrectionDecisionPayload
) {
  try {
    const res = await axios.post(`${URL}/${id}/reject`, {
      note: data.note,
    });

    await mutate((key) => typeof key === 'string' && key.startsWith(URL));
    await mutate(`${URL}/${id}`);

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}
