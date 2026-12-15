import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/authContextStore';
import {
  getPermissions,
  getUserRoleName,
  type RoleName,
  type UserPermissions,
} from '../utils/permissions';

type BooleanPermissionKey = {
  [K in keyof UserPermissions]: UserPermissions[K] extends boolean ? K : never;
}[keyof UserPermissions];

interface RoleRouteProps {
  allowedRoles?: readonly RoleName[];
  requiredPermission?: BooleanPermissionKey;
}

export function RoleRoute({
  allowedRoles,
  requiredPermission,
}: RoleRouteProps) {
  const { usuario } = useAuth();
  const permissions = getPermissions(usuario);

  if (requiredPermission && !permissions[requiredPermission]) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const roleName = getUserRoleName(usuario);
    if (!allowedRoles.includes(roleName as RoleName)) {
      return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
}
