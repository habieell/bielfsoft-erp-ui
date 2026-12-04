import axios from 'axios';
import { IAttendance, ILeave, IPermit } from '@/types/attendance';
import { IUser } from '@/types/employee';

const API_BASE_URL = process.env.NEXT_PUBLIC_HOST_API!;

type GetAllParams = {
  from?: string;
  to?: string;
};

function authHeader(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
  };
}

/* ================= USERS ================= */

export async function getAllUsers(accessToken: string): Promise<IUser[]> {
  const res = await axios.get(`${API_BASE_URL}/v1/user`, {
    headers: authHeader(accessToken),
  });

  return res.data?.data ?? [];
}

/* ================= ATTENDANCE ================= */

export async function getAllAttendance(
  accessToken: string,
  params?: GetAllParams
): Promise<IAttendance[]> {
  const res = await axios.get(`${API_BASE_URL}/v1/attendance`, {
    headers: authHeader(accessToken),
    params,
  });

  return res.data?.data ?? [];
}

/* ================= LEAVE ================= */

export async function getAllLeave(accessToken: string, params: GetAllParams): Promise<ILeave[]> {
  const res = await axios.get(`${API_BASE_URL}/v1/leave`, {
    headers: authHeader(accessToken),
    params: {
      from: params.from,
      to: params.to,
      // OPTIONAL DEFAULTS (AMAN)
      page: 1,
      per_page: 1000,
    },
  });

  return res.data?.data ?? [];
}
/* ================= PERMIT ================= */

export async function getAllPermit(accessToken: string): Promise<IPermit[]> {
  const res = await axios.get(`${API_BASE_URL}/v1/permit`, {
    headers: authHeader(accessToken),
  });

  return res.data?.data ?? [];
}
