// src/auth/hooks/use-auth-readiness.ts
'use client';

import { useContext } from 'react';
import { AuthReadinessContext } from '../context/auth-readiness-context';

export function useAuthReadiness() {
  return useContext(AuthReadinessContext);
}
