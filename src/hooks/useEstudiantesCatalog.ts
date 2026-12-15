import { useEffect, useMemo, useState } from 'react';
import {
  historialAcademicoService,
  informesService,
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
 * - Fuente principal: GET /api/informes/estudiantes (accesible para roles dinámicos como AUDITOR sin 403).
 * - Respaldo: GET /api/usuarios (solo si canAccessUsuarios) y GET /api/historial-academico (solo si canSeeHistorial).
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
    canSeeHistorial = false,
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
      informesService.getEstudiantes(),
      canAccessUsuarios
        ? usuariosService.getAll()
        : Promise.resolve<Usuario[]>([]),
      canSeeHistorial
        ? historialAcademicoService.getAll()
        : Promise.resolve([]),
    ]).then(([informesEstRes, usuariosRes, historialRes]) => {
      if (!mounted) return;

      const map = new Map<number, EstudianteOption>();

      // 1) Fuente principal: GET /api/informes/estudiantes
      if (
        informesEstRes.status === 'fulfilled' &&
        Array.isArray(informesEstRes.value)
      ) {
        for (const est of informesEstRes.value) {
          map.set(est.id, {
            id: est.id,
            nombre_completo: est.nombre_completo,
            ci: est.ci,
            email: est.email,
            plan_estudio_id: est.plan_estudio_id ?? null,
            plan_estudio: est.plan_estudio ?? null,
            rolNombre: ROLES.ESTUDIANTE,
          });
        }
      }

      // 2) Respaldo / enriquecimiento con /api/usuarios (solo si tiene permiso)
      if (
        usuariosRes.status === 'fulfilled' &&
        Array.isArray(usuariosRes.value)
      ) {
        const soloEstudiantes = usuariosRes.value.filter(
          (u) => normalizeRoleName(u.rol?.nombre) === ROLES.ESTUDIANTE,
        );

        for (const u of soloEstudiantes) {
          const existing = map.get(u.id);
          if (!existing) {
            map.set(u.id, {
              id: u.id,
              nombre_completo: u.nombre_completo,
              ci: u.ci,
              email: u.email,
              plan_estudio_id: u.plan_estudio_id ?? null,
              plan_estudio: u.plan_estudio ?? null,
              rolNombre: u.rol?.nombre,
            });
          } else if (
            existing.plan_estudio_id == null &&
            u.plan_estudio_id != null
          ) {
            map.set(u.id, {
              ...existing,
              plan_estudio_id: u.plan_estudio_id,
              plan_estudio: u.plan_estudio ?? existing.plan_estudio,
            });
          }
        }
      }

      // 3) Respaldo final con estudiantes presentes en el historial (solo si tiene permiso)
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
              plan_estudio_id: reg.plan_estudio_id ?? null,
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
          plan_estudio_id: currentUser.plan_estudio_id ?? null,
          plan_estudio: currentUser.plan_estudio ?? null,
          rolNombre: currentUser.rol?.nombre,
        },
      ];
    }
    return result?.key === fetchKey ? result.items : [];
  }, [enabled, isEstudiante, currentUser, result, fetchKey]);

  const loading = Boolean(fetchKey) && result?.key !== fetchKey;

  return { estudiantes, loading };
}
