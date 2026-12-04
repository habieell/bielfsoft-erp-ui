import { useAuthContext } from '@/auth/hooks';
import { can } from '@/types/permissions';

export function usePermission() {
  const { user } = useAuthContext();
  const role = user?.role;
  return {
    canViewAll: can(role, 'VIEW_ALL'),
    canCreate: can(role, 'CREATE'),
    canEdit: can(role, 'EDIT'),
    canDelete: can(role, 'DELETE'),
    canViewOwn: can(role, 'VIEW_OWN'),
  };
}
