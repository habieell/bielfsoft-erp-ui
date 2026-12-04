// auth/permission/use-permission.ts
import { usePermissionContext } from './permission.provider';

export function usePermission() {
  const { can } = usePermissionContext();

  return {
    canView: (feature: string) => can(`VIEW_${feature}` as any),
    canCreate: (feature: string) => can(`CREATE_${feature}` as any),
    canEdit: (feature: string) => can(`EDIT_${feature}` as any),
    canDelete: (feature: string) => can(`DELETE_${feature}` as any),

    // override
    can,
  };
}
