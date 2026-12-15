import type { Usuario } from '../types/models';

export const ROLES = {
  ADMIN: 'ADMIN',
  COORDINADOR: 'COORDINADOR',
  SECRETARIA: 'SECRETARIA',
  DOCENTE: 'DOCENTE',
  ESTUDIANTE: 'ESTUDIANTE',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export function normalizeRoleName(roleName?: string | null): string {
  return (roleName ?? '').trim().toUpperCase();
}

export function getUserRoleName(usuario: Usuario | null): string {
  return normalizeRoleName(usuario?.rol?.nombre);
}

export interface UserPermissions {
  roleName: string;
  isAdmin: boolean;
  isCoordinador: boolean;
  isSecretaria: boolean;
  isDocente: boolean;
  isEstudiante: boolean;
  /** Acceso a /roles (solo ADMIN) */
  canAccessRoles: boolean;
  /** Acceso a /usuarios (ADMIN y SECRETARIA) */
  canAccessUsuarios: boolean;
  /** Ver sección Módulo 1 · Control de Acceso en menú y dashboard */
  canSeeControlAcceso: boolean;
  /** Eliminar usuarios (solo ADMIN; SECRETARIA no puede eliminar) */
  canDeleteUsuarios: boolean;
  /** Asignar rol ADMIN al crear/editar usuarios (solo ADMIN) */
  canAssignAdminRole: boolean;
  /** Crear/Editar/Eliminar en Facultades, Carreras, Planes, Asignaturas y Estructura Semestral */
  canWriteAcademic: boolean;
  /** Ver informe Resumen de Oferta Académica UAA (todos excepto ESTUDIANTE) */
  canSeeResumenOferta: boolean;
}

export function getUserPermissions(usuario: Usuario | null): UserPermissions {
  const roleName = getUserRoleName(usuario);
  const isAdmin = roleName === ROLES.ADMIN;
  const isCoordinador = roleName === ROLES.COORDINADOR;
  const isSecretaria = roleName === ROLES.SECRETARIA;
  const isDocente = roleName === ROLES.DOCENTE;
  const isEstudiante = roleName === ROLES.ESTUDIANTE;

  const canAccessRoles = isAdmin;
  const canAccessUsuarios = isAdmin || isSecretaria;

  return {
    roleName,
    isAdmin,
    isCoordinador,
    isSecretaria,
    isDocente,
    isEstudiante,
    canAccessRoles,
    canAccessUsuarios,
    canSeeControlAcceso: canAccessRoles || canAccessUsuarios,
    canDeleteUsuarios: isAdmin,
    canAssignAdminRole: isAdmin,
    canWriteAcademic: isAdmin || isCoordinador,
    canSeeResumenOferta: isAdmin || isCoordinador || isSecretaria || isDocente,
  };
}
