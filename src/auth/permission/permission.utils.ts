import type { PositionLevel } from './permission.config';

export function isPositionLevel(value: string): value is PositionLevel {
  return ['STAFF', 'SUPERVISOR', 'MANAGER', 'DIRECTOR', 'OWNER'].includes(value);
}
