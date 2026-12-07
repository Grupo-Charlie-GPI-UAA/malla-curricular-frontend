import type { PlanSelectorState } from '../../hooks/usePlanSelector';

interface PlanSelectorPanelProps {
  selector: PlanSelectorState;
  idPrefix: string;
}

/** Panel "1. Carrera / 2. Plan de Estudio" usado por las pantallas del Módulo 4. */
export function PlanSelectorPanel({ selector, idPrefix }: PlanSelectorPanelProps) {
  const {
    carreras,
    planes,
    carreraId,
    planId,
    setCarreraId,
    setPlanId,
    loadingCarreras,
    loadingPlanes,
  } = selector;

  return (
    <section className="card selector-panel">
      <div className="form-group">
        <label className="form-label" htmlFor={`${idPrefix}-carrera`}>
          1. Seleccione la Carrera
        </label>
        <select
          id={`${idPrefix}-carrera`}
          className="form-control"
          value={carreraId}
          onChange={(e) => setCarreraId(e.target.value)}
          disabled={loadingCarreras}
        >
          {carreras.length === 0 ? (
            <option value="">No hay carreras registradas</option>
          ) : (
            carreras.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.codigo} — {c.nombre}
              </option>
            ))
          )}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor={`${idPrefix}-plan`}>
          2. Seleccione el Plan de Estudio
        </label>
        <select
          id={`${idPrefix}-plan`}
          className="form-control"
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
          disabled={loadingCarreras || loadingPlanes || planes.length === 0}
        >
          {loadingPlanes ? (
            <option value="">Cargando planes...</option>
          ) : planes.length === 0 ? (
            <option value="">Esta carrera no tiene planes de estudio</option>
          ) : (
            planes.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.nombre_plan} ({p.codigo_resolucion} · {p.anio_vigencia})
                {p.vigente ? ' — Vigente' : ''}
              </option>
            ))
          )}
        </select>
      </div>
    </section>
  );
}
