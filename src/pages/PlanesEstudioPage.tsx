import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FileSpreadsheet,
  LayoutGrid,
  Network,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { StudentMetricsBadges } from '../components/StudentMetricsBadges';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';
import { carrerasService, planesEstudioService } from '../services/endpoints';
import type { Carrera, PlanEstudio } from '../types/models';
import { getPermissions } from '../utils/permissions';

interface PlanFormState {
  codigo_resolucion: string;
  anio_vigencia: string;
  nombre_plan: string;
  total_creditos: string;
  carrera_id: string;
  vigente: boolean;
}

const EMPTY_FORM: PlanFormState = {
  codigo_resolucion: '',
  anio_vigencia: String(new Date().getFullYear()),
  nombre_plan: '',
  total_creditos: '240',
  carrera_id: '',
  vigente: true,
};

export function PlanesEstudioPage() {
  const { usuario } = useAuth();
  const {
    canWriteEstructura: canWriteAcademic,
    canSeeAsignaturas,
    canSeeMallaDinamica,
  } = getPermissions(usuario);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCarreraId = searchParams.get('carreraId');

  const toast = useToast();
  const [planes, setPlanes] = useState<PlanEstudio[]>([]);
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [loading, setLoading] = useState(true);

  const [carreraFilter, setCarreraFilter] = useState<string>(
    urlCarreraId && /^\d+$/.test(urlCarreraId) ? urlCarreraId : 'ALL',
  );
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlanEstudio | null>(null);
  const [form, setForm] = useState<PlanFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PlanEstudio | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPlanes = async (carIdStr: string) => {
    setLoading(true);
    try {
      const carId = carIdStr === 'ALL' ? undefined : Number(carIdStr);
      const data = await planesEstudioService.getAll(carId);
      setPlanes(data);
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudieron cargar los planes de estudio.'),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchCarreras = async () => {
      try {
        const data = await carrerasService.getAll();
        if (active) setCarreras(data);
      } catch (err) {
        if (active) {
          toast.error(
            getErrorMessage(err, 'No se pudieron cargar las carreras.'),
          );
        }
      }
    };
    void fetchCarreras();
    return () => {
      active = false;
    };
  }, [toast]);

  useEffect(() => {
    let active = true;
    const fetchPlanes = async () => {
      try {
        const carId =
          carreraFilter === 'ALL' ? undefined : Number(carreraFilter);
        const data = await planesEstudioService.getAll(carId);
        if (active) setPlanes(data);
      } catch (err) {
        if (active) {
          toast.error(
            getErrorMessage(
              err,
              'No se pudieron cargar los planes de estudio.',
            ),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchPlanes();
    return () => {
      active = false;
    };
  }, [carreraFilter, toast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return planes;
    return planes.filter(
      (p) =>
        p.nombre_plan.toLowerCase().includes(q) ||
        p.codigo_resolucion.toLowerCase().includes(q) ||
        String(p.anio_vigencia).includes(q) ||
        (p.carrera?.nombre ?? '').toLowerCase().includes(q),
    );
  }, [planes, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      carrera_id:
        carreraFilter !== 'ALL'
          ? carreraFilter
          : carreras[0]
            ? String(carreras[0].id)
            : '',
    });
    setModalOpen(true);
  };

  const openEdit = (plan: PlanEstudio) => {
    setEditing(plan);
    setForm({
      codigo_resolucion: plan.codigo_resolucion,
      anio_vigencia: String(plan.anio_vigencia),
      nombre_plan: plan.nombre_plan,
      total_creditos: String(plan.total_creditos),
      carrera_id: String(plan.carrera_id),
      vigente: plan.vigente,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const anio = Number(form.anio_vigencia);
    const creditos = Number(form.total_creditos);

    if (
      !form.codigo_resolucion.trim() ||
      !form.nombre_plan.trim() ||
      !form.carrera_id
    ) {
      toast.warning('Complete todos los campos obligatorios.');
      return;
    }

    if (!Number.isInteger(anio) || anio < 1990) {
      toast.warning(
        'El año de vigencia debe ser un entero mayor o igual a 1990.',
      );
      return;
    }

    if (!Number.isInteger(creditos) || creditos < 0) {
      toast.warning(
        'El total de créditos debe ser un entero mayor o igual a 0.',
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        codigo_resolucion: form.codigo_resolucion.trim(),
        anio_vigencia: anio,
        nombre_plan: form.nombre_plan.trim(),
        total_creditos: creditos,
        carrera_id: Number(form.carrera_id),
        vigente: form.vigente,
      };

      if (editing) {
        await planesEstudioService.update(editing.id, payload);
        toast.success(
          `Plan de estudio "${payload.nombre_plan}" actualizado correctamente.`,
        );
      } else {
        await planesEstudioService.create(payload);
        toast.success(
          `Plan de estudio "${payload.nombre_plan}" creado correctamente.`,
        );
      }

      setModalOpen(false);
      await loadPlanes(carreraFilter);
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudo guardar el plan de estudio.'),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await planesEstudioService.remove(deleteTarget.id);
      toast.success(
        `Plan "${deleteTarget.nombre_plan}" eliminado correctamente.`,
      );
      setDeleteTarget(null);
      await loadPlanes(carreraFilter);
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudo eliminar el plan de estudio.'),
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Planes de Estudio</h1>
          <p className="page-header__subtitle">
            Resoluciones vigentes e históricas de planes curriculares por
            carrera.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadPlanes(carreraFilter)}
            disabled={loading}
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
          {canWriteAcademic && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={openCreate}
            >
              <Plus size={16} />
              <span>Nuevo Plan</span>
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar__filters">
            <select
              className="form-control form-control--compact"
              value={carreraFilter}
              onChange={(e) => {
                const next = e.target.value;
                setLoading(true);
                setCarreraFilter(next);
                if (next === 'ALL') {
                  setSearchParams({}, { replace: true });
                } else {
                  setSearchParams({ carreraId: next }, { replace: true });
                }
              }}
              aria-label="Filtrar por carrera"
            >
              <option value="ALL">Todas las carreras</option>
              {carreras.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.codigo} — {c.nombre}
                </option>
              ))}
            </select>

            <div className="search-input-wrap">
              <Search size={16} className="search-input-wrap__icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por plan, resolución o año..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <span className="toolbar__meta">
            Mostrando {filtered.length} de {planes.length} planes
          </span>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando planes de estudio...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <FileSpreadsheet size={24} />
            </div>
            <div className="state-box__title">
              No se encontraron planes de estudio
            </div>
            <p className="state-box__desc">
              {canWriteAcademic
                ? 'Cambie el filtro de carrera o registre un nuevo plan de estudio.'
                : 'No hay planes de estudio que coincidan con los filtros seleccionados.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Resolución</th>
                  <th>Nombre del Plan</th>
                  <th>Carrera</th>
                  <th>Año</th>
                  <th>Créditos</th>
                  <th>Estudiantes</th>
                  <th>Estado</th>
                  {(canWriteAcademic ||
                    canSeeAsignaturas ||
                    canSeeMallaDinamica) && (
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="code-chip">{p.codigo_resolucion}</span>
                    </td>
                    <td>
                      <strong>{p.nombre_plan}</strong>
                    </td>
                    <td>
                      {p.carrera ? (
                        <>
                          <span className="badge badge--primary">
                            {p.carrera.codigo}
                          </span>{' '}
                          <span>{p.carrera.nombre}</span>
                        </>
                      ) : (
                        `Carrera #${p.carrera_id}`
                      )}
                    </td>
                    <td>{p.anio_vigencia}</td>
                    <td>
                      <strong>{p.total_creditos}</strong> cr.
                    </td>
                    <td>
                      <StudentMetricsBadges
                        inscriptos={p.inscriptos}
                        cursando={p.cursando}
                        alumnos_cursando={p.alumnos_cursando}
                        finalizados={p.finalizados}
                        inactivos={p.inactivos}
                      />
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          p.vigente ? 'badge--success' : 'badge--neutral'
                        }`}
                      >
                        {p.vigente ? 'Vigente' : 'No vigente'}
                      </span>
                    </td>
                    {(canWriteAcademic ||
                      canSeeAsignaturas ||
                      canSeeMallaDinamica) && (
                      <td style={{ textAlign: 'right' }}>
                        <div className="table-actions">
                          {canSeeAsignaturas && (
                            <Link
                              to={`/estructura-semestral?planId=${p.id}`}
                              className="btn btn--secondary btn--sm"
                              title={`Abrir Estructura Semestral de ${p.nombre_plan}`}
                            >
                              <LayoutGrid size={14} />
                              <span>Estructura Semestral</span>
                            </Link>
                          )}
                          {canSeeMallaDinamica && (
                            <Link
                              to={`/malla-dinamica?planId=${p.id}`}
                              className="btn btn--secondary btn--sm"
                              title={`Abrir Malla Dinámica de ${p.nombre_plan}`}
                            >
                              <Network size={14} />
                              <span>Malla Dinámica</span>
                            </Link>
                          )}
                          {canWriteAcademic && (
                            <>
                              <button
                                type="button"
                                className="btn-icon btn-icon--edit"
                                onClick={() => openEdit(p)}
                                title="Editar plan"
                                aria-label={`Editar plan ${p.nombre_plan}`}
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn-icon btn-icon--delete"
                                onClick={() => setDeleteTarget(p)}
                                title="Eliminar plan"
                                aria-label={`Eliminar plan ${p.nombre_plan}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canWriteAcademic && (
        <>
          <Modal
            isOpen={modalOpen}
            title={editing ? 'Editar Plan de Estudio' : 'Nuevo Plan de Estudio'}
            subtitle={
              editing
                ? `Modificando ${editing.nombre_plan}`
                : 'Complete los datos de la resolución y vigencia del plan.'
            }
            onClose={() => !saving && setModalOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  form="plan-form"
                  className="btn btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? 'Guardando...'
                    : editing
                      ? 'Actualizar'
                      : 'Guardar Plan'}
                </button>
              </>
            }
          >
            <form id="plan-form" className="form-grid" onSubmit={handleSubmit}>
              <div className="form-group form-group--full">
                <label className="form-label" htmlFor="plan-carrera">
                  Carrera <span className="form-label__req">*</span>
                </label>
                <select
                  id="plan-carrera"
                  className="form-control"
                  value={form.carrera_id}
                  onChange={(e) =>
                    setForm({ ...form, carrera_id: e.target.value })
                  }
                  required
                >
                  <option value="">Seleccione una carrera...</option>
                  {carreras.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.codigo} — {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="plan-nombre">
                  Nombre del Plan <span className="form-label__req">*</span>
                </label>
                <input
                  id="plan-nombre"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: Plan 2024"
                  maxLength={150}
                  value={form.nombre_plan}
                  onChange={(e) =>
                    setForm({ ...form, nombre_plan: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="plan-resolucion">
                  Código de Resolución <span className="form-label__req">*</span>
                </label>
                <input
                  id="plan-resolucion"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: Res. 001/2024"
                  maxLength={100}
                  value={form.codigo_resolucion}
                  onChange={(e) =>
                    setForm({ ...form, codigo_resolucion: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="plan-anio">
                  Año de Vigencia <span className="form-label__req">*</span>
                </label>
                <input
                  id="plan-anio"
                  type="number"
                  min={1990}
                  max={2100}
                  step={1}
                  className="form-control"
                  value={form.anio_vigencia}
                  onChange={(e) =>
                    setForm({ ...form, anio_vigencia: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="plan-creditos">
                  Total de Créditos <span className="form-label__req">*</span>
                </label>
                <input
                  id="plan-creditos"
                  type="number"
                  min={0}
                  step={1}
                  className="form-control"
                  value={form.total_creditos}
                  onChange={(e) =>
                    setForm({ ...form, total_creditos: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group form-group--full">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={form.vigente}
                    onChange={(e) =>
                      setForm({ ...form, vigente: e.target.checked })
                    }
                  />
                  <span>Plan de estudios vigente</span>
                </label>
              </div>
            </form>
          </Modal>

          <ConfirmDialog
            isOpen={Boolean(deleteTarget)}
            title="Confirmar eliminación de plan de estudio"
            message={`¿Está seguro de que desea eliminar el plan "${deleteTarget?.nombre_plan ?? ''}" (${deleteTarget?.codigo_resolucion ?? ''})? También se eliminará su estructura semestral asociada.`}
            loading={deleting}
            onConfirm={() => void handleDelete()}
            onCancel={() => setDeleteTarget(null)}
          />
        </>
      )}
    </div>
  );
}
