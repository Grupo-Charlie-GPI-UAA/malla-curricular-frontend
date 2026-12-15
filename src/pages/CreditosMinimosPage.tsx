import { useMemo, useState } from 'react';
import { Gauge, Plus, RefreshCw, Search } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PlanSelectorPanel } from '../components/prerrequisitos/PlanSelectorPanel';
import { PrerrequisitosStateBox } from '../components/prerrequisitos/PrerrequisitosStateBox';
import { RequisitoCreditosFormModal } from '../components/prerrequisitos/RequisitoCreditosFormModal';
import { RequisitosCreditosTable } from '../components/prerrequisitos/RequisitosCreditosTable';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { usePlanRecords } from '../hooks/usePlanRecords';
import { usePlanSelector } from '../hooks/usePlanSelector';
import { getErrorMessage } from '../services/api';
import { requisitosCreditosService } from '../services/endpoints';
import type {
  CreateRequisitoCreditosPayload,
  RequisitoCreditos,
} from '../types/models';
import { getPermissions } from '../utils/permissions';
import { coincideBusqueda, getMateriaLabel } from '../utils/prerrequisitos';

export function CreditosMinimosPage() {
  const { usuario } = useAuth();
  const { canWritePrerrequisitos: canWriteAcademic } = getPermissions(usuario);
  const toast = useToast();

  const selector = usePlanSelector();
  const { selectedCarrera, selectedPlan, planId } = selector;
  const { records: requisitos, loading, reload } = usePlanRecords(
    planId,
    requisitosCreditosService.getAll,
    'No se pudieron cargar las condiciones de créditos del plan.',
  );

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RequisitoCreditos | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RequisitoCreditos | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const filtrados = useMemo(
    () => requisitos.filter((r) => coincideBusqueda([r.plan_asignatura], search)),
    [requisitos, search],
  );

  const totalCreditosPlan = selectedPlan?.total_creditos ?? 0;
  const planLabel = selectedPlan
    ? `${selectedCarrera?.nombre ?? ''} — ${selectedPlan.nombre_plan}`
    : undefined;

  const openForm = (requisito: RequisitoCreditos | null) => {
    setEditing(requisito);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: CreateRequisitoCreditosPayload) => {
    setSaving(true);
    try {
      if (editing) {
        await requisitosCreditosService.update(editing.id, payload);
        toast.success('Condición de créditos actualizada correctamente.');
      } else {
        await requisitosCreditosService.create(payload);
        toast.success('Condición de créditos registrada correctamente.');
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudo guardar la condición de créditos.'),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await requisitosCreditosService.remove(deleteTarget.id);
      toast.success('Condición de créditos eliminada correctamente.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudo eliminar la condición de créditos.'),
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Créditos Mínimos</h1>
          <p className="page-header__subtitle">
            Cantidad de créditos aprobados que el estudiante necesita para
            habilitar determinadas materias del plan.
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
              <span>Nueva Condición</span>
            </button>
          )}
        </div>
      </div>

      <PlanSelectorPanel selector={selector} idPrefix="cred" />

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
              <div className="plan-kpi__value">{requisitos.length}</div>
              <div className="plan-kpi__label">Condiciones</div>
            </div>
            <div className="plan-kpi">
              <div className="plan-kpi__value">{totalCreditosPlan}</div>
              <div className="plan-kpi__label">Créditos del plan</div>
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
                placeholder="Buscar por código o nombre de materia..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <span className="toolbar__meta">
            Mostrando {filtrados.length} de {requisitos.length} condiciones
          </span>
        </div>

        {selector.loading || loading ? (
          <PrerrequisitosStateBox loading message="Cargando condiciones..." />
        ) : !selectedPlan ? (
          <PrerrequisitosStateBox
            icon={<Gauge size={24} />}
            title="Seleccione un Plan de Estudio"
            message="Elija una carrera y un plan para consultar sus condiciones de créditos mínimos."
          />
        ) : filtrados.length === 0 ? (
          <PrerrequisitosStateBox
            icon={<Gauge size={24} />}
            title={
              requisitos.length === 0
                ? 'Este plan aún no tiene condiciones de créditos'
                : 'No se encontraron condiciones'
            }
            message={
              requisitos.length > 0
                ? 'Modifique el criterio de búsqueda.'
                : canWriteAcademic
                  ? 'Registre la primera condición con el botón "Nueva Condición".'
                  : 'Aún no se registraron condiciones de créditos para este plan de estudio.'
            }
          />
        ) : (
          <RequisitosCreditosTable
            requisitos={filtrados}
            totalCreditosPlan={totalCreditosPlan}
            canWrite={canWriteAcademic}
            onEdit={openForm}
            onDelete={setDeleteTarget}
          />
        )}
      </div>

      {canWriteAcademic && modalOpen && (
        <RequisitoCreditosFormModal
          editing={editing}
          planItems={selector.planItems}
          requisitos={requisitos}
          totalCreditosPlan={totalCreditosPlan}
          subtitle={planLabel}
          saving={saving}
          onClose={() => setModalOpen(false)}
          onSubmit={(payload) => void handleSubmit(payload)}
        />
      )}

      {canWriteAcademic && (
        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Eliminar condición de créditos"
          message={`¿Está seguro de que desea eliminar la condición de ${deleteTarget?.creditos_minimos ?? ''} créditos mínimos para "${getMateriaLabel(deleteTarget?.plan_asignatura)}"?`}
          loading={deleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
