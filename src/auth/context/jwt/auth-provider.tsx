'use client';

import React, { useReducer, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useSWRConfig } from 'swr';
import axiosInstance, { endpoints } from '@/utils/axios';
import { AuthUserType, JWTContextType, AuthContract } from '../../types';
import { paths } from '@/routes/paths';
import { AuthContext } from './auth-context';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { clearDevPositionLevel } from '@/utils/dev-position-cookie';
// ==============================
// State & Reducer
// ==============================
type AuthState = {
  user: AuthUserType | null;
  contract: AuthContract | null;
  loading: boolean;
};

type Action =
  | { type: 'INITIAL'; payload: { user: AuthUserType | null; contract: AuthContract | null } }
  | { type: 'LOGIN'; payload: { user: AuthUserType; contract: AuthContract | null } }
  | { type: 'LOGOUT' };

const initialState: AuthState = { user: null, contract: null, loading: true };

function reducer(state: AuthState, action: Action): AuthState {
  switch (action.type) {
    case 'INITIAL':
      return {
        loading: false,
        user: action.payload.user,
        contract: action.payload.contract,
      };
    case 'LOGIN':
      return {
        ...state,
        user: action.payload.user,
        contract: action.payload.contract,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        contract: null,
      };
    default:
      return state;
  }
}

// ==============================
// Provider
// ==============================
type Props = { children: React.ReactNode };

export function AuthProvider({ children }: Props) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const alert = useAlert();
  const [state, dispatch] = useReducer(reducer, initialState);

  // 🔹 Initialize user from HttpOnly refresh token
  const initialize = useCallback(async () => {
    try {
      const { data } = await axiosInstance.post(endpoints.auth.refresh);
      const user = data.data?.user ?? null;
      const contract = data.data?.contract ?? null;

      dispatch({
        type: 'INITIAL',
        payload: { user, contract },
      });

      if (user) {
        axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${data.data.access_token}`;
      }
    } catch {
      dispatch({ type: 'INITIAL', payload: { user: null, contract: null } });
    }
  }, []);

  useEffect(() => {
    initialize();
  }, [initialize]);

  // 🔹 Login
  const login = useCallback(async (email: string, password: string) => {
    try {
      const { data } = await axiosInstance.post(endpoints.auth.login, {
        email,
        password,
      });

      const user = data.data?.user;
      const contract = data.data?.contract ?? null;
      const accessToken = data.data?.access_token;

      if (user) {
        axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        dispatch({
          type: 'LOGIN',
          payload: { user, contract },
        });
        return user;
      } else {
        throw new Error('User tidak ditemukan');
      }
    } catch (err: any) {
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await axiosInstance.post(endpoints.auth.logout);
    } catch (err: any) {
      alert.error(err?.response?.data?.message || 'Logout gagal, coba lagi.');
    } finally {
      delete axiosInstance.defaults.headers.common.Authorization;
      await mutate(() => true, undefined, { revalidate: false });
      clearDevPositionLevel();
      dispatch({ type: 'LOGOUT' });
      router.replace(paths.universal.login);
      router.refresh();
    }
  }, [router, alert, mutate]);

  // 🔹 Update handlers (dummy for now)
  const updateProfile = useCallback(async () => false, []);
  // 🔹 Update password
  const updatePassword = useCallback(
    async (data: { password: string; confirm_password: string }) => {
      const { password, confirm_password } = data;

      if (password !== confirm_password) {
        throw new Error('Password dan konfirmasi tidak sama!');
      }

      try {
        const { data: res } = await axiosInstance.post(endpoints.auth.changePassword, {
          password,
          confirm_password,
        });

        alert.success(res?.message || 'Password berhasil diubah!');
        return true;
      } catch (err: any) {
        alert.error(err?.response?.data?.message || 'Gagal mengubah password.');
        throw err;
      }
    },
    [alert]
  );

  // 🔹 Memoized context
  const memoizedValue = useMemo<JWTContextType>(
    () => ({
      user: state.user,
      contract: state.contract,
      method: 'jwt',
      loading: state.loading,
      authenticated: !!state.user,
      unauthenticated: !state.user,
      login,
      updateProfile,
      updatePassword,
      logout,
    }),
    [state.user, state.contract, state.loading, login, updateProfile, updatePassword, logout]
  );

  return <AuthContext.Provider value={memoizedValue}>{children}</AuthContext.Provider>;
}
