import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FileSpreadsheet,
  GraduationCap,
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
import { carrerasService, facultadesService } from '../services/endpoints';
import type { Carrera, Facultad } from '../types/models';
import { getPermissions } from '../utils/permissions';

interface CarreraFormState {
  codigo: string;
  nombre: string;
  titulo_otorgado: string;
  duracion_semestres: string;
  facultad_id: string;
  activo: boolean;
}

const EMPTY_FORM: CarreraFormState = {
  codigo: '',
  nombre: '',
  titulo_otorgado: '',
  duracion_semestres: '10',
  facultad_id: '',
  activo: true,
};

export function CarrerasPage() {
  const { usuario } = useAuth();
  const { canWriteEstructura: canWriteAcademic } = getPermissions(usuario);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlFacultadId = searchParams.get('facultadId');

  const toast = useToast();
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const [loading, setLoading] = useState(true);

  const [facultadFilter, setFacultadFilter] = useState<string>(
    urlFacultadId && /^\d+$/.test(urlFacultadId) ? urlFacultadId : 'ALL',
  );
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Carrera | null>(null);
  const [form, setForm] = useState<CarreraFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Carrera | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCarreras = async (facIdStr: string) => {
    setLoading(true);
    try {
      const facId = facIdStr === 'ALL' ? undefined : Number(facIdStr);
      const data = await carrerasService.getAll(facId);
      setCarreras(data);
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudieron cargar las carreras.'),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchFacultades = async () => {
      try {
        const data = await facultadesService.getAll();
        if (active) setFacultades(data);
      } catch (err) {
        if (active) {
          toast.error(
            getErrorMessage(err, 'No se pudieron cargar las facultades.'),
          );
        }
      }
    };
    void fetchFacultades();
    return () => {
      active = false;
    };
  }, [toast]);

  useEffect(() => {
    let active = true;
    const fetchCarreras = async () => {
      try {
        const facId =
          facultadFilter === 'ALL' ? undefined : Number(facultadFilter);
        const data = await carrerasService.getAll(facId);
        if (active) setCarreras(data);
      } catch (err) {
        if (active) {
          toast.error(
            getErrorMessage(err, 'No se pudieron cargar las carreras.'),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchCarreras();
    return () => {
      active = false;
    };
  }, [facultadFilter, toast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return carreras;
    return carreras.filter(
      (c) =>
        c.codigo.toLowerCase().includes(q) ||
        c.nombre.toLowerCase().includes(q) ||
        c.titulo_otorgado.toLowerCase().includes(q) ||
        (c.facultad?.nombre ?? '').toLowerCase().includes(q),
    );
  }, [carreras, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      facultad_id:
        facultadFilter !== 'ALL'
          ? facultadFilter
          : facultades[0]
            ? String(facultades[0].id)
            : '',
    });
    setModalOpen(true);
  };

  const openEdit = (carrera: Carrera) => {
    setEditing(carrera);
    setForm({
      codigo: carrera.codigo,
      nombre: carrera.nombre,
      titulo_otorgado: carrera.titulo_otorgado,
      duracion_semestres: String(carrera.duracion_semestres),
      facultad_id: String(carrera.facultad_id),
      activo: carrera.activo,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const duracion = Number(form.duracion_semestres);
    if (
      !form.codigo.trim() ||
      !form.nombre.trim() ||
      !form.titulo_otorgado.trim() ||
      !form.facultad_id
    ) {
      toast.warning('Complete todos los campos obligatorios.');
      return;
    }
    if (!Number.isInteger(duracion) || duracion < 1) {
      toast.warning(
        'La duración en semestres debe ser un número entero mayor a 0.',
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        codigo: form.codigo.trim().toUpperCase(),
        nombre: form.nombre.trim(),
        titulo_otorgado: form.titulo_otorgado.trim(),
        duracion_semestres: duracion,
        facultad_id: Number(form.facultad_id),
        activo: form.activo,
      };

      if (editing) {
        await carrerasService.update(editing.id, payload);
        toast.success(`Carrera "${payload.nombre}" actualizada correctamente.`);
      } else {
        await carrerasService.create(payload);
        toast.success(`Carrera "${payload.nombre}" creada correctamente.`);
      }

      setModalOpen(false);
      await loadCarreras(facultadFilter);
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo guardar la carrera.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await carrerasService.remove(deleteTarget.id);
      toast.success(
        `Carrera "${deleteTarget.nombre}" eliminada correctamente.`,
      );
      await loadCarreras(facultadFilter);
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo eliminar la carrera.'));
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Directorio de Carreras</h1>
          <p className="page-header__subtitle">
            Gestión de carreras universitarias, títulos otorgados y duración por
            facultad.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadCarreras(facultadFilter)}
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
              <span>Nueva Carrera</span>
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar__filters">
            <select
              className="form-control form-control--compact"
              value={facultadFilter}
              onChange={(e) => {
                const next = e.target.value;
                setLoading(true);
                setFacultadFilter(next);
                if (next === 'ALL') {
                  setSearchParams({}, { replace: true });
                } else {
                  setSearchParams({ facultadId: next }, { replace: true });
                }
              }}
              aria-label="Filtrar por facultad"
            >
              <option value="ALL">Todas las facultades</option>
              {facultades.map((f) => (
                <option key={f.id} value={String(f.id)}>
                  {f.codigo} — {f.nombre}
                </option>
              ))}
            </select>

            <div className="search-input-wrap">
              <Search size={16} className="search-input-wrap__icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por código, nombre o título..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <span className="toolbar__meta">
            Mostrando {filtered.length} de {carreras.length} carreras
          </span>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando carreras...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <GraduationCap size={24} />
            </div>
            <div className="state-box__title">No se encontraron carreras</div>
            <p className="state-box__desc">
              {canWriteAcademic
                ? 'Pruebe seleccionando otra facultad o registre una nueva carrera.'
                : 'No hay carreras que coincidan con los filtros seleccionados.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Carrera</th>
                  <th>Título Otorgado</th>
                  <th>Facultad</th>
                  <th>Duración</th>
                  <th>Estudiantes</th>
                  <th>Estado</th>
                  <th style={{ width: 210, textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="code-chip">{c.codigo}</span>
                    </td>
                    <td>
                      <strong>{c.nombre}</strong>
                    </td>
                    <td>{c.titulo_otorgado}</td>
                    <td>
                      <span className="badge badge--primary">
                        {c.facultad?.codigo ?? `#${c.facultad_id}`}
                      </span>{' '}
                      <span
                        style={{
                          fontSize: 12.5,
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        {c.facultad?.nombre ?? ''}
                      </span>
                    </td>
                    <td>{c.duracion_semestres} sem.</td>
                    <td>
                      <StudentMetricsBadges
                        inscriptos={c.inscriptos}
                        cursando={c.cursando}
                        alumnos_cursando={c.alumnos_cursando}
                        finalizados={c.finalizados}
                        inactivos={c.inactivos}
                      />
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          c.activo ? 'badge--success' : 'badge--danger'
                        }`}
                      >
                        {c.activo ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="table-actions">
                        <Link
                          to={`/planes-estudio?carreraId=${c.id}`}
                          className="btn btn--secondary btn--sm"
                          title={`Ver planes de estudio de ${c.nombre}`}
                        >
                          <FileSpreadsheet size={14} />
                          <span>Ver planes</span>
                        </Link>
                        {canWriteAcademic && (
                          <>
                            <button
                              type="button"
                              className="btn-icon btn-icon--edit"
                              onClick={() => openEdit(c)}
                              title="Editar carrera"
                              aria-label={`Editar carrera ${c.nombre}`}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon btn-icon--delete"
                              onClick={() => setDeleteTarget(c)}
                              title="Eliminar carrera"
                              aria-label={`Eliminar carrera ${c.nombre}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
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
            title={editing ? 'Editar Carrera' : 'Nueva Carrera'}
            subtitle={
              editing
                ? `Modificando carrera ${editing.codigo}`
                : 'Complete los datos académicos de la carrera.'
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
                  form="carrera-form"
                  className="btn btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? 'Guardando...'
                    : editing
                      ? 'Actualizar'
                      : 'Guardar Carrera'}
                </button>
              </>
            }
          >
            <form
              id="carrera-form"
              className="form-grid"
              onSubmit={handleSubmit}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="car-codigo">
                  Código <span className="form-label__req">*</span>
                </label>
                <input
                  id="car-codigo"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: INF"
                  maxLength={20}
                  value={form.codigo}
                  onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="car-duracion">
                  Duración (semestres) <span className="form-label__req">*</span>
                </label>
                <input
                  id="car-duracion"
                  type="number"
                  min={1}
                  max={20}
                  step={1}
                  className="form-control"
                  value={form.duracion_semestres}
                  onChange={(e) =>
                    setForm({ ...form, duracion_semestres: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group form-group--full">
                <label className="form-label" htmlFor="car-facultad">
                  Facultad <span className="form-label__req">*</span>
                </label>
                <select
                  id="car-facultad"
                  className="form-control"
                  value={form.facultad_id}
                  onChange={(e) =>
                    setForm({ ...form, facultad_id: e.target.value })
                  }
                  required
                >
                  <option value="">Seleccione una facultad...</option>
                  {facultades.map((f) => (
                    <option key={f.id} value={String(f.id)}>
                      {f.codigo} — {f.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group form-group--full">
                <label className="form-label" htmlFor="car-nombre">
                  Nombre de la Carrera <span className="form-label__req">*</span>
                </label>
                <input
                  id="car-nombre"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: Ingeniería Informática"
                  maxLength={150}
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="form-group form-group--full">
                <label className="form-label" htmlFor="car-titulo">
                  Título Otorgado <span className="form-label__req">*</span>
                </label>
                <input
                  id="car-titulo"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: Ingeniero en Informática"
                  maxLength={200}
                  value={form.titulo_otorgado}
                  onChange={(e) =>
                    setForm({ ...form, titulo_otorgado: e.target.value })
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
                  <span>Carrera activa</span>
                </label>
              </div>
            </form>
          </Modal>

          <ConfirmDialog
            isOpen={Boolean(deleteTarget)}
            title="Confirmar eliminación de carrera"
            message={`¿Está seguro de que desea eliminar la carrera "${deleteTarget?.nombre ?? ''}" (${deleteTarget?.codigo ?? ''})? Esta acción no se puede deshacer.`}
            loading={deleting}
            onConfirm={() => void handleDelete()}
            onCancel={() => setDeleteTarget(null)}
          />
        </>
      )}
    </div>
  );
}
