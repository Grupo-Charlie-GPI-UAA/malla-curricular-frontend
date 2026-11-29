import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/authContextStore';
import { getUserRoleName, type RoleName } from '../utils/permissions';

interface RoleRouteProps {
  allowedRoles: readonly RoleName[];
}

export function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const { usuario } = useAuth();
  const roleName = getUserRoleName(usuario);

  if (!allowedRoles.includes(roleName as RoleName)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
