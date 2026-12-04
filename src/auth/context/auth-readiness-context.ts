import { createContext } from 'react';
import type { AuthReadiness } from '../types';

export type AuthReadinessContextType = {
  readiness: AuthReadiness;
  checking: boolean;
};

export const AuthReadinessContext = createContext<AuthReadinessContextType>({
  readiness: 'UNKNOWN',
  checking: true,
});
