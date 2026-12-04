// src/auth/context/auth-readiness-provider.tsx
'use client';

import { useMemo } from 'react';
import { AuthReadinessContext } from '../auth-readiness-context';
import { useAuthContext } from '../../hooks/use-auth-context';
import { IS_DEV } from '@/config-global';
import { getDevPositionLevel } from '@/utils/dev-position-cookie';
import type { AuthReadiness } from '../../types';

export function AuthReadinessProvider({ children }: { children: React.ReactNode }) {
  const { user, contract, loading } = useAuthContext();

  const value = useMemo(() => {
    // masih loading auth
    if (loading) {
      return { readiness: 'UNKNOWN' as AuthReadiness, checking: true };
    }

    // belum login
    if (!user) {
      return { readiness: 'UNKNOWN' as AuthReadiness, checking: false };
    }

    // ======================
    // 🔒 PROD MODE (STRICT)
    // ======================
    if (!IS_DEV) {
      if ((user.role === 'HR' || user.role === 'FINANCE') && !contract) {
        return { readiness: 'REQUIRE_NIP' as AuthReadiness, checking: false };
      }

      return { readiness: 'READY' as AuthReadiness, checking: false };
    }

    // ======================
    // 🧪 DEV MODE (COOKIE OVERRIDE)
    // ======================
    const devLevel = getDevPositionLevel(); // 'STAFF' | 'SUPERVISOR' | 'MANAGER' | null
    const devHasPosition = Boolean(contract) || Boolean(devLevel);

    if ((user.role === 'HR' || user.role === 'FINANCE') && !devHasPosition) {
      return { readiness: 'REQUIRE_NIP' as AuthReadiness, checking: false };
    }

    return { readiness: 'READY' as AuthReadiness, checking: false };
  }, [user, contract, loading]);

  return <AuthReadinessContext.Provider value={value}>{children}</AuthReadinessContext.Provider>;
}
