import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';
import { rolesService } from '../services/endpoints';
import type { Rol } from '../types/models';

interface RolFormState {
  nombre: string;
  descripcion: string;
  activo: boolean;
}

const EMPTY_FORM: RolFormState = {
  nombre: '',
  descripcion: '',
  activo: true,
};

export function RolesPage() {
  const toast = useToast();
  const [roles, setRoles] = useState<Rol[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Rol | null>(null);
  const [form, setForm] = useState<RolFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Rol | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await rolesService.getAll();
      setRoles(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudieron cargar los roles.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const data = await rolesService.getAll();
        if (active) setRoles(data);
      } catch (err) {
        if (active) {
          toast.error(getErrorMessage(err, 'No se pudieron cargar los roles.'));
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
    return roles.filter((r) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' ? r.activo : !r.activo);
      const matchesQuery =
        !q ||
        r.nombre.toLowerCase().includes(q) ||
        (r.descripcion ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [roles, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (rol: Rol) => {
    setEditing(rol);
    setForm({
      nombre: rol.nombre,
      descripcion: rol.descripcion ?? '',
      activo: rol.activo,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      toast.warning('El nombre del rol es obligatorio.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim() || undefined,
        activo: form.activo,
      };
      if (editing) {
        await rolesService.update(editing.id, payload);
        toast.success(`Rol "${payload.nombre}" actualizado correctamente.`);
      } else {
        await rolesService.create(payload);
        toast.success(`Rol "${payload.nombre}" creado correctamente.`);
      }
      setModalOpen(false);
      await loadRoles();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo guardar el rol.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await rolesService.remove(deleteTarget.id);
      toast.success(`Rol "${deleteTarget.nombre}" eliminado correctamente.`);
      setDeleteTarget(null);
      await loadRoles();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo eliminar el rol.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Gestor de Roles</h1>
          <p className="page-header__subtitle">
            Administración de perfiles de acceso y permisos institucionales.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadRoles()}
            disabled={loading}
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={openCreate}
          >
            <Plus size={16} />
            <span>Nuevo Rol</span>
          </button>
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
                placeholder="Buscar por nombre o descripción..."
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
              <option value="ACTIVE">Solo activos</option>
              <option value="INACTIVE">Solo inactivos</option>
            </select>
          </div>

          <span className="toolbar__meta">
            Mostrando {filtered.length} de {roles.length} roles
          </span>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando roles...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <ShieldCheck size={24} />
            </div>
            <div className="state-box__title">No se encontraron roles</div>
            <p className="state-box__desc">
              Ajuste los filtros de búsqueda o cree un nuevo rol utilizando el
              botón superior.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre del Rol</th>
                  <th>Descripción</th>
                  <th>Estado</th>
                  <th style={{ width: 120, textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((rol) => (
                  <tr key={rol.id}>
                    <td>#{rol.id}</td>
                    <td>
                      <span className="code-chip">{rol.nombre}</span>
                    </td>
                    <td>{rol.descripcion || '—'}</td>
                    <td>
                      <span
                        className={`badge ${
                          rol.activo ? 'badge--success' : 'badge--danger'
                        }`}
                      >
                        {rol.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn-icon btn-icon--edit"
                          onClick={() => openEdit(rol)}
                          title="Editar rol"
                          aria-label={`Editar rol ${rol.nombre}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon btn-icon--delete"
                          onClick={() => setDeleteTarget(rol)}
                          title="Eliminar rol"
                          aria-label={`Eliminar rol ${rol.nombre}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        title={editing ? 'Editar Rol' : 'Nuevo Rol'}
        subtitle={
          editing
            ? `Modificando rol #${editing.id}`
            : 'Complete los datos para registrar un nuevo rol en el sistema.'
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
              form="rol-form"
              className="btn btn--primary"
              disabled={saving}
            >
              {saving
                ? 'Guardando...'
                : editing
                  ? 'Actualizar'
                  : 'Guardar Rol'}
            </button>
          </>
        }
      >
        <form id="rol-form" className="form-grid form-grid--1" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="rol-nombre">
              Nombre del rol <span className="form-label__req">*</span>
            </label>
            <input
              id="rol-nombre"
              type="text"
              className="form-control"
              placeholder="Ej.: ADMIN, DIRECTOR, ESTUDIANTE"
              maxLength={50}
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rol-descripcion">
              Descripción
            </label>
            <textarea
              id="rol-descripcion"
              className="form-control"
              placeholder="Describa el alcance y permisos del rol..."
              maxLength={255}
              value={form.descripcion}
              onChange={(e) =>
                setForm({ ...form, descripcion: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
              />
              <span>Rol activo en el sistema</span>
            </label>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Confirmar eliminación de rol"
        message={`¿Está seguro de que desea eliminar el rol "${deleteTarget?.nombre ?? ''}"? Esta acción no se puede deshacer.`}
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
