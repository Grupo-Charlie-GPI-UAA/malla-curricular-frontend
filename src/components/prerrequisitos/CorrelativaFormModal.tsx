import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '../Modal';
import type {
  Correlativa,
  CreateCorrelativaPayload,
  PlanAsignatura,
} from '../../types/models';
import {
  getMateriaLabel,
  getMateriaOptionLabel,
  ordenarPorSemestre,
  requisitoFueraDeOrden,
} from '../../utils/prerrequisitos';

interface CorrelativaFormModalProps {
  /** Correlativa a editar; null para un alta. */
  editing: Correlativa | null;
  planItems: PlanAsignatura[];
  correlativas: Correlativa[];
  subtitle?: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateCorrelativaPayload) => void;
}

/** Se monta solo mientras el modal está abierto, así el estado arranca limpio. */
export function CorrelativaFormModal({
  editing,
  planItems,
  correlativas,
  subtitle,
  saving,
  onClose,
  onSubmit,
}: CorrelativaFormModalProps) {
  const [materiaId, setMateriaId] = useState(
    editing ? String(editing.plan_asignatura_id) : '',
  );
  const [requisitoId, setRequisitoId] = useState(
    editing ? String(editing.requisito_plan_asignatura_id) : '',
  );

  const materiasConAsignatura = useMemo(
    () => ordenarPorSemestre(planItems.filter((i) => i.asignatura !== null)),
    [planItems],
  );
  const materia = materiasConAsignatura.find((i) => String(i.id) === materiaId);
  const requisito = materiasConAsignatura.find(
    (i) => String(i.id) === requisitoId,
  );

  const requisitosActuales = correlativas
    .filter((c) => String(c.plan_asignatura_id) === materiaId && c.id !== editing?.id)
    .map((c) => getMateriaLabel(c.requisito));

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit({
      plan_asignatura_id: Number(materiaId),
      requisito_plan_asignatura_id: Number(requisitoId),
    });
  };

  return (
    <Modal
      isOpen
      title={editing ? 'Editar Correlativa' : 'Nueva Correlativa'}
      subtitle={subtitle}
      onClose={() => !saving && onClose()}
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="correlativa-form"
            className="btn btn--primary"
            disabled={saving || !materiaId || !requisitoId}
          >
            {saving ? 'Guardando...' : editing ? 'Guardar Cambios' : 'Registrar'}
          </button>
        </>
      }
    >
      <form
        id="correlativa-form"
        className="form-grid form-grid--1"
        onSubmit={handleSubmit}
      >
        <div className="form-group">
          <label className="form-label" htmlFor="corr-materia">
            Materia que exige la correlativa{' '}
            <span className="form-label__req">*</span>
          </label>
          <select
            id="corr-materia"
            className="form-control"
            value={materiaId}
            onChange={(e) => setMateriaId(e.target.value)}
            required
          >
            <option value="">Seleccione una materia del plan...</option>
            {materiasConAsignatura.map((i) => (
              <option key={i.id} value={String(i.id)}>
                {getMateriaOptionLabel(i)}
              </option>
            ))}
          </select>
          {requisitosActuales.length > 0 && (
            <span className="form-hint">
              Ya exige: {requisitosActuales.join(' · ')}
            </span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="corr-requisito">
            Materia que debe estar aprobada (requisito){' '}
            <span className="form-label__req">*</span>
          </label>
          <select
            id="corr-requisito"
            className="form-control"
            value={requisitoId}
            onChange={(e) => setRequisitoId(e.target.value)}
            required
          >
            <option value="">Seleccione la materia requisito...</option>
            {materiasConAsignatura
              .filter((i) => String(i.id) !== materiaId)
              .map((i) => (
                <option key={i.id} value={String(i.id)}>
                  {getMateriaOptionLabel(i)}
                </option>
              ))}
          </select>
          <span className="form-hint">
            Solo se listan materias del mismo plan. Los espacios optativos sin
            asignatura no admiten correlativas.
          </span>
        </div>

        {requisitoFueraDeOrden(materia, requisito) && (
          <div className="alert alert--warning" role="status">
            <AlertTriangle size={16} />
            <span>
              El requisito está en el semestre {requisito?.numero_semestre} y la
              materia en el semestre {materia?.numero_semestre}. Lo habitual es
              que el requisito se curse antes. Puede guardarla igual si así lo
              indica la resolución del plan.
            </span>
          </div>
        )}
      </form>
    </Modal>
  );
}
