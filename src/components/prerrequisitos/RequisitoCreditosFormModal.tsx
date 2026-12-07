import { useMemo, useState, type FormEvent } from 'react';
import { Modal } from '../Modal';
import type {
  CreateRequisitoCreditosPayload,
  PlanAsignatura,
  RequisitoCreditos,
} from '../../types/models';
import {
  getMateriaOptionLabel,
  ordenarPorSemestre,
} from '../../utils/prerrequisitos';

interface RequisitoCreditosFormModalProps {
  /** Condición a editar; null para un alta. */
  editing: RequisitoCreditos | null;
  planItems: PlanAsignatura[];
  requisitos: RequisitoCreditos[];
  totalCreditosPlan: number;
  subtitle?: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateRequisitoCreditosPayload) => void;
}

/** Se monta solo mientras el modal está abierto, así el estado arranca limpio. */
export function RequisitoCreditosFormModal({
  editing,
  planItems,
  requisitos,
  totalCreditosPlan,
  subtitle,
  saving,
  onClose,
  onSubmit,
}: RequisitoCreditosFormModalProps) {
  const [materiaId, setMateriaId] = useState(
    editing ? String(editing.plan_asignatura_id) : '',
  );
  const [creditos, setCreditos] = useState(
    editing ? String(editing.creditos_minimos) : '',
  );

  // En un alta se ocultan las materias que ya tienen condición (una por materia).
  const materiasDisponibles = useMemo(() => {
    const ocupadas = new Set(
      requisitos
        .filter((r) => r.id !== editing?.id)
        .map((r) => r.plan_asignatura_id),
    );
    return ordenarPorSemestre(planItems.filter((i) => !ocupadas.has(i.id)));
  }, [planItems, requisitos, editing]);

  const creditosNum = Number(creditos);
  const creditosInvalidos =
    creditos !== '' &&
    (!Number.isInteger(creditosNum) ||
      creditosNum < 1 ||
      creditosNum > totalCreditosPlan);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit({
      plan_asignatura_id: Number(materiaId),
      creditos_minimos: creditosNum,
    });
  };

  return (
    <Modal
      isOpen
      title={
        editing ? 'Editar Créditos Mínimos' : 'Nueva Condición de Créditos'
      }
      subtitle={subtitle}
      onClose={() => !saving && onClose()}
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
            form="creditos-form"
            className="btn btn--primary"
            disabled={saving || !materiaId || !creditos || creditosInvalidos}
          >
            {saving ? 'Guardando...' : editing ? 'Guardar Cambios' : 'Registrar'}
          </button>
        </>
      }
    >
      <form
        id="creditos-form"
        className="form-grid form-grid--1"
        onSubmit={handleSubmit}
      >
        <div className="form-group">
          <label className="form-label" htmlFor="cred-materia">
            Materia que se habilita <span className="form-label__req">*</span>
          </label>
          <select
            id="cred-materia"
            className="form-control"
            value={materiaId}
            onChange={(e) => setMateriaId(e.target.value)}
            required
          >
            <option value="">Seleccione una materia del plan...</option>
            {materiasDisponibles.map((i) => (
              <option key={i.id} value={String(i.id)}>
                {getMateriaOptionLabel(i)}
              </option>
            ))}
          </select>
          <span className="form-hint">
            Cada materia admite una sola condición de créditos. Las que ya
            tienen una no aparecen en la lista.
          </span>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cred-minimos">
            Créditos mínimos aprobados <span className="form-label__req">*</span>
          </label>
          <input
            id="cred-minimos"
            type="number"
            min={1}
            max={totalCreditosPlan}
            step={1}
            className="form-control"
            value={creditos}
            onChange={(e) => setCreditos(e.target.value)}
            required
          />
          <span className="form-hint">
            Debe ser un número entero entre 1 y {totalCreditosPlan} (total de
            créditos del plan).
          </span>
        </div>

        {creditosInvalidos && (
          <div className="alert alert--error" role="alert">
            Ingrese un número entero entre 1 y {totalCreditosPlan}.
          </div>
        )}
      </form>
    </Modal>
  );
}
