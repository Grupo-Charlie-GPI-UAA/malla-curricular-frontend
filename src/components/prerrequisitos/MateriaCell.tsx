import type { PlanAsignatura } from '../../types/models';

/** Celda de tabla con el código y el nombre de una materia del plan. */
export function MateriaCell({ item }: { item: PlanAsignatura }) {
  if (!item.asignatura) {
    return <span className="badge badge--warning">Espacio optativo</span>;
  }
  return (
    <div className="materia-cell">
      <span className="code-chip">{item.asignatura.codigo}</span>
      <span className="materia-cell__name">{item.asignatura.nombre}</span>
    </div>
  );
}
