'use client';

import { createContext, useContext, useMemo } from 'react';
import { useAuthContext } from '@/auth/hooks';
import { useAuthReadiness } from '@/auth/hooks/use-auth-readiness';

import {
  POSITION_PERMISSION_MAP,
  type Permission,
  type PositionLevel,
  type PositionPermissionMap,
} from './permission.config';

import { buildPermissions } from './permission.helpers';
import { getDevPositionLevel } from '@/utils/dev-position-cookie';
import { isPositionLevel } from './permission.utils';

export type SystemRole = 'OWNER' | 'ADMIN' | 'HR' | 'FINANCE' | 'EMPLOYEE';

const ROLE_PERMISSION_OVERRIDES: Partial<Record<SystemRole, PositionPermissionMap>> = {
  HR: {
    PUSAT_DATA: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    CONTRACT: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    CONTRACT_COMPONENT_TYPE: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    ATTENDANCE: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    ATTENDANCE_CORRECTION: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    PERMIT: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    LEAVE: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    ANNUAL_LEAVE: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    REQUEST_TYPE: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    COMPANY: ['VIEW', 'CREATE', 'EDIT'],
    OFFICE: ['VIEW', 'CREATE', 'EDIT'],
    DEPARTMENT: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    POSITION: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    POSITION_LEVEL: ['VIEW', 'CREATE', 'EDIT'],
    JOBDESK: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    WORK_SCHEDULE: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    CALENDAR: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    COMPENSATION: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    ACTIVITY_LOG: ['VIEW'],
  },
  FINANCE: {
    CONTRACT: ['VIEW'],
    CONTRACT_COMPONENT_TYPE: ['VIEW'],
    BUSINESS_TRIP: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    BUSINESS_TRIP_PAY: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    BUSINESS_TRIP_REALIZATION: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    BUSINESS_TRIP_REALIZATION_PAY: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    BUSINESS_TRIP_REIMBURSEMENT: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    BUSINESS_TRIP_REIMBURSEMENT_PAY: ['VIEW', 'CREATE', 'EDIT', 'DELETE'],
    COMPENSATION: ['VIEW', 'CREATE', 'EDIT'],
    ASSET: ['VIEW', 'CREATE', 'EDIT'],
    ASSET_CATEGORIES: ['VIEW', 'CREATE', 'EDIT'],
    VEHICLE: ['VIEW'],
  },
};

function resolvePositionLevel(contractLevel?: string, role?: string): PositionLevel {
  const normalized = (contractLevel || '').trim().toUpperCase();
  if (normalized === 'OWNER') return 'OWNER';
  if (normalized === 'DIRECTOR') return 'DIRECTOR';
  if (normalized === 'MANAGER') return 'MANAGER';
  if (normalized === 'SUPERVISOR') return 'SUPERVISOR';
  if (normalized === 'STAFF') return 'STAFF';

  const roleNorm = (role || '').trim().toUpperCase();
  if (roleNorm === 'OWNER') return 'OWNER';
  if (roleNorm === 'DIRECTOR') return 'DIRECTOR';
  if (roleNorm === 'MANAGER') return 'MANAGER';
  if (roleNorm === 'SUPERVISOR') return 'SUPERVISOR';
  return 'STAFF';
}

type PermissionContextType = {
  can: (permission: Permission) => boolean;
  positionLevel: PositionLevel;
  role: SystemRole;
  isApprover: boolean;
  isExecutive: boolean;
  isHR: boolean;
  isFinance: boolean;
  isAdmin: boolean;
};

const PermissionContext = createContext<PermissionContextType>({
  can: () => false,
  positionLevel: 'STAFF',
  role: 'EMPLOYEE',
  isApprover: false,
  isExecutive: false,
  isHR: false,
  isFinance: false,
  isAdmin: false,
});

export function PermissionProvider({ children }: { children: React.ReactNode }) {
  const { user, contract } = useAuthContext();
  const { readiness, checking } = useAuthReadiness();

  const role: SystemRole = ((user?.role || 'EMPLOYEE').toUpperCase() as SystemRole) || 'EMPLOYEE';
  const contractLevelName = contract?.position?.level?.name;

  const rawLevel = typeof window !== 'undefined' ? getDevPositionLevel() : null;

  const positionLevel: PositionLevel = useMemo(() => {
    if (rawLevel && isPositionLevel(rawLevel)) {
      return rawLevel;
    }
    return resolvePositionLevel(contractLevelName, role);
  }, [rawLevel, contractLevelName, role]);

  const permissions = useMemo(() => {
    const basePerms = buildPermissions(POSITION_PERMISSION_MAP[positionLevel]);
    const roleMap = ROLE_PERMISSION_OVERRIDES[role];
    const rolePerms = roleMap ? buildPermissions(roleMap) : [];
    return Array.from(new Set([...basePerms, ...rolePerms]));
  }, [positionLevel, role]);

  const isAdmin = role === 'ADMIN' || role === 'OWNER' || positionLevel === 'OWNER';
  const isHR = role === 'HR' || isAdmin;
  const isFinance = role === 'FINANCE' || isAdmin;
  const isExecutive = positionLevel === 'OWNER' || positionLevel === 'DIRECTOR' || role === 'OWNER';
  const isApprover =
    positionLevel === 'SUPERVISOR' ||
    positionLevel === 'MANAGER' ||
    positionLevel === 'DIRECTOR' ||
    positionLevel === 'OWNER' ||
    role === 'HR' ||
    role === 'FINANCE' ||
    role === 'ADMIN' ||
    role === 'OWNER';

  if (checking || readiness !== 'READY') {
    return (
      <PermissionContext.Provider
        value={{
          positionLevel,
          role,
          isApprover,
          isExecutive,
          isHR,
          isFinance,
          isAdmin,
          can: () => false,
        }}
      >
        {children}
      </PermissionContext.Provider>
    );
  }

  if (isAdmin) {
    return (
      <PermissionContext.Provider
        value={{
          positionLevel,
          role,
          isApprover: true,
          isExecutive: true,
          isHR: true,
          isFinance: true,
          isAdmin: true,
          can: () => true,
        }}
      >
        {children}
      </PermissionContext.Provider>
    );
  }

  return (
    <PermissionContext.Provider
      value={{
        positionLevel,
        role,
        isApprover,
        isExecutive,
        isHR,
        isFinance,
        isAdmin,
        can: (p) => p === 'VIEW_ALL' || permissions.includes(p),
      }}
    >
      {children}
    </PermissionContext.Provider>
  );
}

export const usePermissionContext = () => useContext(PermissionContext);
