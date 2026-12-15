import type { Carrera, PlanEstudio } from '../types/models';

export const ESTUDIANTE_SIN_PLAN_MSG =
  'Aún no tienes una carrera o plan de estudio asignado. Contacta a Coordinación o Secretaría Académica.';

/**
 * Extrae las carreras únicas presentes en una lista de planes de estudio
 * del estudiante (para restringir selectores sin consultar el catálogo completo).
 */
export function extractCarrerasFromPlanes(planes: PlanEstudio[]): Carrera[] {
  const map = new Map<number, Carrera>();

  for (const plan of planes) {
    const carreraId = plan.carrera?.id ?? plan.carrera_id;
    if (!carreraId || map.has(carreraId)) continue;

    if (plan.carrera) {
      map.set(carreraId, plan.carrera);
    } else {
      map.set(carreraId, {
        id: carreraId,
        codigo: 'CAR',
        nombre: `Carrera #${carreraId}`,
        titulo_otorgado: '—',
        duracion_semestres: 0,
        activo: true,
        facultad_id: 0,
      });
    }
  }

  return Array.from(map.values());
}
