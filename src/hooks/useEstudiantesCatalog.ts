import { useEffect, useMemo, useState } from 'react';
import {
  historialAcademicoService,
  usuariosService,
} from '../services/endpoints';
import type { MallaEstudianteResumen, Usuario } from '../types/models';
import { normalizeRoleName, ROLES } from '../utils/permissions';

export interface EstudianteOption extends MallaEstudianteResumen {
  rolNombre?: string;
}

interface CatalogResult {
  key: string;
  items: EstudianteOption[];
}

/**
 * Carga la lista de estudiantes disponibles respetando RBAC:
 * - Si enabled === false (ej.: DOCENTE sin selector de estudiante), no realiza llamadas.
 * - Si el usuario es ESTUDIANTE, deriva directamente el propio usuario sin llamadas de terceros.
 * - Condiciona GET /api/usuarios a roles con permiso (ADMIN / SECRETARIA) para evitar 403
 *   y filtra únicamente usuarios con rol ESTUDIANTE (cierre QA-11).
 * - Usa los estudiantes presentes en GET /api/historial-academico como respaldo.
 */
export function useEstudiantesCatalog(options: {
  enabled?: boolean;
  isEstudiante: boolean;
  canAccessUsuarios: boolean;
  canSeeHistorial?: boolean;
  currentUser: Usuario | null;
}) {
  const {
    enabled = true,
    isEstudiante,
    canAccessUsuarios,
    canSeeHistorial = true,
    currentUser,
  } = options;

  const fetchKey =
    !enabled || isEstudiante
      ? ''
      : `${canAccessUsuarios ? 'u' : 'n'}-${canSeeHistorial ? 'h' : 'n'}-${currentUser?.id ?? 0}`;

  const [result, setResult] = useState<CatalogResult | null>(null);

  useEffect(() => {
    if (!fetchKey) return;

    let mounted = true;

    Promise.allSettled([
      canAccessUsuarios
        ? usuariosService.getAll()
        : Promise.resolve<Usuario[]>([]),
      canSeeHistorial
        ? historialAcademicoService.getAll()
        : Promise.resolve([]),
    ]).then(([usuariosRes, historialRes]) => {
      if (!mounted) return;

      const map = new Map<number, EstudianteOption>();

      if (
        usuariosRes.status === 'fulfilled' &&
        Array.isArray(usuariosRes.value)
      ) {
        const soloEstudiantes = usuariosRes.value.filter(
          (u) => normalizeRoleName(u.rol?.nombre) === ROLES.ESTUDIANTE,
        );

        for (const u of soloEstudiantes) {
          map.set(u.id, {
            id: u.id,
            nombre_completo: u.nombre_completo,
            ci: u.ci,
            email: u.email,
            rolNombre: u.rol?.nombre,
          });
        }
      }

      if (
        historialRes.status === 'fulfilled' &&
        Array.isArray(historialRes.value)
      ) {
        for (const reg of historialRes.value) {
          if (!reg.usuario) continue;
          if (!map.has(reg.usuario_id)) {
            map.set(reg.usuario_id, {
              id: reg.usuario_id,
              nombre_completo: reg.usuario.nombre_completo,
              ci: reg.usuario.ci,
              email: reg.usuario.email,
              rolNombre: ROLES.ESTUDIANTE,
            });
          }
        }
      }

      const sorted = Array.from(map.values()).sort((a, b) =>
        a.nombre_completo.localeCompare(b.nombre_completo, 'es'),
      );
      setResult({ key: fetchKey, items: sorted });
    });

    return () => {
      mounted = false;
    };
  }, [fetchKey, canAccessUsuarios, canSeeHistorial]);

  const estudiantes = useMemo<EstudianteOption[]>(() => {
    if (!enabled) return [];
    if (isEstudiante) {
      if (!currentUser) return [];
      return [
        {
          id: currentUser.id,
          nombre_completo: currentUser.nombre_completo,
          ci: currentUser.ci,
          email: currentUser.email,
          rolNombre: currentUser.rol?.nombre,
        },
      ];
    }
    return result?.key === fetchKey ? result.items : [];
  }, [enabled, isEstudiante, currentUser, result, fetchKey]);

  const loading = Boolean(fetchKey) && result?.key !== fetchKey;

  return { estudiantes, loading };
}
