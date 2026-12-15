import type { PlanEstudio } from '../types/models';

export interface SearchableStudent {
  id: number;
  nombre_completo: string;
  ci: string;
  email?: string | null;
  plan_estudio_id?: number | null;
  plan_estudio?: PlanEstudio | null;
}

/** Normaliza texto para búsqueda rápida insensible a mayúsculas y tildes. */
export function normalizeSearchText(value?: string | null): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Comprueba si todos los términos escritos en `query` aparecen en alguno
 * de los campos provistos (soporta nombre + apellido, correo est_..., CI, etc.).
 */
export function matchesSearchTokens(
  query: string,
  fields: ReadonlyArray<string | null | undefined>,
): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = fields
    .map((f) => normalizeSearchText(f))
    .filter(Boolean)
    .join(' ');

  return tokens.every((token) => haystack.includes(token));
}

/**
 * Formatea un estudiante para selectores: "Nombre Apellido (est_... · CI)".
 */
export function formatStudentOptionLabel(student: {
  nombre_completo: string;
  email?: string | null;
  ci?: string | null;
}): string {
  const meta: string[] = [];
  if (student.email && student.email.trim()) {
    meta.push(student.email.trim());
  }
  if (student.ci && student.ci.trim()) {
    meta.push(`CI ${student.ci.trim()}`);
  }
  return meta.length > 0
    ? `${student.nombre_completo} (${meta.join(' · ')})`
    : student.nombre_completo;
}

/**
 * Determina si un estudiante pertenece al plan o carrera seleccionados.
 * Usa `planesById` como respaldo cuando el estudiante solo trae `plan_estudio_id`.
 */
export function studentMatchesPlanOrCarrera(
  student: SearchableStudent,
  selectedPlanId?: string | number | null,
  selectedCarreraId?: string | number | null,
  planesById?: Map<number, PlanEstudio>,
): boolean {
  const planNum =
    selectedPlanId !== undefined &&
    selectedPlanId !== null &&
    String(selectedPlanId) !== '' &&
    String(selectedPlanId) !== 'ALL'
      ? Number(selectedPlanId)
      : null;

  const carreraNum =
    selectedCarreraId !== undefined &&
    selectedCarreraId !== null &&
    String(selectedCarreraId) !== '' &&
    String(selectedCarreraId) !== 'ALL'
      ? Number(selectedCarreraId)
      : null;

  if (!planNum && !carreraNum) return true;

  const studentPlanId = student.plan_estudio_id ?? student.plan_estudio?.id ?? null;
  const studentCarreraId =
    student.plan_estudio?.carrera_id ??
    student.plan_estudio?.carrera?.id ??
    (studentPlanId != null ? planesById?.get(studentPlanId)?.carrera_id : null) ??
    null;

  if (planNum !== null && studentPlanId !== null) {
    if (studentPlanId === planNum) return true;
  }

  if (carreraNum !== null && studentCarreraId !== null) {
    if (planNum === null && studentCarreraId === carreraNum) return true;
    // Si el estudiante tiene carrera coincidente pero no trajo plan_estudio_id exacto
    if (studentPlanId === null && studentCarreraId === carreraNum) return true;
  }

  return false;
}
