import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

import axios, { fetcher } from '@/utils/axios';

import {
  CreateMeetingRoomBookingPayload,
  MeetingRoomBookingDetailResponse,
  MeetingRoomBookingListResponse,
  MeetingRoomBookingQueryParams,
  MeetingRoomBookingDay,
  MeetingRoomBookingDetail,
  MeetingRoomOption,
  MeetingRoomOptionListResponse,
  UpdateMeetingRoomBookingPayload,
} from '@/types/meeting-room-book';

const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

const URL = '/v1/book/meeting-room/bookings';
const ROOM_URL = '/v1/book/meeting-room/rooms';

function buildQueryString(params?: MeetingRoomBookingQueryParams | string) {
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

export function useGetMonthlyMeetingRoomBookings(params: MeetingRoomBookingQueryParams | string) {
  const queryString = buildQueryString(params);
  const { data, isLoading, isValidating, error } = useSWR<MeetingRoomBookingListResponse>(
    `${URL}${queryString}`,
    fetcher,
    options
  );

  const memoizedValue = useMemo(
    () => ({
      bookingDays: (data?.data || []) as MeetingRoomBookingDay[],
      bookingDaysLoading: isLoading,
      bookingDaysValidating: isValidating,
      bookingDaysError: error,
    }),
    [data?.data, isLoading, isValidating, error]
  );

  return memoizedValue;
}

export function useGetOneMeetingRoomBooking(id?: string | null) {
  const { data, isLoading, isValidating, error } = useSWR<MeetingRoomBookingDetailResponse>(
    id ? `${URL}/${id}` : null,
    fetcher,
    options
  );

  const memoizedValue = useMemo(
    () => ({
      bookingItem: (data?.data || null) as MeetingRoomBookingDetail | null,
      bookingItemLoading: isLoading,
      bookingItemValidating: isValidating,
      bookingItemError: error,
    }),
    [data?.data, isLoading, isValidating, error]
  );

  return memoizedValue;
}

export function useGetMeetingRoomOptions() {
  const { data, isLoading, isValidating, error } = useSWR<MeetingRoomOptionListResponse>(
    `${ROOM_URL}?sort=name&order=asc&status=ACTIVE`,
    fetcher,
    options
  );

  const memoizedValue = useMemo(
    () => ({
      meetingRoomOptions: (data?.data || []) as MeetingRoomOption[],
      meetingRoomOptionsLoading: isLoading,
      meetingRoomOptionsValidating: isValidating,
      meetingRoomOptionsError: error,
    }),
    [data?.data, isLoading, isValidating, error]
  );

  return memoizedValue;
}

export async function addMeetingRoomBooking(data: CreateMeetingRoomBookingPayload) {
  try {
    const res = await axios.post(URL, data);

    await mutate((key) => typeof key === 'string' && key.startsWith(URL));

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}

export async function updateMeetingRoomBooking(id: string, data: UpdateMeetingRoomBookingPayload) {
  try {
    const res = await axios.patch(`${URL}/${id}`, data);

    await mutate((key) => typeof key === 'string' && key.startsWith(URL));
    await mutate(`${URL}/${id}`);

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}

export async function deleteMeetingRoomBooking(id: string) {
  try {
    const res = await axios.delete(`${URL}/${id}`);

    await mutate((key) => typeof key === 'string' && key.startsWith(URL));
    await mutate(`${URL}/${id}`);

    return res.data;
  } catch (error: any) {
    throw buildEnhancedError(error);
  }
}
