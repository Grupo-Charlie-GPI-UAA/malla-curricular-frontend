import type {
  PermissionLevel,
  PermissionModuleKey,
  Rol,
  RolePermissionsMap,
  Usuario,
} from '../types/models';

export const ROLES = {
  ADMIN: 'ADMIN',
  COORDINADOR: 'COORDINADOR',
  SECRETARIA: 'SECRETARIA',
  DOCENTE: 'DOCENTE',
  ESTUDIANTE: 'ESTUDIANTE',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const BASE_ROLE_NAMES: readonly RoleName[] = [
  ROLES.ADMIN,
  ROLES.COORDINADOR,
  ROLES.SECRETARIA,
  ROLES.DOCENTE,
  ROLES.ESTUDIANTE,
];

export const PERMISSION_MODULES: ReadonlyArray<{
  key: PermissionModuleKey;
  label: string;
  description: string;
  readOnlyOnly?: boolean;
}> = [
  {
    key: 'usuarios',
    label: 'Módulo 1 · Usuarios',
    description: 'Consulta y gestión de cuentas institucionales',
  },
  {
    key: 'estructura',
    label: 'Módulo 2 · Estructura Académica',
    description: 'Facultades, Carreras y Planes de Estudio',
  },
  {
    key: 'asignaturas',
    label: 'Módulo 3 · Asignaturas',
    description: 'Ficha de Materias y Estructura Semestral',
  },
  {
    key: 'prerrequisitos',
    label: 'Módulo 4 · Prerrequisitos',
    description: 'Correlativas Directas y Créditos Mínimos',
  },
  {
    key: 'historial',
    label: 'Módulo 5 · Historial Académico',
    description: 'Registro, importación y consulta de trayectoria',
  },
  {
    key: 'malla_dinamica',
    label: 'Módulo 6 · Malla Dinámica',
    description: 'Visualización interactiva y simulador de habilitadas',
    readOnlyOnly: true,
  },
  {
    key: 'informes',
    label: 'Módulo 7 · Informes',
    description: 'Reportes institucionales en PDF y CSV',
    readOnlyOnly: true,
  },
];

export const EMPTY_PERMISSIONS_MAP: RolePermissionsMap = {
  usuarios: 'NONE',
  estructura: 'NONE',
  asignaturas: 'NONE',
  prerrequisitos: 'NONE',
  historial: 'NONE',
  malla_dinamica: 'NONE',
  informes: 'NONE',
};

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleName, RolePermissionsMap> = {
  ADMIN: {
    usuarios: 'WRITE',
    estructura: 'WRITE',
    asignaturas: 'WRITE',
    prerrequisitos: 'WRITE',
    historial: 'WRITE',
    malla_dinamica: 'READ',
    informes: 'READ',
  },
  COORDINADOR: {
    usuarios: 'NONE',
    estructura: 'WRITE',
    asignaturas: 'WRITE',
    prerrequisitos: 'WRITE',
    historial: 'WRITE',
    malla_dinamica: 'READ',
    informes: 'READ',
  },
  SECRETARIA: {
    usuarios: 'WRITE',
    estructura: 'READ',
    asignaturas: 'NONE',
    prerrequisitos: 'NONE',
    historial: 'READ',
    malla_dinamica: 'READ',
    informes: 'READ',
  },
  DOCENTE: {
    usuarios: 'NONE',
    estructura: 'NONE',
    asignaturas: 'READ',
    prerrequisitos: 'READ',
    historial: 'NONE',
    malla_dinamica: 'READ',
    informes: 'READ',
  },
  ESTUDIANTE: {
    usuarios: 'NONE',
    estructura: 'NONE',
    asignaturas: 'NONE',
    prerrequisitos: 'NONE',
    historial: 'READ',
    malla_dinamica: 'READ',
    informes: 'READ',
  },
};

export function normalizeRoleName(roleName?: string | null): string {
  return (roleName ?? '').trim().toUpperCase();
}

export function getUserRoleName(usuario: Usuario | null): string {
  return normalizeRoleName(usuario?.rol?.nombre);
}

export function isBaseRoleName(roleName: string): roleName is RoleName {
  return (BASE_ROLE_NAMES as readonly string[]).includes(roleName);
}

export function isSystemRole(rol: Pick<Rol, 'nombre' | 'es_sistema'>): boolean {
  if (typeof rol.es_sistema === 'boolean') {
    return rol.es_sistema;
  }
  return isBaseRoleName(normalizeRoleName(rol.nombre));
}

function normalizeLevel(value: unknown, fallback: PermissionLevel): PermissionLevel {
  if (typeof value !== 'string') return fallback;
  const upper = value.trim().toUpperCase();
  if (upper === 'WRITE' || upper === 'READ' || upper === 'NONE') {
    return upper;
  }
  return fallback;
}

export function resolveRolePermissions(rol?: Rol | null): RolePermissionsMap {
  const roleName = normalizeRoleName(rol?.nombre);
  const fallback = isBaseRoleName(roleName)
    ? DEFAULT_ROLE_PERMISSIONS[roleName]
    : EMPTY_PERMISSIONS_MAP;

  const raw = rol?.permisos;
  if (!raw || typeof raw !== 'object') {
    return { ...fallback };
  }

  return {
    usuarios: normalizeLevel(raw.usuarios, fallback.usuarios),
    estructura: normalizeLevel(raw.estructura, fallback.estructura),
    asignaturas: normalizeLevel(raw.asignaturas, fallback.asignaturas),
    prerrequisitos: normalizeLevel(raw.prerrequisitos, fallback.prerrequisitos),
    historial: normalizeLevel(raw.historial, fallback.historial),
    malla_dinamica: normalizeLevel(raw.malla_dinamica, fallback.malla_dinamica),
    informes: normalizeLevel(raw.informes, fallback.informes),
  };
}

export interface UserPermissions {
  roleName: string;
  isBaseRole: boolean;
  isAdmin: boolean;
  isCoordinador: boolean;
  isSecretaria: boolean;
  isDocente: boolean;
  isEstudiante: boolean;
  permisos: RolePermissionsMap;

  // Módulo 1: Roles y Usuarios
  canManageRoles: boolean;
  /** Alias legacy de canManageRoles */
  canAccessRoles: boolean;
  canAccessUsuarios: boolean;
  canWriteUsuarios: boolean;
  canDeleteUsuarios: boolean;
  /** Permite modificar el rol al editar usuarios (SECRETARIA = false, cerrando O-02) */
  canChangeUserRole: boolean;
  /** Asignar rol ADMIN al crear/editar usuarios (solo ADMIN) */
  canAssignAdminRole: boolean;
  canSeeControlAcceso: boolean;

  // Módulo 2: Estructura Académica
  canSeeEstructura: boolean;
  canWriteEstructura: boolean;

  // Módulo 3: Asignaturas y Estructura Semestral
  canSeeAsignaturas: boolean;
  canWriteAsignaturas: boolean;

  // Módulo 4: Prerrequisitos (Correlativas y Créditos Mínimos)
  canSeePrerrequisitos: boolean;
  canWritePrerrequisitos: boolean;

  // Módulo 5: Historial Académico
  canSeeHistorial: boolean;
  canWriteHistorial: boolean;

  // Módulo 6: Malla Curricular Dinámica
  canSeeMallaDinamica: boolean;
  canSimulateMalla: boolean;
  canSelectStudentInMalla: boolean;

  // Módulo 7: Informes
  canSeeInformes: boolean;
  canSeeInformeAvance: boolean;
  canSeeInformeOferta: boolean;
  /** Alias legacy de canSeeInformeOferta */
  canSeeResumenOferta: boolean;

  /** Alias legacy general para escritura académica */
  canWriteAcademic: boolean;
}

export function getPermissions(usuario: Usuario | null): UserPermissions {
  const roleName = getUserRoleName(usuario);
  const isBaseRole = isBaseRoleName(roleName);
  const isAdmin = roleName === ROLES.ADMIN;
  const isCoordinador = roleName === ROLES.COORDINADOR;
  const isSecretaria = roleName === ROLES.SECRETARIA;
  const isDocente = roleName === ROLES.DOCENTE;
  const isEstudiante = roleName === ROLES.ESTUDIANTE;

  const permisos = resolveRolePermissions(usuario?.rol);

  const canManageRoles = isAdmin;
  const canAccessUsuarios = isAdmin || permisos.usuarios !== 'NONE';
  const canWriteUsuarios = isAdmin || permisos.usuarios === 'WRITE';
  const canDeleteUsuarios =
    isAdmin || (!isBaseRole && permisos.usuarios === 'WRITE');
  const canChangeUserRole =
    isAdmin || (!isSecretaria && !isBaseRole && permisos.usuarios === 'WRITE');
  const canAssignAdminRole = isAdmin;

  const canSeeEstructura = isAdmin || permisos.estructura !== 'NONE';
  const canWriteEstructura = isAdmin || permisos.estructura === 'WRITE';

  const canSeeAsignaturas = isAdmin || permisos.asignaturas !== 'NONE';
  const canWriteAsignaturas = isAdmin || permisos.asignaturas === 'WRITE';

  const canSeePrerrequisitos = isAdmin || permisos.prerrequisitos !== 'NONE';
  const canWritePrerrequisitos = isAdmin || permisos.prerrequisitos === 'WRITE';

  const canSeeHistorial = isAdmin || permisos.historial !== 'NONE';
  const canWriteHistorial = isAdmin || permisos.historial === 'WRITE';

  const canSeeMallaDinamica = isAdmin || permisos.malla_dinamica !== 'NONE';
  const canSimulateMalla = canSeeMallaDinamica && !isSecretaria;
  const canSelectStudentInMalla =
    canSeeMallaDinamica && !isDocente && !isEstudiante;

  const canSeeInformes = isAdmin || permisos.informes !== 'NONE';
  const canSeeInformeAvance = canSeeInformes && !isDocente;
  const canSeeInformeOferta = canSeeInformes && !isEstudiante;

  return {
    roleName,
    isBaseRole,
    isAdmin,
    isCoordinador,
    isSecretaria,
    isDocente,
    isEstudiante,
    permisos,

    canManageRoles,
    canAccessRoles: canManageRoles,
    canAccessUsuarios,
    canWriteUsuarios,
    canDeleteUsuarios,
    canChangeUserRole,
    canAssignAdminRole,
    canSeeControlAcceso: canManageRoles || canAccessUsuarios,

    canSeeEstructura,
    canWriteEstructura,

    canSeeAsignaturas,
    canWriteAsignaturas,

    canSeePrerrequisitos,
    canWritePrerrequisitos,

    canSeeHistorial,
    canWriteHistorial,

    canSeeMallaDinamica,
    canSimulateMalla,
    canSelectStudentInMalla,

    canSeeInformes,
    canSeeInformeAvance,
    canSeeInformeOferta,
    canSeeResumenOferta: canSeeInformeOferta,

    canWriteAcademic:
      canWriteEstructura || canWriteAsignaturas || canWritePrerrequisitos,
  };
}

/** Alias de compatibilidad hacia atrás */
export const getUserPermissions = getPermissions;
