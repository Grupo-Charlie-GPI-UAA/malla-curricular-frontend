import type { Correlativa, PlanAsignatura } from '../types/models';

/** Texto de una materia del plan, p. ej. "INFO-150 — Programación I". */
export function getMateriaLabel(item: PlanAsignatura | null | undefined): string {
  if (!item) return '';
  if (item.asignatura) {
    return `${item.asignatura.codigo} — ${item.asignatura.nombre}`;
  }
  return `Espacio optativo (Semestre ${item.numero_semestre}, Orden #${item.orden})`;
}

/** Texto para un selector: incluye el semestre al principio para ordenar visualmente. */
export function getMateriaOptionLabel(item: PlanAsignatura): string {
  return `Sem. ${item.numero_semestre} · ${getMateriaLabel(item)}`;
}

/**
 * Advertencia (no bloqueante): lo esperable es que el requisito esté en un
 * semestre anterior al de la materia que lo exige.
 */
export function requisitoFueraDeOrden(
  materia: PlanAsignatura | null | undefined,
  requisito: PlanAsignatura | null | undefined,
): boolean {
  if (!materia || !requisito) return false;
  return requisito.numero_semestre >= materia.numero_semestre;
}

export function correlativaFueraDeOrden(correlativa: Correlativa): boolean {
  return requisitoFueraDeOrden(correlativa.plan_asignatura, correlativa.requisito);
}

/** Búsqueda sin distinguir mayúsculas ni tildes sobre código y nombre. */
export function coincideBusqueda(
  items: Array<PlanAsignatura | null | undefined>,
  busqueda: string,
): boolean {
  const normalizar = (texto: string) =>
    texto
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();
  const termino = normalizar(busqueda.trim());
  if (!termino) return true;
  return items.some((item) => normalizar(getMateriaLabel(item)).includes(termino));
}

export function ordenarPorSemestre(items: PlanAsignatura[]): PlanAsignatura[] {
  return [...items].sort(
    (a, b) =>
      a.numero_semestre - b.numero_semestre || a.orden - b.orden || a.id - b.id,
  );
}
