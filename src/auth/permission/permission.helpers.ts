// auth/permission/permission.helpers.ts

import type { Feature, Permission, PositionPermissionMap } from './permission.config';

export function buildPermissions(map: PositionPermissionMap): Permission[] {
  const result: Permission[] = [];

  for (const feature in map) {
    const actions = map[feature as Feature];
    if (!actions) continue;

    for (const action of actions) {
      result.push(`${action}_${feature}` as Permission);
    }
  }

  return result;
}
