import { useMemo, useState } from 'react';
import { GitMerge, Plus, RefreshCw, Search } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CorrelativaFormModal } from '../components/prerrequisitos/CorrelativaFormModal';
import { CorrelativasTable } from '../components/prerrequisitos/CorrelativasTable';
import { PlanSelectorPanel } from '../components/prerrequisitos/PlanSelectorPanel';
import { PrerrequisitosStateBox } from '../components/prerrequisitos/PrerrequisitosStateBox';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { usePlanRecords } from '../hooks/usePlanRecords';
import { usePlanSelector } from '../hooks/usePlanSelector';
import { getErrorMessage } from '../services/api';
import { correlativasService } from '../services/endpoints';
import type { Correlativa, CreateCorrelativaPayload } from '../types/models';
import { getPermissions } from '../utils/permissions';
import {
  coincideBusqueda,
  correlativaFueraDeOrden,
  getMateriaLabel,
} from '../utils/prerrequisitos';

type FiltroObservacion = 'TODAS' | 'ADVERTENCIAS';

export function CorrelativasPage() {
  const { usuario } = useAuth();
  const { canWritePrerrequisitos: canWriteAcademic } = getPermissions(usuario);
  const toast = useToast();

  const selector = usePlanSelector();
  const { selectedCarrera, selectedPlan, planId } = selector;
  const { records: correlativas, loading, reload } = usePlanRecords(
    planId,
    correlativasService.getAll,
    'No se pudieron cargar las correlativas del plan.',
  );

  const [search, setSearch] = useState('');
  const [filtro, setFiltro] = useState<FiltroObservacion>('TODAS');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Correlativa | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Correlativa | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtradas = useMemo(
    () =>
      correlativas.filter(
        (c) =>
          coincideBusqueda([c.plan_asignatura, c.requisito], search) &&
          (filtro === 'TODAS' || correlativaFueraDeOrden(c)),
      ),
    [correlativas, search, filtro],
  );

  const resumen = useMemo(
    () => ({
      total: correlativas.length,
      materias: new Set(correlativas.map((c) => c.plan_asignatura_id)).size,
      advertencias: correlativas.filter(correlativaFueraDeOrden).length,
    }),
    [correlativas],
  );

  const planLabel = selectedPlan
    ? `${selectedCarrera?.nombre ?? ''} — ${selectedPlan.nombre_plan}`
    : undefined;

  const openForm = (correlativa: Correlativa | null) => {
    setEditing(correlativa);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: CreateCorrelativaPayload) => {
    setSaving(true);
    try {
      if (editing) {
        await correlativasService.update(editing.id, payload);
        toast.success('Correlativa actualizada correctamente.');
      } else {
        await correlativasService.create(payload);
        toast.success('Correlativa registrada correctamente.');
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo guardar la correlativa.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await correlativasService.remove(deleteTarget.id);
      toast.success('Correlativa eliminada correctamente.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo eliminar la correlativa.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Correlativas Directas</h1>
          <p className="page-header__subtitle">
            Materias que deben estar aprobadas para poder cursar otra, definidas
            para cada Plan de Estudio.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={reload}
            disabled={loading || !planId}
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
          {canWriteAcademic && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => openForm(null)}
              disabled={!planId || selector.loading}
            >
              <Plus size={16} />
              <span>Nueva Correlativa</span>
            </button>
          )}
        </div>
      </div>

      <PlanSelectorPanel selector={selector} idPrefix="corr" />

      {selectedPlan && (
        <section className="plan-summary-bar">
          <div>
            <div className="plan-summary-bar__title">{planLabel}</div>
            <div className="plan-summary-bar__sub">
              Resolución: {selectedPlan.codigo_resolucion} · Año de vigencia:{' '}
              {selectedPlan.anio_vigencia}
            </div>
          </div>
          <div className="plan-summary-bar__kpis">
            <div className="plan-kpi">
              <div className="plan-kpi__value">{resumen.total}</div>
              <div className="plan-kpi__label">Correlativas</div>
            </div>
            <div className="plan-kpi">
              <div className="plan-kpi__value">{resumen.materias}</div>
              <div className="plan-kpi__label">Materias con requisitos</div>
            </div>
            <div className="plan-kpi">
              <div className="plan-kpi__value">{resumen.advertencias}</div>
              <div className="plan-kpi__label">Advertencias</div>
            </div>
          </div>
        </section>
      )}

      <div className="card">
        <div className="toolbar">
          <div className="toolbar__filters">
            <div className="search-input-wrap">
              <Search size={16} className="search-input-wrap__icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por código o nombre de materia o requisito..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-control form-control--compact"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value as FiltroObservacion)}
              aria-label="Filtrar por observación"
            >
              <option value="TODAS">Todas las correlativas</option>
              <option value="ADVERTENCIAS">Solo con advertencia</option>
            </select>
          </div>
          <span className="toolbar__meta">
            Mostrando {filtradas.length} de {correlativas.length} correlativas
          </span>
        </div>

        {selector.loading || loading ? (
          <PrerrequisitosStateBox loading message="Cargando correlativas..." />
        ) : !selectedPlan ? (
          <PrerrequisitosStateBox
            icon={<GitMerge size={24} />}
            title="Seleccione un Plan de Estudio"
            message="Elija una carrera y un plan para consultar su matriz de correlativas."
          />
        ) : filtradas.length === 0 ? (
          <PrerrequisitosStateBox
            icon={<GitMerge size={24} />}
            title={
              correlativas.length === 0
                ? 'Este plan aún no tiene correlativas'
                : 'No se encontraron correlativas'
            }
            message={
              correlativas.length > 0
                ? 'Modifique los criterios de búsqueda o el filtro.'
                : canWriteAcademic
                  ? 'Registre la primera correlativa con el botón "Nueva Correlativa".'
                  : 'Aún no se registraron correlativas para este plan de estudio.'
            }
          />
        ) : (
          <CorrelativasTable
            correlativas={filtradas}
            canWrite={canWriteAcademic}
            onEdit={openForm}
            onDelete={setDeleteTarget}
          />
        )}
      </div>

      {canWriteAcademic && modalOpen && (
        <CorrelativaFormModal
          editing={editing}
          planItems={selector.planItems}
          correlativas={correlativas}
          subtitle={planLabel}
          saving={saving}
          onClose={() => setModalOpen(false)}
          onSubmit={(payload) => void handleSubmit(payload)}
        />
      )}

      {canWriteAcademic && (
        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Eliminar correlativa"
          message={`¿Está seguro de que desea eliminar la correlativa "${getMateriaLabel(deleteTarget?.plan_asignatura)}" exige "${getMateriaLabel(deleteTarget?.requisito)}"? Las materias seguirán en el plan.`}
          loading={deleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
