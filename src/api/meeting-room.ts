import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

import axios, { fetcher } from '@/utils/axios';

import {
  MeetingRoomCreatePayload,
  MeetingRoomListResponse,
  MeetingRoomSingleResponse,
  MeetingRoomType,
  MeetingRoomUpdatePayload,
} from '@/types/meeting-room';
import { GlobalPageMeta, GlobalSort, GlobalSortOrder } from '@/types/global';

const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

const URL = '/v1/book/meeting-room/rooms';

export type MeetingRoomQueryParams = {
  page?: number;
  per_page?: number;
  sort?: GlobalSort | string;
  order?: GlobalSortOrder | string;
  search?: string;
  office_id?: string;
  status?: string;
  _rev?: number;
};

function buildQueryString(params?: MeetingRoomQueryParams | string) {
  if (!params) return '';

  if (typeof params === 'string') {
    return params.startsWith('?') ? params : `?${params}`;
  }

  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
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

export function useGetAllMeetingRooms(params?: MeetingRoomQueryParams | string) {
  const queryString = buildQueryString(params);

  const { data, isLoading, isValidating, error } = useSWR<MeetingRoomListResponse>(
    `${URL}${queryString}`,
    fetcher,
    options
  );

  const memoizedValue = useMemo(() => {
    const meta = data?.meta;

    return {
      meetingRoomItems: (data?.data || []) as MeetingRoomType[],
      meetingRoomMeta: {
        page: meta?.page ?? 1,
        perPage: (meta as any)?.perPage ?? meta?.per_page ?? 10,
        total: meta?.total ?? 0,
        totalPages: (meta as any)?.totalPages ?? meta?.total_pages ?? 1,
        sort: (meta as any)?.sort ?? null,
        order: (meta as any)?.order ?? null,
        has_next: meta?.has_next ?? false,
        has_prev: meta?.has_prev ?? false,
      } as GlobalPageMeta & {
        has_next?: boolean;
        has_prev?: boolean;
      },
      meetingRoomLoading: isLoading,
      meetingRoomIsValidating: isValidating,
      meetingRoomError: error,
    };
  }, [data?.data, data?.meta, isLoading, isValidating, error]);

  return memoizedValue;
}

export function useGetMeetingRoom(id: string) {
  const { data, isLoading, isValidating, error } = useSWR<MeetingRoomSingleResponse>(
    id ? `${URL}/${id}` : null,
    fetcher,
    options
  );

  const memoizedValue = useMemo(
    () => ({
      meetingRoomItem: (data?.data || null) as MeetingRoomType | null,
      isLoadingMeetingRoom: isLoading,
      isValidatingMeetingRoom: isValidating,
      isErrorMeetingRoom: error,
    }),
    [data?.data, isLoading, isValidating, error]
  );

  return memoizedValue;
}

export async function addMeetingRoom(data: MeetingRoomCreatePayload) {
  try {
    const payload = {
      office_id: data.office_id || null,
      code: data.code,
      name: data.name,
      description: data.description || null,
      capacity: data.capacity ?? null,
      floor: data.floor || null,
      status: data.status || 'ACTIVE',
    };

    const res = await axios.post(URL, payload);

    await mutate((key) => typeof key === 'string' && key.startsWith(URL));

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}

export async function updateMeetingRoom(id: string, data: MeetingRoomUpdatePayload) {
  try {
    const payload = {
      office_id: data.office_id || null,
      code: data.code,
      name: data.name,
      description: data.description || null,
      capacity: data.capacity ?? null,
      floor: data.floor || null,
      status: data.status,
    };

    const res = await axios.put(`${URL}/${id}`, payload);

    await mutate((key) => typeof key === 'string' && key.startsWith(URL));
    await mutate(`${URL}/${id}`);

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}

export async function deleteMeetingRoom(id: string) {
  try {
    const res = await axios.delete(`${URL}/${id}`);

    await mutate((key) => typeof key === 'string' && key.startsWith(URL));
    await mutate(`${URL}/${id}`);

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}
