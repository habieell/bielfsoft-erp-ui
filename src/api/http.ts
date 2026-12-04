// src/api/http.ts
import { cookies } from 'next/headers';

export const API_URL = process.env.NEXT_PUBLIC_API_URL!;

async function authHeader(): Promise<HeadersInit> {
  try {
    const cookieStore = await cookies(); // ⬅️ WAJIB await
    const token = cookieStore.get('access_token')?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    // Client-side (cookies() tidak tersedia)
    return {};
  }
}

type HttpInit = Omit<RequestInit, 'headers'> & { headers?: HeadersInit };

export async function http<T>(path: string, init?: HttpInit): Promise<T> {
  const headers = {
    Accept: 'application/json',
    ...(init?.headers || {}),
    ...(await authHeader()), // ⬅️ WAJIB await
  };

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`[${res.status}] ${text || res.statusText}`);
  }

  if (res.status === 204) return {} as T;
  return (await res.json().catch(() => ({}))) as T;
}
