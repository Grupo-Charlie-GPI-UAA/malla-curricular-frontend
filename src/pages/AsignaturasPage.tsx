import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BookMarked,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';
import { asignaturasService } from '../services/endpoints';
import type { Asignatura } from '../types/models';
import { getPermissions } from '../utils/permissions';

interface AsignaturaFormState {
  codigo: string;
  nombre: string;
  horas_teoricas: string;
  horas_practicas: string;
  activo: boolean;
}

const EMPTY_FORM: AsignaturaFormState = {
  codigo: '',
  nombre: '',
  horas_teoricas: '2',
  horas_practicas: '2',
  activo: true,
};

export function AsignaturasPage() {
  const { usuario } = useAuth();
  const { canWriteAsignaturas: canWriteAcademic } = getPermissions(usuario);

  const toast = useToast();
  const [asignaturas, setAsignaturas] = useState<Asignatura[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Asignatura | null>(null);
  const [form, setForm] = useState<AsignaturaFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const totalCreditos =
    Math.max(0, Number(form.horas_teoricas) || 0) +
    Math.max(0, Number(form.horas_practicas) || 0);

  const [deleteTarget, setDeleteTarget] = useState<Asignatura | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAsignaturas = useCallback(async () => {
    setLoading(true);
    try {
      const data = await asignaturasService.getAll();
      setAsignaturas(data);
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudieron cargar las asignaturas.'),
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const data = await asignaturasService.getAll();
        if (active) setAsignaturas(data);
      } catch (err) {
        if (active) {
          toast.error(
            getErrorMessage(err, 'No se pudieron cargar las asignaturas.'),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchInitial();
    return () => {
      active = false;
    };
  }, [toast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return asignaturas.filter((a) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' ? a.activo : !a.activo);
      const matchesQuery =
        !q ||
        a.codigo.toLowerCase().includes(q) ||
        a.nombre.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [asignaturas, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (asig: Asignatura) => {
    setEditing(asig);
    setForm({
      codigo: asig.codigo,
      nombre: asig.nombre,
      horas_teoricas: String(asig.horas_teoricas),
      horas_practicas: String(asig.horas_practicas),
      activo: asig.activo,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const horasTeoricas = Number(form.horas_teoricas);
    const horasPracticas = Number(form.horas_practicas);
    const creditos =
      Math.max(0, Number(form.horas_teoricas) || 0) +
      Math.max(0, Number(form.horas_practicas) || 0);

    if (!form.codigo.trim() || !form.nombre.trim()) {
      toast.warning('El código y el nombre de la asignatura son obligatorios.');
      return;
    }

    if (
      form.horas_teoricas.trim() === '' ||
      form.horas_practicas.trim() === '' ||
      !Number.isInteger(horasTeoricas) ||
      horasTeoricas < 0 ||
      !Number.isInteger(horasPracticas) ||
      horasPracticas < 0
    ) {
      toast.warning(
        'Créditos presenciales y créditos de práctica deben ser enteros mayores o iguales a 0.',
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        codigo: form.codigo.trim().toUpperCase(),
        nombre: form.nombre.trim(),
        creditos,
        horas_teoricas: horasTeoricas,
        horas_practicas: horasPracticas,
        activo: form.activo,
      };

      if (editing) {
        await asignaturasService.update(editing.id, payload);
        toast.success(
          `Asignatura "${payload.codigo} — ${payload.nombre}" actualizada correctamente.`,
        );
      } else {
        await asignaturasService.create(payload);
        toast.success(
          `Asignatura "${payload.codigo} — ${payload.nombre}" creada correctamente.`,
        );
      }

      setModalOpen(false);
      await loadAsignaturas();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo guardar la asignatura.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await asignaturasService.remove(deleteTarget.id);
      toast.success(
        `Asignatura "${deleteTarget.codigo} — ${deleteTarget.nombre}" eliminada correctamente.`,
      );
      setDeleteTarget(null);
      await loadAsignaturas();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo eliminar la asignatura.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Ficha de Materias (Asignaturas)</h1>
          <p className="page-header__subtitle">
            Catálogo maestro de asignaturas con distribución de créditos
            presenciales, de práctica y totales.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadAsignaturas()}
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
              <span>Nueva Asignatura</span>
            </button>
          )}
        </div>
      </div>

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

            <select
              className="form-control form-control--compact"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
              }
              aria-label="Filtrar por estado"
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVE">Solo activas</option>
              <option value="INACTIVE">Solo inactivas</option>
            </select>
          </div>

          <span className="toolbar__meta">
            Mostrando {filtered.length} de {asignaturas.length} asignaturas
          </span>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando asignaturas...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <BookMarked size={24} />
            </div>
            <div className="state-box__title">No se encontraron asignaturas</div>
            <p className="state-box__desc">
              {canWriteAcademic
                ? 'Modifique los criterios de búsqueda o agregue una nueva asignatura al catálogo.'
                : 'No hay asignaturas que coincidan con el criterio de búsqueda.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre de la Asignatura</th>
                  <th>Créd. Presenciales</th>
                  <th>Créd. Práctica</th>
                  <th>Total Créditos</th>
                  <th>Cursando</th>
                  <th>Aprobados</th>
                  <th>Estado</th>
                  {canWriteAcademic && (
                    <th style={{ width: 120, textAlign: 'right' }}>Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => {
                  const cursando = a.alumnos_cursando ?? 0;
                  const aprobados = a.alumnos_aprobados ?? 0;
                  return (
                    <tr key={a.id}>
                      <td>
                        <span className="code-chip">{a.codigo}</span>
                      </td>
                      <td>
                        <strong>{a.nombre}</strong>
                      </td>
                      <td>{a.horas_teoricas}</td>
                      <td>{a.horas_practicas}</td>
                      <td>
                        <span className="badge badge--primary">
                          {a.creditos}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            cursando > 0 ? 'badge--info' : 'badge--neutral'
                          }`}
                          title={`${cursando} alumno(s) cursando actualmente esta asignatura`}
                        >
                          {cursando}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            aprobados > 0 ? 'badge--success' : 'badge--neutral'
                          }`}
                          title={`${aprobados} alumno(s) aprobaron esta asignatura`}
                        >
                          {aprobados}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            a.activo ? 'badge--success' : 'badge--danger'
                          }`}
                        >
                          {a.activo ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      {canWriteAcademic && (
                      <td style={{ textAlign: 'right' }}>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-icon btn-icon--edit"
                            onClick={() => openEdit(a)}
                            title="Editar asignatura"
                            aria-label={`Editar asignatura ${a.nombre}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon btn-icon--delete"
                            onClick={() => setDeleteTarget(a)}
                            title="Eliminar asignatura"
                            aria-label={`Eliminar asignatura ${a.nombre}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canWriteAcademic && (
        <>
          <Modal
            isOpen={modalOpen}
            title={editing ? 'Editar Asignatura' : 'Nueva Asignatura'}
            subtitle={
              editing
                ? `Modificando ficha de ${editing.codigo}`
                : 'Complete los datos académicos de la materia.'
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
                  form="asignatura-form"
                  className="btn btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? 'Guardando...'
                    : editing
                      ? 'Actualizar'
                      : 'Guardar Asignatura'}
                </button>
              </>
            }
          >
            <form
              id="asignatura-form"
              className="form-grid"
              onSubmit={handleSubmit}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="asig-codigo">
                  Código <span className="form-label__req">*</span>
                </label>
                <input
                  id="asig-codigo"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: INF101"
                  maxLength={30}
                  value={form.codigo}
                  onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asig-creditos">
                  Total Créditos
                </label>
                <input
                  id="asig-creditos"
                  type="number"
                  min={0}
                  step={1}
                  className="form-control"
                  value={totalCreditos}
                  readOnly
                />
                <span className="form-hint">
                  Calculado automáticamente como la suma de créditos presenciales y de práctica.
                </span>
              </div>

              <div className="form-group form-group--full">
                <label className="form-label" htmlFor="asig-nombre">
                  Nombre de la Asignatura <span className="form-label__req">*</span>
                </label>
                <input
                  id="asig-nombre"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: Algoritmos y Programación I"
                  maxLength={150}
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asig-presenciales">
                  Créditos Presenciales <span className="form-label__req">*</span>
                </label>
                <input
                  id="asig-presenciales"
                  type="number"
                  min={0}
                  step={1}
                  className="form-control"
                  value={form.horas_teoricas}
                  onChange={(e) =>
                    setForm({ ...form, horas_teoricas: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="asig-practica">
                  Créditos de Práctica <span className="form-label__req">*</span>
                </label>
                <input
                  id="asig-practica"
                  type="number"
                  min={0}
                  step={1}
                  className="form-control"
                  value={form.horas_practicas}
                  onChange={(e) =>
                    setForm({ ...form, horas_practicas: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group form-group--full">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={form.activo}
                    onChange={(e) =>
                      setForm({ ...form, activo: e.target.checked })
                    }
                  />
                  <span>Asignatura activa</span>
                </label>
              </div>
            </form>
          </Modal>

          <ConfirmDialog
            isOpen={Boolean(deleteTarget)}
            title="Confirmar eliminación de asignatura"
            message={`¿Está seguro de que desea eliminar la asignatura "${deleteTarget?.codigo ?? ''} — ${deleteTarget?.nombre ?? ''}"? Esta acción no se puede deshacer.`}
            loading={deleting}
            onConfirm={() => void handleDelete()}
            onCancel={() => setDeleteTarget(null)}
          />
        </>
      )}
    </div>
  );
}
