import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  GraduationCap,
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
import { facultadesService } from '../services/endpoints';
import type { Facultad } from '../types/models';
import { getPermissions } from '../utils/permissions';

interface FacultadFormState {
  codigo: string;
  nombre: string;
  activo: boolean;
}

const EMPTY_FORM: FacultadFormState = {
  codigo: '',
  nombre: '',
  activo: true,
};

export function FacultadesPage() {
  const { usuario } = useAuth();
  const { canWriteEstructura: canWriteAcademic } = getPermissions(usuario);

  const toast = useToast();
  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Facultad | null>(null);
  const [form, setForm] = useState<FacultadFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Facultad | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadFacultades = useCallback(async () => {
    setLoading(true);
    try {
      const data = await facultadesService.getAll();
      setFacultades(data);
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudieron cargar las facultades.'),
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const data = await facultadesService.getAll();
        if (active) setFacultades(data);
      } catch (err) {
        if (active) {
          toast.error(
            getErrorMessage(err, 'No se pudieron cargar las facultades.'),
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
    return facultades.filter((f) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' ? f.activo : !f.activo);
      const matchesQuery =
        !q ||
        f.codigo.toLowerCase().includes(q) ||
        f.nombre.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [facultades, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (fac: Facultad) => {
    setEditing(fac);
    setForm({
      codigo: fac.codigo,
      nombre: fac.nombre,
      activo: fac.activo,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.codigo.trim() || !form.nombre.trim()) {
      toast.warning('El código y el nombre de la facultad son obligatorios.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        codigo: form.codigo.trim().toUpperCase(),
        nombre: form.nombre.trim(),
        activo: form.activo,
      };
      if (editing) {
        await facultadesService.update(editing.id, payload);
        toast.success(`Facultad "${payload.nombre}" actualizada correctamente.`);
      } else {
        await facultadesService.create(payload);
        toast.success(`Facultad "${payload.nombre}" creada correctamente.`);
      }
      setModalOpen(false);
      await loadFacultades();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo guardar la facultad.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await facultadesService.remove(deleteTarget.id);
      toast.success(
        `Facultad "${deleteTarget.nombre}" eliminada correctamente.`,
      );
      setDeleteTarget(null);
      await loadFacultades();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo eliminar la facultad.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Facultades</h1>
          <p className="page-header__subtitle">
            Catálogo de unidades académicas y facultades de la UAA.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadFacultades()}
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
              <span>Nueva Facultad</span>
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
                placeholder="Buscar por código o nombre..."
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
            Mostrando {filtered.length} de {facultades.length} facultades
          </span>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando facultades...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <Building2 size={24} />
            </div>
            <div className="state-box__title">No se encontraron facultades</div>
            <p className="state-box__desc">
              {canWriteAcademic
                ? 'Ajuste la búsqueda o cree una nueva facultad institucional.'
                : 'No hay facultades que coincidan con el criterio de búsqueda.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre de la Facultad</th>
                  <th>Cursando</th>
                  <th>Estado</th>
                  <th style={{ width: 220, textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((fac) => {
                  const cursando = fac.alumnos_cursando ?? 0;
                  return (
                    <tr key={fac.id}>
                      <td>
                        <span className="code-chip">{fac.codigo}</span>
                      </td>
                      <td>
                        <strong>{fac.nombre}</strong>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            cursando > 0 ? 'badge--info' : 'badge--neutral'
                          }`}
                          title={`${cursando} alumno(s) cursando actualmente en esta facultad`}
                        >
                          {cursando}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            fac.activo ? 'badge--success' : 'badge--danger'
                          }`}
                        >
                          {fac.activo ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                      <div className="table-actions">
                        <Link
                          to={`/carreras?facultadId=${fac.id}`}
                          className="btn btn--secondary btn--sm"
                          title={`Ver carreras de ${fac.nombre}`}
                        >
                          <GraduationCap size={14} />
                          <span>Ver carreras</span>
                        </Link>
                        {canWriteAcademic && (
                          <>
                            <button
                              type="button"
                              className="btn-icon btn-icon--edit"
                              onClick={() => openEdit(fac)}
                              title="Editar facultad"
                              aria-label={`Editar facultad ${fac.nombre}`}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon btn-icon--delete"
                              onClick={() => setDeleteTarget(fac)}
                              title="Eliminar facultad"
                              aria-label={`Eliminar facultad ${fac.nombre}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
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
            title={editing ? 'Editar Facultad' : 'Nueva Facultad'}
            subtitle={
              editing
                ? `Modificando facultad ${editing.codigo}`
                : 'Registre una nueva facultad universitaria.'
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
                  form="facultad-form"
                  className="btn btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? 'Guardando...'
                    : editing
                      ? 'Actualizar'
                      : 'Guardar Facultad'}
                </button>
              </>
            }
          >
            <form
              id="facultad-form"
              className="form-grid form-grid--1"
              onSubmit={handleSubmit}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="fac-codigo">
                  Código <span className="form-label__req">*</span>
                </label>
                <input
                  id="fac-codigo"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: FACYT"
                  maxLength={20}
                  value={form.codigo}
                  onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="fac-nombre">
                  Nombre de la Facultad <span className="form-label__req">*</span>
                </label>
                <input
                  id="fac-nombre"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: Facultad de Ciencias y Tecnología"
                  maxLength={150}
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={form.activo}
                    onChange={(e) =>
                      setForm({ ...form, activo: e.target.checked })
                    }
                  />
                  <span>Facultad activa</span>
                </label>
              </div>
            </form>
          </Modal>

          <ConfirmDialog
            isOpen={Boolean(deleteTarget)}
            title="Confirmar eliminación de facultad"
            message={`¿Está seguro de que desea eliminar la facultad "${deleteTarget?.nombre ?? ''}" (${deleteTarget?.codigo ?? ''})? Esta acción no se puede deshacer.`}
            loading={deleting}
            onConfirm={() => void handleDelete()}
            onCancel={() => setDeleteTarget(null)}
          />
        </>
      )}
    </div>
  );
}
